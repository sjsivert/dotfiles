// workcal: list, add and remove events in the Calendar.app calendars via EventKit.
// Calendar names come from ~/.config/workcal/config.json (or $WORKCAL_CONFIG), not from this file.
import EventKit
import Foundation

struct Config: Decodable {
    struct Cal: Decodable { let source: String; let calendar: String }
    let work: Cal
    let personal: Cal?
}

func die(_ msg: String) -> Never {
    FileHandle.standardError.write(Data((msg + "\n").utf8))
    exit(1)
}

let usage = """
usage:
  workcal list [--days N] [--from YYYY-MM-DD] [--cal work|personal]
  workcal add --title T --date YYYY-MM-DD [--end-date YYYY-MM-DD] [--start HH:MM [--end HH:MM]]
              [--location L] [--notes N] [--url U] [--free] [--cal work|personal]
      Without --start the event is all-day. With --start and no --end it lasts one hour.
  workcal show ID [--cal work|personal]
  workcal update ID [--title T] [--date YYYY-MM-DD] [--start HH:MM] [--end HH:MM] [--location L]
                    [--notes N] [--url U] [--free | --busy] [--cal work|personal]
      Only the fields you pass change. --date moves the event to that day. --start/--end change
      the times (the event stops being all-day). --notes replaces the whole note.
  workcal rm ID [--cal work|personal]
default calendar: work
"""

// Arguments: first word is the command, then --flag value pairs and bare flags.
var args = Array(CommandLine.arguments.dropFirst())
guard let command = args.first, ["list", "add", "show", "update", "rm"].contains(command) else { die(usage) }
args.removeFirst()
var opts: [String: String] = [:]
var positional: [String] = []
let bareFlags: Set<String> = ["free", "busy"]
var i = 0
while i < args.count {
    let a = args[i]
    if a.hasPrefix("--") {
        let key = String(a.dropFirst(2))
        if bareFlags.contains(key) { opts[key] = "1"; i += 1; continue }
        guard i + 1 < args.count else { die("missing value for \(a)") }
        opts[key] = args[i + 1]; i += 2
    } else { positional.append(a); i += 1 }
}

let configPath = ProcessInfo.processInfo.environment["WORKCAL_CONFIG"]
    ?? NSString(string: "~/.config/workcal/config.json").expandingTildeInPath
guard let data = FileManager.default.contents(atPath: configPath),
      let config = try? JSONDecoder().decode(Config.self, from: data) else {
    die("No config at \(configPath). Expected {\"work\": {\"source\": \"Exchange\", \"calendar\": \"<title>\"}, \"personal\": {...}}. Run workcal with no config to see calendars: use the skill's 'find calendars' step.")
}
let which = opts["cal"] ?? "work"
guard which == "work" || which == "personal" else { die("--cal must be work or personal") }
guard let target = which == "work" ? config.work : config.personal else { die("no \(which) calendar in config") }

let store = EKEventStore()
let sem = DispatchSemaphore(value: 0)
var granted = false
store.requestFullAccessToEvents { ok, _ in granted = ok; sem.signal() }
_ = sem.wait(timeout: .now() + 120)
guard granted else {
    die("Calendar access denied. Allow it for your terminal in System Settings > Privacy & Security > Calendars.")
}

guard let cal = store.calendars(for: .event).first(where: {
    $0.source.title.lowercased() == target.source.lowercased() && $0.title == target.calendar
}) else { die("Calendar '\(target.source) / \(target.calendar)' not found. Is the account still added in System Settings > Internet Accounts?") }
guard cal.allowsContentModifications else { die("Calendar is read-only") }

let tz = TimeZone.current
var gregorian = Calendar(identifier: .gregorian)
gregorian.timeZone = tz

func parseDate(_ s: String) -> Date {
    let f = DateFormatter()
    f.calendar = gregorian; f.timeZone = tz; f.locale = Locale(identifier: "en_US_POSIX")
    f.dateFormat = "yyyy-MM-dd"
    guard let d = f.date(from: s) else { die("bad date '\(s)', expected YYYY-MM-DD") }
    return d
}

func parseTime(_ s: String, on day: Date) -> Date {
    let parts = s.split(separator: ":").compactMap { Int($0) }
    guard parts.count == 2, (0..<24).contains(parts[0]), (0..<60).contains(parts[1]),
          let d = gregorian.date(bySettingHour: parts[0], minute: parts[1], second: 0, of: day) else {
        die("bad time '\(s)', expected HH:MM")
    }
    return d
}

func describe(_ e: EKEvent) -> String {
    let day = DateFormatter(); day.timeZone = tz; day.dateFormat = "yyyy-MM-dd"
    let hm = DateFormatter(); hm.timeZone = tz; hm.dateFormat = "HH:mm"
    let when: String
    if e.isAllDay {
        let last = day.string(from: e.endDate)
        when = day.string(from: e.startDate) + (last == day.string(from: e.startDate) ? "" : " to \(last)") + " all-day"
    } else {
        when = "\(day.string(from: e.startDate)) \(hm.string(from: e.startDate))-\(hm.string(from: e.endDate))"
    }
    var flags: [String] = [e.availability == .free ? "free" : "busy"]
    if e.hasAttendees { flags.append("attendees") }
    if e.title == "Busy" { flags.append("sync-copy?") }
    return "\(e.eventIdentifier ?? "?") | \(when) | \(e.title ?? "") | \(flags.joined(separator: ","))"
}

