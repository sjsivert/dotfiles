# Booth and info-screen loops

A film on a trade-show stand or a lobby screen plays to people walking past, with no sound. They catch 5–20 seconds from somewhere in the middle. Design for that, not for someone watching from start to finish.

## Format

| | Choice | Why |
|---|---|---|
| Length | 60–90 s | Longer loops are rarely seen whole. Make chapters self-contained. |
| Sound | none, and no audio track (`-an`) | The hall is noisy, and some TVs show an icon for a muted track. |
| Loop | the last frame equals the first | `scripts/seam.sh` should report `inf`. |
| Resolution | 1920×1080, 60 fps, final render with `--sub 4` | 60 fps and motion blur make camera moves and wipes smooth on a big screen. 4K (`--scale 2`) only if the screen is 4K and you can test it there. |
| File | H.264, yuv420p, `+faststart`, `--maxrate 12M` | Plays from USB on almost any TV. Some signage players flicker above 20 Mbit/s. Test 1080p60 on the actual player; if it stutters, render `--fps 30`. |
| Long file | the loop repeated about 20 times (`ffmpeg -stream_loop 19 -i v.mp4 -c copy v-loop.mp4`) | Many TVs flash black or show controls between repeats. |
| Orientation | ask | Portrait screens need 1080×1920. Set `S2.WIDTH` and `S2.HEIGHT`. |

## Reading from a distance

As a rule of thumb, cap height should be about 25 mm per 3 m of viewing distance. On a 55″ 1080p TV one pixel is about 0.63 mm, which gives these sizes:

| Distance | Minimum font size (1080p, 55″) |
|---|---|
| 2 m | ~40 px |
| 3 m | ~60 px |
| 5 m | ~90–100 px |

Headlines should be 104–150 px.

- **One idea per card:** three lines of about five words at most.
- **Hold time:** about 1 s per 2–3 words, plus 1.5 s, and at least 3 s.
- **Detail text in UI cards** (about 34 px) works only up close. Say so to the client, and keep the message itself in big type.
- **Test it, don't trust it:** `scripts/sheet.sh --far 12 out/review-N` shrinks each still to 1/12. Whatever reads there reads from about 5 m (1/8 is about 3 m). The divisors are calibrated against this table.

## Structure that works for passers-by

- **A hook in the first 2 s:** strong motion and a question ("Where does your AI run?").
- **Never a still frame.** Text holds for its reading time, but something always moves underneath: a map ripple, a slow camera drift, a computing field, a counter. A new visual event every 3–5 s gives a passer-by a reason to look up.
- **A chapter indicator** under the text column, so a mid-loop viewer knows where they are.
- **A persistent logo.** Follow the brand's sender rules: often one master brand, with sub-brands shown as parts of it.
- **A concrete example over abstract claims.** Explain a jargon term ("inference") in one plain sentence, then spend most of the time on a real-feeling case.
- **End card:** brand, one line and a call to action that works at the stand ("Ask us about …").

## Logistics to raise with the client

- **The screen:** size, resolution and orientation. Is it rented from the venue or brought along? When is the order deadline?
- **A test** on the same TV model, or the real one, at least a few days before the event.
- **Backups:** two USB sticks (FAT32 limits files to 4 GB) and a laptop with VLC.
- **Venue rules:** some venues forbid roll-ups or filming without approval.
