# AeroSpace

AeroSpace er vindusbehandleren. Den erstattet yabai og skhd i november 2026.
Der AeroSpace har noe tilsvarende, gjør tastene det samme som i skhd.
`aerospace.toml` er configen, og AeroSpace laster den på nytt når du lagrer.
Den starter også JankyBorders og Sketchybar.

Dokumentasjon: <https://nikitabobko.github.io/AeroSpace/guide>, og
`man aerospace-<kommando>` for hver kommando.

## Oppsett

SETUP.md steg 2 og 5 stower pakken og starter AeroSpace. Tre ting i macOS
gjør at den oppfører seg:

- **Skjermoppsett.** AeroSpace parkerer vinduer fra workspaces du ikke ser i
  et nedre hjørne av skjermen. Hver skjerm trenger derfor et ledig nedre
  hjørne. Ser du biter av vinduer som stikker inn fra en annen skjerm,
  flytter du skjermene i System Settings > Displays > Arrange.
- **Mission Control.** Slå på "Group windows by application" i Desktop &
  Dock. Ellers viser Mission Control vinduene veldig små.
- **Én Space per skjerm.** AeroSpace ser bare vinduer på Spaces som vises.
  Fjern ekstra Spaces i Mission Control.

Parkerte vinduer viser en strek på én piksel nederst i hjørnet. Det er
normalt.

## Tastene

Ikonet i menylinjen og Sketchybar viser hvilket workspace du står på.

### Som i skhd

| Tast | Gjør |
|---|---|
| `alt-h/j/k/l` | Fokus til venstre, ned, opp, høyre. h og l fortsetter til den andre skjermen ved kanten. j og k går rundt i en stabel. |
| `alt-p` / `alt-n` | Neste og forrige vindu på workspacet. Sykler gjennom en stabel. |
| `alt-shift-p` | Den andre skjermen |
| `alt-1` … `alt-5` | Workspace 1–5. 1–4 er på hovedskjermen, 5 på laptopen. |
| `alt-shift-b` | Send vinduet til forrige workspace, og bli med |
| `alt-ctrl-shift-h/j/k/l` | Stable vinduet med naboen |
| `alt-e` / `alt-s` | Fliser / stabel |
| `alt-y` | Snu retningen: side om side eller over hverandre |
| `alt-b`, `alt-shift-0` | Like store vinduer |
| `alt-f` | Fyll workspacet (ikke native fullskjerm) |
| `alt-shift-f` | Native fullskjerm |
| `alt-w` | Lukk vinduet |
| `alt-shift-r` | Last configen på nytt |

### Annerledes enn i yabai

