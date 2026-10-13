# Booth and info-screen loops

A film on a trade-show stand or a lobby screen plays to people walking past, with no sound. They catch 5–20 seconds from somewhere in the middle. Design for that, not for someone watching from start to finish.

## Format

| | Choice | Why |
|---|---|---|
| Length | 60–90 s | Longer loops are rarely seen whole. Make chapters self-contained. |
| Sound | none, and no audio track (`-an`) | The hall is noisy, and some TVs show an icon for a muted track. |
| Loop | the last frame equals the first | `scripts/seam.sh` should report `inf`. |
| Resolution | 1920×1080, 30 fps | 4K (`--scale 2`) only if the screen is 4K and you can test it there. |
| File | H.264, yuv420p, `+faststart`, about 12 Mbit/s or less | Plays from USB on almost any TV. Some signage players flicker above 20 Mbit/s. |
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

## Structure that works for passers-by

- **A hook in the first 2 s:** strong motion and a question ("Where does your AI run?").
- **A chapter indicator** under the text column, so a mid-loop viewer knows where they are.
- **A persistent logo.** Follow the brand's sender rules: often one master brand, with sub-brands shown as parts of it.
- **A concrete example over abstract claims.** Explain a jargon term ("inference") in one plain sentence, then spend most of the time on a real-feeling case.
- **End card:** brand, one line and a call to action that works at the stand ("Ask us about …").

## Logistics to raise with the client

- **The screen:** size, resolution and orientation. Is it rented from the venue or brought along? When is the order deadline?
- **A test** on the same TV model, or the real one, at least a few days before the event.
- **Backups:** two USB sticks (FAT32 limits files to 4 GB) and a laptop with VLC.
- **Venue rules:** some venues forbid roll-ups or filming without approval.