switch command {
case "list":
    let from = opts["from"].map(parseDate) ?? gregorian.startOfDay(for: Date())
    let days = Int(opts["days"] ?? "14") ?? 14
    let to = gregorian.date(byAdding: .day, value: days, to: from)!
    let events = store.events(matching: store.predicateForEvents(withStart: from, end: to, calendars: [cal]))
        .sorted { $0.startDate < $1.startDate }
    if events.isEmpty { print("no events") }
    events.forEach { print(describe($0)) }

case "add":
    guard let title = opts["title"], let dateStr = opts["date"] else { die("add needs --title and --date\n" + usage) }
    let day = parseDate(dateStr)
    let lastDay = opts["end-date"].map(parseDate) ?? day
    guard lastDay >= day else { die("--end-date is before --date") }
    let ev = EKEvent(eventStore: store)
    ev.calendar = cal
    ev.title = title
    if let startStr = opts["start"] {
        ev.isAllDay = false
        ev.startDate = parseTime(startStr, on: day)
        ev.endDate = opts["end"].map { parseTime($0, on: lastDay) } ?? ev.startDate.addingTimeInterval(3600)
        guard ev.endDate > ev.startDate else { die("end is not after start") }
    } else {
        ev.isAllDay = true
        ev.startDate = day
        ev.endDate = lastDay
    }
    ev.availability = opts["free"] != nil ? .free : .busy
    ev.location = opts["location"]
    ev.notes = opts["notes"]
    if let u = opts["url"] { ev.url = URL(string: u) }

    let window = store.predicateForEvents(withStart: ev.startDate.addingTimeInterval(-86400),
                                          end: ev.endDate.addingTimeInterval(86400), calendars: [cal])
    if let dup = store.events(matching: window).first(where: { $0.title == title && $0.startDate == ev.startDate }) {
        print("already exists, not added: " + describe(dup)); exit(0)
    }
    do { try store.save(ev, span: .thisEvent) } catch { die("save failed: \(error.localizedDescription)") }
    guard let back = store.event(withIdentifier: ev.eventIdentifier ?? "") else { die("saved, but could not read it back") }
    print("added: " + describe(back))

case "show":
    guard let id = positional.first else { die("show needs an event id\n" + usage) }
    guard let ev = store.event(withIdentifier: id) else { die("no event with that id") }
    guard ev.calendar.calendarIdentifier == cal.calendarIdentifier else { die("event is not in the \(which) calendar") }
    print(describe(ev))
    print("location: \(ev.location ?? "")")
    print("url: \(ev.url?.absoluteString ?? "")")
    print("notes:\n\(ev.notes ?? "")")

case "update":
    guard let id = positional.first else { die("update needs an event id\n" + usage) }
    guard let ev = store.event(withIdentifier: id) else { die("no event with that id") }
    guard ev.calendar.calendarIdentifier == cal.calendarIdentifier else { die("event is not in the \(which) calendar") }
    guard !ev.hasAttendees else { die("refusing: event has attendees, change it in Outlook so they get the update") }
    guard ev.title != "Busy" else { die("refusing: looks like a Power Automate sync copy, the flow manages those") }
    if let t = opts["title"] { ev.title = t }
    if let l = opts["location"] { ev.location = l }
    if let n = opts["notes"] { ev.notes = n }
    if let u = opts["url"] { ev.url = URL(string: u) }
    if opts["free"] != nil { ev.availability = .free }
    if opts["busy"] != nil { ev.availability = .busy }
    let oldStart = ev.startDate!, oldEnd = ev.endDate!
    let day = opts["date"].map(parseDate) ?? gregorian.startOfDay(for: oldStart)
    if opts["start"] != nil || opts["end"] != nil {
        guard !ev.isAllDay || opts["start"] != nil else { die("an all-day event needs --start as well as --end") }
        let startStr = opts["start"] ?? { let f = DateFormatter(); f.timeZone = tz; f.dateFormat = "HH:mm"; return f.string(from: oldStart) }()
        let endStr = opts["end"] ?? { let f = DateFormatter(); f.timeZone = tz; f.dateFormat = "HH:mm"; return f.string(from: oldEnd) }()
        ev.isAllDay = false
        ev.startDate = parseTime(startStr, on: day)
        ev.endDate = parseTime(endStr, on: day)
        guard ev.endDate > ev.startDate else { die("end is not after start") }
    } else if opts["date"] != nil {
        let shift = day.timeIntervalSince(gregorian.startOfDay(for: oldStart))
        ev.startDate = oldStart.addingTimeInterval(shift)
        ev.endDate = oldEnd.addingTimeInterval(shift)
    }
    do { try store.save(ev, span: .thisEvent) } catch { die("save failed: \(error.localizedDescription)") }
    guard let back = store.event(withIdentifier: id) else { die("saved, but could not read it back") }
    print("updated: " + describe(back))

case "rm":
    guard let id = positional.first else { die("rm needs an event id\n" + usage) }
    guard let ev = store.event(withIdentifier: id) else { die("no event with that id") }
    guard ev.calendar.calendarIdentifier == cal.calendarIdentifier else { die("event is not in the \(which) calendar") }
    guard !ev.hasAttendees else { die("refusing: event has attendees, delete it yourself in Outlook so they get a cancellation") }
    guard ev.title != "Busy" else { die("refusing: looks like a Power Automate sync copy, the flow manages those") }
    let line = describe(ev)
    do { try store.remove(ev, span: .thisEvent) } catch { die("delete failed: \(error.localizedDescription)") }
    print("deleted: " + line)

default:
    die(usage)
}
