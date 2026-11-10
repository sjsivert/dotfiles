# AeroSpace på prøve

`aerospace.toml` er laget for å erstatte yabai og skhd (`yabai/.yabairc` og
`yabai/.skhdrc`). Der AeroSpace har noe tilsvarende, gjør tasten det samme som
i skhdrc. `wm.sh` bytter mellom de to, så du kan teste en dag og gå tilbake
med én kommando.

Dokumentasjon: <https://nikitabobko.github.io/AeroSpace/guide>, og
`man aerospace-<kommando>` for hver kommando.

## Hva du kan vinne

- **SIP.** yabai trenger scripting addition, og derfor er SIP delvis slått av
  på denne Mac-en (`csrutil status` sier "Custom Configuration"). AeroSpace
  trenger ikke at SIP er slått av. Beholder du AeroSpace, kan du slå SIP helt
  på igjen.
- **Workspaces uten animasjon.** AeroSpace bruker ikke macOS Spaces. Vinduer
  på et workspace du ikke ser, står parkert i et hjørne av skjermen, så
  byttet skjer med en gang.
- **Skjermen som sovner.** `layout.sh` finnes fordi macOS stokker om vinduer
  når ultrawide-skjermen faller ut. I AeroSpace hører vinduene til et
  workspace, og workspace 1–4 er låst til hovedskjermen og 5 til laptopen.
  Låsen skal sende dem tilbake når skjermen våkner. Det er ikke testet her
  ennå, se testplanen.
- **`focus.sh`.** AeroSpace holder selv styr på hvilket vindu som hadde fokus
  på hver skjerm. Det burde fikse problemet med Wispr Flow-linjen, men det er
  heller ikke testet.
- **Én fil.** Én TOML-fil erstatter yabairc, skhdrc og to skript. Lagrer du
  filen, laster AeroSpace den på nytt.

## Før første start

Dette er sjekket på maskinen, og du trenger ikke gjøre noe:

- **Skjermoppsett.** AeroSpace trenger et ledig nedre hjørne på hver skjerm
  til å parkere vinduer. Laptopen står til høyre for ultrawide-skjermen,
  med bunnkantene på linje. Da er nederste venstre hjørne ledig på
  ultrawide-skjermen og nederste høyre på laptopen. Ser du biter av vinduer
  som stikker inn fra den andre skjermen, flytter du laptopen litt opp i
  System Settings > Displays > Arrange.
- **Mission Control.** "Group windows by application" er på. Uten den
  innstillingen viser Mission Control AeroSpace-vinduene veldig små.
- **Dock.** Docken skjules automatisk. Parkerte vinduer viser en strek på én
  piksel nederst i hjørnet. Det er normalt.