| Tast | yabai | AeroSpace |
|---|---|---|
| `alt-shift-1` … `alt-shift-9` | Sendte vinduet, og du ble stående | Sender vinduet, og du blir med |
| `alt-shift-h/j/k/l` | Byttet plass med naboen | Flytter vinduet. Ligger det ved siden av ett annet vindu, er det det samme som å bytte plass. Ved skjermkanten går det over til den andre skjermen. Over en gruppe går det inn i eller ut av gruppen. |
| `alt-ctrl-h/j/k/l` | Bestemte hvor neste vindu skulle åpnes | Lager en gruppe av vinduet og naboen, side om side den andre veien. Se [Et nytt vindu under et annet](#et-nytt-vindu-under-et-annet). |
| `ctrl-cmd-h/l` | Flyttet skillelinjen til venstre eller høyre | Gjør vinduet smalere eller bredere. For et vindu til høyre er det motsatt av yabai. |
| `ctrl-cmd-k/j` | Flyttet skillelinjen opp eller ned | Gjør vinduet lavere eller høyere |
| `alt-t` | Hele Space-en fløt | Bare vinduet flyter, eller går tilbake til flis |
| `alt-e` / `alt-s` / `alt-y` | Gjaldt hele Space-en | Gjelder gruppen vinduet ligger i. Uten grupper er det hele workspacet. |

### Bare i AeroSpace

| Tast | Gjør |
|---|---|
| `alt-g` | Søk i alle vinduer i en søkeboks og hopp til det du velger. Escape lukker den. |
| `alt-tab` | Workspacet du var på sist |
| `alt-left` / `alt-right` | Forrige / neste workspace (BetterTouchTool sender dem ved sveip) |
| `alt-6` … `alt-9` | Workspace 6–9. De åpner på skjermen som har fokus. |
| `alt-shift-;` | Service mode. Trykk så en av tastene under. |
| … `r` | Fjern alle grupper og stabler på workspacet |
| … `f` | Vinduet flyter, eller går tilbake til flis |
| … `backspace` | Lukk alle andre vinduer på workspacet |
| … `esc` | Last configen på nytt og gå ut |

`alt-g` åpner en søkeboks fra `choose` midt på skjermen. I en terminal gjør
`aw` det samme med fzf. Begge ligger i `aw.sh`.

Musen følger med når fokus bytter skjerm. Fjern linjen
`on-focused-monitor-changed` i configen hvis du ikke vil ha det.

**ctrl-cmd + dra** hvor som helst i et vindu flytter det. Det er en
innstilling for hele macOS, satt i `darwin.nix`.

### Ikke i AeroSpace

- **Speiling** (`alt-shift-x/y` i yabai).
- **alt + dra med musen.** Bruk ctrl-cmd + dra. Du kan også dra i
  tittellinjen for å flytte et vindu til en ny plass, og dra i kanten for å
  endre størrelsen.
- **Vinduer på alle workspaces** (sticky,
  [#2](https://github.com/nikitabobko/AeroSpace/issues/2)). Chrome
  bilde-i-bilde forsvinner med workspacet sitt. Send det til workspace 5 med
  `alt-shift-5`: det står på laptopen, og der bytter du sjelden workspace.

## Ikke prøv å få BSP tilbake

yabai delte skjermen i to for hvert nye vindu. AeroSpace legger et nytt vindu
ved siden av det som har fokus, i samme gruppe, og på ultrawide-skjermen blir
det kolonner. Med seks vinduer på ett workspace blir hver kolonne smal. Da
har du tre grep: stable noen (`alt-ctrl-shift-…`), lage en gruppe
(`alt-ctrl-…`), eller sende dem til et annet workspace. AeroSpace lager et
workspace første gang du bruker det, så det siste er ofte det enkleste.

Configen prøver ikke å etterligne BSP. Det ville vært å tvinge yabai-mønsteret
inn i AeroSpace.

## Et nytt vindu under et annet

Et nytt vindu havner rett etter vinduet som har fokus, i samme gruppe og i
gruppens retning. På ultrawide-skjermen går rotgruppen sidelengs, så nye
vinduer havner til høyre. Det finnes ikke noe `yabai --insert` som velger
plassen på forhånd. Du åpner vinduet og flytter det etterpå med én tast.

Med A og C på workspacet og fokus på A, åpner du B. B havner mellom dem:
`A | B | C`. Med fokus på B:

```
alt-ctrl-h: B under A        alt-shift-j: B under hele raden
┌───┬───┐                    ┌───┬───┐
│ A │   │                    │ A │ C │
├───┤ C │                    ├───┴───┤
│ B │   │                    │   B   │
└───┴───┘                    └───────┘
```

Du kan likevel bestemme på forhånd i to tilfeller:

- **A ligger alt i en gruppe som går nedover.** Gi A fokus og åpne vinduet.
  Det havner rett under A.
- **A er alene på workspacet.** Trykk `alt-y` først. Da går workspacet
  nedover, og neste vindu havner under A.

i3 har `split vertical`, som er det nærmeste `--insert`. Den virker bare med
`enable-normalization-flatten-containers = false`. Da blir grupper med ett
vindu liggende igjen i treet, og det blir vanskeligere å se hvordan
vinduene henger sammen.

## Sketchybar

En bar langs høyre kant av hovedskjermen, som i DevOps Toolbox-videoen om
AeroSpace. Den viser workspace 1–9: det med fokus i en blå boks, de med
vinduer i hvitt og de tomme i grått. 6–9 vises bare når de har vinduer. Klikk
på et tall for å gå dit. macOS-menylinjen er som før.

- AeroSpace starter Sketchybar og sier fra når du bytter workspace.
- Configen ligger i `~/.config/sketchybar` (stow-pakken `sketchybar/`). Kjør
  `sketchybar --reload` etter en endring.
- Baren er 40 piksler bred og står 8 fra kanten. `gaps.outer.right` i
  `aerospace.toml` holder av plass til den. Endrer du bredden, endrer du
  begge.
- Videoen viser også ikoner for programmene på hvert workspace. Det krever
  fonten `sketchybar-app-font`. Konfigurasjonen fra videoen ligger i
  <https://github.com/omerxx/dotfiles>.

## Hvis fokus hopper

AeroSpace-dokumentasjonen nevner fokusfeil med flere skjermer når "Displays
have separate Spaces" står på: feil vindu får fokus, eller macOS bytter
fokus tilbake. Den står på her, og det har gått fint så langt. Ser du
feilene, slå innstillingen av og logg ut og inn:

```sh
defaults write com.apple.spaces spans-displays -bool true && killall SystemUIServer
```

## Hvis noe henger

Klikk AeroSpace-ikonet i menylinjen og velg Quit, eller kjør
`aerospace enable off`. Begge legger alle vinduer synlig på skjermen og
slipper tastene. `aerospace enable on` eller `open -a AeroSpace` starter
igjen.
