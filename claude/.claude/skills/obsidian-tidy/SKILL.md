---
name: obsidian-tidy
description: Periodic cleanup of an Obsidian vault. Gives generic attachment names (CleanShot, Pasted image) descriptive names by reading the images, and suggests other tidy-ups. Use when the user says "tidy obsidian", "rename screenshots", "clean up my vault" or runs /obsidian-tidy. Only runs on the enterprise Claude plan.
---

# obsidian-tidy

Run from inside the vault (the directory containing `.obsidian/`), or pass its path.

## 0. Gate: enterprise plan only

Run this first, before reading any vault content:

```
~/.claude/skills/obsidian-tidy/scripts/check-account.sh
```

If it exits non-zero, stop. Print its message and tell the user to start a session with `claude-ent`. Do not continue, do not offer a workaround, do not read any images.

## 1. Scan (read-only)

- Find attachments with generic names: `CleanShot *`, `Pasted image *`, `Screenshot *`, `IMG_*`.
- For each, find the note that embeds it and take about 10 lines around the embed as context.
- Also note: attachments no note references, empty notes (0 bytes or only whitespace, and not linked from any note), notes in the vault root outside the existing folder layout, and duplicates. Report these as suggestions only.
- Find duplicates by content (`md5 -r`), not by name. The same screenshot is often copied into several folders, or twice in one folder (`name 1.png`). Name each distinct image once.
- Also grep for the old names outside `![[...]]` embeds (HANDOFF files, backticked names in tables). The rename script may not rewrite those.

## 2. Name (cheap model)

For each distinct generic attachment, run the `attachment-namer` agent (haiku) with the image's absolute path and its note context. Run them in parallel, in batches of at most 8.

The agent only returns a proposed file name. If it says `unclear`, keep the original name and flag it.

After all names are back, check for collisions between proposed names. If two images got the same name, open both and add a distinguishing suffix (version, year, number). Do not let the script discover the collision.

## 3. Propose

Show one table: old name, proposed name, note it appears in. Add the other suggestions below it. Then ask which to apply. Do not change anything yet.

If an image exists as identical copies in several folders, say so in the proposal. The script rewrites links by file name across the whole vault, so renaming one copy repoints every note that embeds that name, including notes that used another copy. Offer these options: (a) rename one copy and give the others a suffix, then repoint their notes by hand (the default); (b) keep one copy and let the user delete the rest.

## 4. Apply (only what the user approved)

For each approved rename:

```
python3 -I ~/.claude/skills/obsidian-tidy/scripts/rename_attachment.py VAULT REL_PATH NEW_NAME
```

Set `TIDY_RUN=<one id>` for the whole batch so it can be undone together. The script renames the file and rewrites every `![[...]]`, `[[...]]` and markdown link in the notes, refuses name collisions anywhere in the vault, and logs to `.obsidian/tidy-log.jsonl`.

Never use `mv` on attachments: Obsidian only fixes links for renames made inside the app.

If you renamed duplicate copies with option (a): rename the unsuffixed copy first, then the suffixed copies, then edit the other folder's notes by hand so they embed their own copy. Check this with a grep for each new name. Tell the user that hand edits are not in the log and are not reverted by `--undo`.

After applying, grep the vault for every old name. Fix leftover references (backticked names in tables, HANDOFF files) and report them.

Report the run id and how to undo: `rename_attachment.py VAULT --undo RUN_ID`.

## 5. Clean up (only when the user asks for it)

Deletions happen only after the user explicitly asks, for example "delete empty notes and unreferenced attachments". Then:

1. Re-verify each target right before deleting. For notes: size is 0 or whitespace only, and no note links to it (`[[Name]]`, `[[Name|...]]`, `Name.md`). For attachments: no note references the file name in any form.
2. Delete only those files, with `rm -v` and explicit paths. Never use globs or `find -delete`.
3. Report exactly what was deleted. These files are not logged and cannot be undone by `--undo`.

## Notes

- Screenshots are sent to the Anthropic API for naming. Skip folders the user excludes.
- Do not delete anything unless the user explicitly asks for it. Then follow step 5.
- The skill files are shared: `~/.claude-enterprise/skills` links to `~/.claude/skills`, which links into the dotfiles repo. Edit the file once.