**"Displays have separate Spaces"** står på, og den lar du stå. AeroSpace
anbefaler å slå den av, men det krever utlogging og endrer hvordan yabai
oppfører seg, så det gjør det tungvint å bytte frem og tilbake. Slå den av
bare hvis fokus oppfører seg rart, se [Hvis fokus hopper](#hvis-fokus-hopper).

## Bytte til AeroSpace

Se først hva skriptet vil gjøre:

```sh
~/.config/aerospace/wm.sh aerospace -n
```

Bytt så:

```sh
~/.config/aerospace/wm.sh aerospace
```

Skriptet gjør dette:

1. yabai flytter alle vinduer til den første Space-en på sin skjerm og
   fjerner Space 2–4. AeroSpace ser bare vinduer på Spaces som vises.
2. Skriptet stopper skhd og yabai, og starter AeroSpace.
3. Hvert vindu havner på workspacet med samme nummer som Space-en det lå på.
   Workspacet du sto på, får fokus.
4. AeroSpace sjekker configen og skriver ut eventuelle feil.

Første gang ber macOS om Accessibility-tilgang for AeroSpace. Gi tilgang i
System Settings > Privacy & Security > Accessibility, og kjør
`wm.sh aerospace` på nytt.

Kjør aldri yabai og AeroSpace samtidig. Da slåss de om vinduene, og skhd og
AeroSpace fanger de samme tastene.

## Tilbake til yabai

```sh
~/.config/aerospace/wm.sh yabai
```

Skriptet avslutter AeroSpace, og da legger AeroSpace alle vinduer synlig på
skjermen. Så starter det yabai, gir hovedskjermen fire Spaces igjen, flytter
vinduene fra workspace 1–5 til Space 1–5 og starter skhd.

**Etter omstart** starter yabai og skhd av seg selv, men AeroSpace gjør det
ikke. Hovedskjermen har da bare én Space. Kjør `wm.sh yabai` for å få 2–4
tilbake.

**Hvis noe henger:** klikk AeroSpace-ikonet i menylinjen og velg Quit. Eller
kjør `aerospace enable off`. Da slutter AeroSpace å styre vinduene, legger
dem synlig på skjermen og slipper tastene. `wm.sh status` viser hva som
kjører.

## Tastene

Ikonet i menylinjen viser hvilket workspace du står på.

### Som før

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
| `alt-shift-r` | Last configen på nytt (i stedet for å starte yabai på nytt) |

### Litt annerledes

| Tast | yabai | AeroSpace |
|---|---|---|
| `alt-shift-1` … `alt-shift-9` | Sender vinduet, og du blir stående | Sender vinduet, og du blir med, som i videoen |
| `alt-shift-h/j/k/l` | Bytter plass med naboen | Flytter vinduet. Ligger det ved siden av ett annet vindu, er det det samme som å bytte plass. Ved skjermkanten går det over til den andre skjermen. Over en gruppe går det inn i eller ut av gruppen. |
| `alt-ctrl-h/j/k/l` | Bestemmer hvor neste vindu skal åpnes | Lager en gruppe av vinduet og naboen, side om side den andre veien. yabai bestemte det før vinduet åpnet. Her gjør du det etterpå. |
| `ctrl-cmd-h/l` | Flytter skillelinjen til venstre eller høyre | Gjør vinduet smalere eller bredere. For et vindu til høyre føles det motsatt av før. |
| `ctrl-cmd-k/j` | Flytter skillelinjen opp eller ned | Gjør vinduet lavere eller høyere |
| `alt-t` | Hele Space-en flyter | Bare vinduet flyter, eller går tilbake til flis |
| `alt-e` / `alt-s` / `alt-y` | Gjelder hele Space-en | Gjelder gruppen vinduet ligger i. Uten grupper er det hele workspacet. |

### Nytt

| Tast | Gjør |
|---|---|
| `alt-g` | Søk i alle vinduer i en søkeboks og hopp til det du velger. Escape lukker den. |
| `alt-tab` | Workspacet du var på sist |
| `alt-6` … `alt-9` | Workspace 6–9. De åpner på skjermen som har fokus. |
| `alt-shift-;` | Service mode. Trykk så en av tastene under. |
| … `r` | Fjern alle grupper og stabler på workspacet |
| … `f` | Vinduet flyter, eller går tilbake til flis |
| … `backspace` | Lukk alle andre vinduer på workspacet |
| … `esc` | Last configen på nytt og gå ut |

Musen følger med når fokus bytter skjerm. Det er nytt. Fjern linjen
`on-focused-monitor-changed` i configen hvis du ikke liker det.

`alt-g` åpner en søkeboks fra `choose` midt på skjermen. Videoen åpner en
terminal med fzf, men et nytt iTerm-vindu tok tid og dyttet de andre
vinduene til side et øyeblikk. I en terminal gjør `aw` det samme med fzf.

**ctrl-cmd + dra** hvor som helst i et vindu flytter det. Det er en
innstilling for hele macOS, satt i `darwin.nix`, og den gjelder også under
yabai. Et program får den når det starter, så logg ut og inn etter
`pkg switch`.

### Borte

- **Speiling** (`alt-shift-x/y`). AeroSpace har ikke noe tilsvarende.
- **alt + dra med musen.** Bruk ctrl-cmd + dra. Under AeroSpace kan du også
  dra i tittellinjen for å flytte et vindu til en ny plass, og dra i kanten
  for å endre størrelsen.
- **Vinduer på alle workspaces** (sticky). AeroSpace støtter det ikke
  ([#2](https://github.com/nikitabobko/AeroSpace/issues/2)). Det rammer
  Chrome bilde-i-bilde, og kanskje Wispr Flow.

## Ikke prøv å få BSP tilbake

yabai deler skjermen i to for hvert nye vindu. AeroSpace legger et nytt vindu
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
vinduene henger sammen. Prøv "åpne, så flytt" først.

## Testplan

Den første halvtimen:

- [ ] `wm.sh aerospace`. Ligger vinduene på samme nummer som før?
- [ ] `alt-1` … `alt-5`, `alt-tab`, `alt-h` og `alt-l` over til laptopen og
      tilbake, og `alt-shift-p`.
- [ ] **Wispr Flow.** Bytt workspace på hovedskjermen. Er linjen der
      fortsatt? Gå til laptopen og tilbake. Får et vindu fokus, eller blir
      ingenting fokusert, slik `focus.sh` løste?
- [ ] **Stabel.** To vinduer side om side, `alt-ctrl-shift-l` på det venstre.
      Bla med `alt-j/k`. `alt-e` løser opp stabelen.
- [ ] **Hele workspacet som stabel.** `alt-s`, bla med `alt-p/n`, og tilbake
      med `alt-e`.
- [ ] **Gruppe.** Tre vinduer side om side, `alt-ctrl-l` på det midterste.
      Snu gruppen med `alt-y`, og nullstill med `alt-shift-;` og så `r`.
- [ ] **Flytte.** `alt-shift-h/l` mellom vinduer og over til laptopen.
      `alt-shift-3` (du blir med), og `alt-shift-b`. ctrl-cmd + dra.
- [ ] **Størrelse.** `ctrl-cmd-h/j/k/l` og `alt-b`.
- [ ] **Vindussøk.** `alt-g` fra Chrome, skriv noe, Enter. Havner du i
      vinduet? `alt-g` og Escape: skjer ingenting? `aw` i en terminal.
- [ ] **Sketchybar.** Følger den blå boksen med når du bytter workspace?
      Blir et tall hvitt når du sender et vindu dit, og grått når du lukker
      det siste vinduet der?
- [ ] **Regler.** VS Code havner på 2, og Teams-vinduer på 5. Et nytt
      iTerm-vindu åpner der du står. System Settings og Finder flyter.
- [ ] **cmd-tab** til et program på et annet workspace. AeroSpace skal bytte
      til det workspacet.
- [ ] **Mission Control** (ctrl-pil opp). Ser du vinduene, gruppert etter
      program?
- [ ] **Configen.** Endre `gaps.inner.horizontal` og lagre. Vinduene skal
      flytte seg med en gang.

Så en arbeidsdag eller to:

- [ ] **Skjermen sovner.** La ultrawide-skjermen sovne, eller lås Mac-en og
      vent, og vekk den. Er 1–4 tilbake på hovedskjermen med vinduene der de
      var? Det er dette `layout.sh` skulle fikse.
- [ ] **Bilde-i-bilde i Chrome.** Start det og bytt workspace. Forventet:
      vinduet forsvinner med workspacet sitt. Det du kan gjøre: send det til
      workspace 5 med `alt-shift-5`. Det står på laptopen, og der bytter du
      sjelden workspace.
- [ ] **Teams-samtale** og skjermdeling. Havner samtalevinduet riktig?
- [ ] Skriv ned hva som irriterer deg, så vi kan justere configen.

## Hvis fokus hopper

AeroSpace-dokumentasjonen nevner fokusfeil med flere skjermer når "Displays
have separate Spaces" står på: feil vindu får fokus, eller macOS bytter
fokus tilbake. Ser du det, slå innstillingen av og logg ut og inn:

```sh
defaults write com.apple.spaces spans-displays -bool true && killall SystemUIServer
```

yabai regner med separate Spaces. Skal du tilbake til yabai etterpå, slår du
den på igjen med `-bool false` og logger ut. Dette er ikke prøvd på denne
maskinen.

## Sketchybar

Som i videoen ligger en bar langs høyre kant av hovedskjermen. Den viser
workspace 1–9: det med fokus i en blå boks, de med vinduer i hvitt og de tomme
i grått. 6–9 vises bare når de har vinduer. Klikk på et tall for å gå dit.
macOS-menylinjen er som før.

- AeroSpace starter Sketchybar og sier fra når du bytter workspace.
  `wm.sh yabai` stopper den.
- Configen ligger i `~/.config/sketchybar` (stow-pakken `sketchybar/`). Kjør
  `sketchybar --reload` etter en endring.
- Baren er 40 piksler bred og står 8 fra kanten. `gaps.outer.right` i
  `aerospace.toml` holder av plass til den. Endrer du bredden, endrer du
  begge.
- Videoen viser også ikoner for programmene på hvert workspace. Det krever
  fonten `sketchybar-app-font`. Konfigurasjonen fra videoen ligger i
  <https://github.com/omerxx/dotfiles>.

## Hvis du beholder AeroSpace

1. Sett `start-at-login = true` i `aerospace.toml`.
2. `yabai --uninstall-service` og `skhd --uninstall-service`.
3. I `packages/brews.txt`: fjern `asmvik/formulae/skhd` og
   `asmvik/formulae/yabai`. I `packages/casks.txt`: legg til
   `nikitabobko/tap/aerospace`. Kjør `pkg switch`.
4. `stow -D yabai`, og skriv om yabai-stegene i `SETUP.md` til AeroSpace.
5. Slå SIP helt på igjen fra Recovery med `csrutil enable`, og fjern
   sudoers-linjen for `yabai --load-sa`.
6. Slett `wm.sh` og testdelene av denne filen.
