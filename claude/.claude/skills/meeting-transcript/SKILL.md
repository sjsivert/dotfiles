---
name: meeting-transcript
description: Fill in the latest Obsidian meeting note from a pasted meeting transcript. Puts the raw transcript at the bottom of the note and writes the TL;DR, decisions and action items. Use for /meeting-transcript, or when the user pastes a transcript and wants the meeting note filled in.
---

# meeting-transcript

The user pastes a transcript (usually raw speech-to-text, in Norwegian, with errors) as the skill argument or in the same message. Fill in the latest meeting note in the Obsidian vault at `~/obsidian`, based on `Templates/Meeting.md`. Do not ask the user anything. Pick the sensible default and mention it in the reply.

## Steps

1. Find the note. Meeting notes are in `~/obsidian/Meeting notes/`, named `YYYY-MM-DD <title>.md`. Pick the one with the latest date in the filename. If several share that date, pick the one with the latest `start:` in the frontmatter, or the most recently modified. Ignore the `Attachment` folder. Read the whole note first.
2. If there is no transcript in the prompt, stop and say so.
3. Write the raw transcript under `## Transkribering`, at the bottom of the note.
   - Paste it verbatim. Do not fix spelling, remove filler or reorder. Strip only the paste wrapper tags.
   - Put one short italic line above it: that it is raw speech-to-text and uncorrected.
   - Text already under `## Transkribering` stays, and the new transcript goes after it.
4. Fill in the empty template sections with Edit, on that file only:
   - **`## TL;DR`**: 3 to 6 sentences on what the meeting was about, what came out of it and what happens next. Follow with a short bold-labelled "Hovedpunkter" list of the main themes. Keep it concrete: names, numbers, systems.
   - **`## Beslutninger`**: what was actually decided or agreed. If nothing formal was decided, say so and list what was agreed in principle. Never invent decisions.
   - **`## Oppfølging`**: action items as `- [ ] Owner: task`. Replace the empty `- [ ] ` placeholder. Use owner names or organisations from the transcript. Include things the user wrote in their own notes that are clearly tasks.
5. Leave the user's own text untouched under `## Agenda` and `## Notater`, and the frontmatter. If they are empty, leave them empty. Use the user's notes as extra context, since they show what the user found important.
6. Speech-to-text mangles proper nouns, product names and numbers. Use the user's notes and context to interpret them (for example a name misheard as another). Do not copy obvious errors into the summary. If an owner or fact is uncertain, hedge in the wording instead of guessing. Do not write sentences that claim more than the transcript supports.
7. Write the summary, decisions and action items in the language of the meeting (usually Norwegian). Keep a plain, factual tone with no filler.
8. Reply in 2 to 3 lines: which note was filled in, how many action items, and anything uncertain the user should check (unclear speakers, ambiguous owners).

## Notes

- This skill only edits the Obsidian note. It does not touch Apple Notes. For linking to an Apple Note, use `/meeting-done` or `/meeting-import`.
- Transcripts can contain sensitive information. Do not copy them anywhere except the meeting note.
