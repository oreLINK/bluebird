# TILES.md — how Bluebird tiles are classified

A **tile** is the card that shows one KPI on the site. Every tile is
described in [`config/tiles.yaml`](config/tiles.yaml) and classified on four
axes. Three are set on the tile, the fourth comes from its KPI:

| Axis | Key | Values | Set in |
|---|---|---|---|
| [Scope](#1-scope) | `scope` | `ranking` · `station` | `tiles.yaml` |
| [Format](#2-format) | `format` | `full` · `banner` · `compact` · `solo` | `tiles.yaml` |
| [Visual](#3-visual) | `visual` | `scene` · `photo` · `webcam` *(planned)* | `tiles.yaml` |
| [Kind](#4-kind) | `kind` | `live` · `season` | `kpis.yaml` (KPI) |

On top of the axes, a tile carries [corner badges](#5-corner-badges): the
time badge of live tiles ("Auj.", "Dem. | Matin", "Cette nuit": titles
never carry the period; values of an earlier refresh put an orange clock
on its left), then the LIVE webcam link (tile `webcam` rule) or the Rewind badge. Every tile follows the same [design rules](#9-design-nuit-étoilée)
(design "Nuit étoilée"): read them before adding an axis, a value or a format.

Every picture below is the same mockup with the same example data (the
bluebird day of a January morning in the Pyrenees: Cauterets 82 %, Gourette
64 %, Peyragudes 41 %), so two pictures differ only by the value they show;
only the scale pictures of §4 use the avalanche danger, whose values are
levels (5, 4, 3); the `solo` pictures show Cauterets on its station page.
The texts are the French UI, as on the site. The pictures are generated:
edit [`docs/tiles/render.mjs`](docs/tiles/render.mjs), then run
`node docs/tiles/render.mjs`; never edit the SVG files by hand.

> **Keep this file up to date.** Any change to tiles (an axis, a value, a
> format, an option, a badge, the design, a tile added, removed or changed
> in `config/tiles.yaml`) updates this file and, when the look changes, its
> pictures and §9, in the same task (AGENTS.md §1). `web/src/lib/tilesDoc.test.ts`
> fails when the [inventory](#7-inventory) no longer matches the config.

Vocabulary: **Tile** in code, configuration and documentation; the French
word *tuile* only appears in the French texts shown on the site.

---

## 1. Scope

How many stations the tile shows.

<table>
<tr>
<td width="50%"><img src="docs/tiles/banner.svg" width="300" alt="Ranking tile: the podium of the period, the leader large"></td>
<td width="50%"><img src="docs/tiles/scope-station.svg" width="300" alt="Station tile: one resort and its own value, on its station page"></td>
</tr>
<tr>
<td valign="top">

**`ranking`** (default) — every station ranked on one KPI: the tile shows
the podium (the leader large, the second and the third below); a tap opens
the expanded tile with the whole ranking. Narrowed to the place chosen on
the place button of the header.

</td>
<td valign="top">

**`station`** — one resort and its own value, on the station page
(`/stations/<massif>/<station>/`). Format `solo` only; the order of these
tiles is `station` in `config/layout.yaml`, the same for every resort. They
never appear on the home page or under a filter.

</td>
</tr>
</table>

## 2. Format

Size and layout. One Svelte component per format, registered in
[`web/src/tiles/registry.ts`](web/src/tiles/registry.ts) (`xyz` →
`ranking/TileXyz.svelte`; the folders and prefixes are in README.md "Naming").

<table>
<tr>
<td width="33%"><img src="docs/tiles/full.svg" width="260" alt="Full tile: the image fills the card"></td>
<td width="33%"><img src="docs/tiles/banner.svg" width="260" alt="Banner tile: image band on top"></td>
<td width="33%"><img src="docs/tiles/compact.svg" width="260" alt="Compact tile: no image, half height"></td>
</tr>
<tr>
<td valign="top">

**`full`** — `TileFull.svelte`. The image fills the whole card behind
the head and the podium; white text over a shade (`--image-shade`), the
second and the third on glass rows. Two grid rows on wide screens.

</td>
<td valign="top">

**`banner`** — `TileBanner.svelte`. An image band on top
(`--tile-banner-h`) holds the head and the leader; the second and the
third sit below on the card, a line between them. Two grid rows on wide
screens.

</td>
<td valign="top">

**`compact`** — `TileCompact.svelte`. No image, the height of a solo tile
(`--tile-compact-h` = `--tile-solo-h`): two compact tiles and the gap equal
one `full` or `banner` tile. The leader smaller, the others on two short
lines. A `scale` KPI fills it with the leader's level, like a solo tile.
For the KPIs lower on the page.

</td>
</tr>
</table>

The three formats are one component, `TileRanking.svelte`, in the manner
of the solo tiles:

- **one tile per configured tile**, not per period: its **panels** are the
  periods of its KPI not over yet, day by day, the whole day first
  (`stackTiles` in `web/src/lib/periods.ts`, a `TileDeck`). The filters,
  the home feed and the mood pages choose which tiles show and the
  **panel each opens on** (`filterState(...).decks` in
  `lib/filterLevels.ts`): by the clock, today's whole-day panel, like the
  solo tiles, then tonight's ("Cette nuit", a night slot of today) once
  today's day is over, then tomorrow's whole day; the chosen day's whole
  day when the date menu names a later day (or the tomorrow-only sub-mood is chosen)
  (`stackTiles(…, { byClock })`); time slots are never a filter level, always a swipe away; a Rewind tile has one panel;
  a period its KPI does not publish while others do (the avalanche danger
  after tomorrow) is a panel that only says "Pas de données pour cette
  période", centred in the room under the head at 60 % opacity (85 % with
  the image shadow on a photo), the card keeping its height, title and
  time badge (`.panel.void`); a solo tile gets the same empty whole day
  (`noData` of `soloPanels`);
- the **head**: the title on the left (its icon and the plain title on
  every format, styled titles being turned off; the rosette of a certified
  KPI), the badges on the right:
  the time badge of the panel shown (fading to the next one; an orange
  clock on its left when the values come from an earlier refresh), then
  LIVE or REWIND;
- each **panel is a podium**: the leader's value large (3.5rem; `banner`
  3.25rem, `compact` 2.75rem), its short name and reliability dots beside
  it (a scale level: the number with "/5" and its step name on their own
  line, on the level's colour, the short name and dots on the line below;
  on a filled `compact`, the number and step name beside the name; a
  `value` with named `bands` on `full` / `banner`: the band name in small
  capitals under the value, `.tier`, e.g. the cru of the Millésime; a band
  with a `tone` draws the value in its metal and the name on its medal,
  §9 "Medal tones"), then the
  second and the third (rank, name, dots except on `compact`, value; a
  scale level as a small square in its colour and the step name);
- the panels **slide sideways** with the solo tiles' track
  (`parts/tileTrack.svelte.ts`) and arrows (`parts/TileArrows.svelte`):
  thin arrows on the edges; when a day has several panels, the top half
  of the tile jumps days (double arrows, at a quarter of the height), the
  bottom half goes through every panel (single arrows, at three quarters);
  the arrows **flash** for 0.9 s every 5 s with a glint (a brighter band
  sweeping the chevron, `edge-hint` / `edge-glint` in `TileArrows.svelte`),
  stay while hovered or focused, and stay shown, still, with reduced
  motion; hidden, they still answer a tap;
- the whole panel is **one button**: a tap opens the **expanded ranking
  tile** (`TileRankingExpanded.svelte`) on that period, in the window shared
  with the expanded solo tile (`parts/TileExpanded.svelte`: the same morph,
  "?" and × at the top right). Its header: the tile's image under the
  shade, the place pill ("Pyrénées"), then for each period the title, the
  leader's value (a toned band: in its metal with its medal), name and dots,
  and the KPI's sentence for that value when it has `verdicts`; it swipes
  through the periods like the tile. Below: the time badge (the only one of
  the window) and the exact date (`slotWhen`), "Classement complet" with the number of resorts, and every
  resort of the place (`TileRankingRow.svelte`: rank, name and dots, bar,
  value pill, then a small round Liquid Glass arrow, 1.75rem, `.glass-round`
  of `base.css` with a `--line` ring, the same recipe as the back buttons;
  the leader's row tinted), each a link to its station page. A **ski
  area** is one row (`groupSkiAreas` of `lib/kpiView.ts`): its name, "par
  La Mongie" under it (0.75rem 600, `--ink-soft`: the resort whose value it
  shows, picked by the KPI's `domain`), and in place of the arrow a round
  button (same 1.75rem `.glass-round`, a chevron turning over) that unfolds
  its resorts under it: rows without rank, indented by 1.5rem behind a
  2px `--line` rule, each a link to its page. The count above counts
  resorts (`stationCount`). On the tile front an area is a resort like the
  others (podium name, photo of one of its resorts);
  "?" blurs it and shows the explanation (`TileBack`): description, period,
  method, reliability, update, sources, photo credit;
- the image and the colour theme come from the period the tile opens on,
  so they stay put while swiping; the photo credit is only in the
  explanation.

Sizes are the `--tile-*` tokens of `web/src/styles/base.css`. There is no
flip, no "see all" and no station details any more (the options `top`,
`show_odds` and `details` are gone).

### `solo` (scope `station`)

<table>
<tr>
<td width="50%"><img src="docs/tiles/scope-station.svg" width="300" alt="Solo tile: snow at Cauterets today, its sentence and reliability"></td>
<td width="50%"><img src="docs/tiles/solo-scale.svg" width="300" alt="Solo tile of a scale KPI: the tile takes the colour of the avalanche danger level"></td>
</tr>
</table>

**`solo`** — `TileSolo.svelte`, drawn by the station page (`PageStation.svelte`),
not by the registry (`STATION_FORMATS` in `registry.ts`). One KPI of one
resort, in the manner of a weather widget. The page narrows them with the
filter chips of the KPI view (category, then sub-category, by the KPI's
`filters`; `lib/stationFilter.ts`), in the row of the date menu; the
Millésime, in no filter, shows when none is chosen:

- every solo tile has the **same height** (`--tile-solo-h`), whatever its
  text;
- the **head**: the title on the left, larger (icon, Sora 1.0625rem 700),
  and on the right the time badge of the period shown (the badge of the
  ranking tiles, same names and colours), which fades to the next one as
  the tile slides;
- then one **panel** per period of the KPI not over yet (`soloPanels` in
  `web/src/lib/stationPage.ts`): day by day, the whole day first ("Auj."),
  then its time slots;
- each panel: the value as on the ranking tiles ("12 cm", "18 %"), a
  **sentence** written in advance in `config/kpis.yaml` (`verdicts`: one per
  band of the value, or of the KPI's `verdict_driver` when the value shown
  does not compare across periods: the sunshine tile shows hours of sun
  but its bands are the sunny share of the slot (0 %, up to 35 %, up to
  70 %, above), so a sunny 2-hour lunchtime reads "Grand soleil"; a
  `scale` KPI uses the `verdict` of its step: the official advice
  condensed; never generated at runtime; `{note}` is the only placeholder,
  filled with the KPI's `note` driver: the sunset time in "Coucher à
  17:49, peut-être entre les nuages."), **two lines at most** (56 characters, a `{note}` counted
  as a time, checked by `bluebird validate`), and the three **reliability dots** alone, at the bottom;
- the panels slide sideways, each tile on its own (CSS scroll snap): to the
  left for later periods, to the right for earlier ones. Thin arrows,
  centred on the height of the tile, fade in on a side only while there
  is a period that way; no pager dots (they would read as reliability
  dots);
- when a day has several panels (a whole day and its time slots:
  `splitsDays` in `lib/stationPage.ts`), the tile is **split in two
  halves of its height**, each with its sideways gesture: the **top half**
  (head, value) jumps a day (`dayStep`): forward to the whole day of the
  next day, back to the start of the day shown, then to the day before
  (like "previous" on a music player); the **bottom half** (sentence,
  dots) goes through every time slot (Auj., Auj. Matin, …, Dem., Dem.
  Matin…). Each half has its arrows, centred on it: thin **double arrows**
  at a quarter of the height for the days ("Jour précédent", "Jour
  suivant"), the single ones at three quarters. The top half is a pointer
  layer over the panels (`touch-action: pan-y`: vertical moves still scroll
  the page); a swipe there must be mostly sideways and at least 32 px
  long, a tap opens the expanded tile like a tap on the panel. A day jump
  never shows the time slots it skips: the track moves there at once and
  the content of the day's panel slides in from its side and fades in
  (320 ms; nothing moves with reduced motion). No line divides the halves. A KPI shown by whole days only keeps one gesture and
  single arrows centred on the tile;
- option `effect` draws an animated background behind the text
  (`TileSoloEffect.svelte`, scenes in `tileSoloScene.ts`), in the manner of a
  weather app. Its **level** is the band of the value among the verdicts
  (`effectStrength` in `lib/stationPage.ts`, the value as shown: a
  percentage is rounded to a whole percent first, so "51 %" never reads
  the sentence of 50 %; the first band draws the calmest scene, the last one the strongest; for `cold` the lowest felt
  temperature is the strongest). The `wind` and the snow stakes (`stake`,
  `summit_stake`) follow the **value itself** between the bounds of the
  verdicts (`Band.at`): 0 km/h (0 cm) is the calmest scene, each verdict
  `max` the next level, the lower bound of the last band the strongest, so
  the windsock rises with every km/h shown and the stake sinks with every
  cm:

  | Effect | Levels, calmest → strongest |
  |---|---|
  | `snow` | nothing (0 cm) · a few flurries under a faint veil · steady snow under an overcast sky · heavy snow, gusts, low clouds drifting along the top and a haze at the bottom · snowstorm: dense flakes slanted by the wind, stretched by their speed. Irregular flakes turn and tumble on three depths, a few big blurred ones pass close to the eye (more with the snow), the wind gusts in time and with the height |
  | `sun` | less and less cloudy, without snow: gloomy overcast (a low grey sky, a deck of dark-based clouds on three depths, the sun only guessed behind, a grey haze at the bottom) · mostly cloudy: big cumulus hide the sun and light up around it, beams of light fall through the gaps, blue breaks through · sunny spells: a blue sky, the sun clear between a few cumulus passing below it · clear sky: deep blue, not a cloud, a photographic sun: its core blown out to white, fine glare streaks flickering around it (`glare`), spikes, soft rays and a lens flare. Same painted sky, clouds and position of the sun as `bluebird`, no ridge, no glints |
  | `bluebird` | gloomy overcast: a low grey sky, a deck of dark-based clouds drifting on three depths, the sun only guessed behind, the ridges lost in the haze · the sun pierces: big cumulus across the top hide it and light up around it, beams of light fall through the gaps, blue breaks through, the rest of the grey deck · sunny spells: a blue sky, the sun clear with its corona, medium cumulus passing below it, first rays and glints · full sun: deep blue sky, the sun with corona, spikes and rays, lens-flare ghosts (dots and hexagons) along the line from the sun to the centre, one small far cloud, glints all over the snow. The whole sky is painted on the canvas (the tile's glass is covered): the sun sits between the title and the time badge, a far and a near snowy ridge run along the bottom under the sentence (faded out under the reliability dots), clouds are soft sprites lit as one mass (bright top, dark base, billows). Over this sky the text gets a soft shadow (`--solo-text-shadow`) and the dots the colour of the text (`paintsSky`) |
  | `wind` | a windsock (five orange and white stripes, a hoop on a short bracket, a metal pole standing on the near ridge, right of the value, under the time badge and left of the share button), on the painted sky and snowy ridges of `bluebird`: light wind, the sock hangs along its pole under a blue sky with a few small cumulus drifting slowly · it fills from the hoop stripe by stripe, the tail still hanging, a first streak of wind · strong wind, nearly straight out, the cloth rippling, more cumulus racing to the left · lifts closing, straight out and beating fast, the sky greys, snow starts to blow off the crest · storm, rigid and horizontal, the tail whipping, a grey sky racing by, many streaks and snow torn from the crest. The cloth is simulated (weight, wind, inertia): the gusts lift and drop it smoothly, it swings slowly towards and away from the eye (shorter, its hoop opening), the slack tail flutters, a soft ripple runs down it, faster with the wind; even calm air sways it a little; clouds, streaks and blown snow move to the left. Painted sky: text shadow and dots in the text colour (`paintsSky`) |
  | `cold` | a window pane seen from inside, without a frame, colder and colder: mild, clear glass with two still reflections and a soft sweep of light now and then · chilly, the glass turns blue, fog and ice grain in the corners, the first frost ferns grow from the right corners · biting, ferns grow in from the edges (long from the right edge, short along the top and bottom, none above the title or around the dots, tiny on the left), thicker fog, a few sparkles at the tips · intense, icy blue glass, dense frost and grain along the edges, a milky film, sparkles at every tip. The frost grows or melts in about two seconds when the level changes (a still frame shows it grown). The pane is painted on the canvas: the text gets its soft shadow and the dots the colour of the text (`paintsSky`) |

  | `stake` | a red and white snow stake without graduation, right of the text, under the time badge and left of the share button, leaning a little, its bands lit as a cylinder, buried by the depth shown: whole at 0 cm (bare ground: rocks with a cap of snow and dry grass) · a thin cover, one rock still showing · deeper and deeper · from the lower bound of the last band (200 cm) only its tip shows. Realistic snow: a lit crust (`--solo-drift-rim`), a grained body from white to a deep shade, wind ripples under the surface, a scour at the foot of the stake and its shadow cast to the left, snow plastered on its windward side, a farther layer behind; spindrift slides to the left over the crust, glints twinkle, a few flakes fall. The snow and the stake are painted on the canvas (`tiles/solo/tileSoloStake.ts`): the text gets its soft shadow and the dots the colour of the text (`paintsSky`) |
  | `bubbles` | champagne bubbles (the Millésime, `tiles/solo/tileSoloBubbles.ts`) rising on the right of the tile, in the colour of the cru (`--solo-bubble-*`, set per `data-band`), cru by cru: a few slow, flat bubbles under a faint glow (piquette) · a thin fizz (petit cru) · a steady stream, part of it in fine strings from three points as in a glass (bon cru) · a lively stream, its first sparkles (premier cru) · a golden flood, the bubbles bigger and brighter, sparkling, a warm glow from the bottom (grand cru); each bubble grows and speeds up a little on its way up |
  | `summit_stake` | the same stake at the top of the slopes: a snowy crest behind, colder snow, a stronger wind (faster spindrift, flakes slanted), and the stake rimed with ice: feathers grown into the wind (right) along its whole height above the snow, a light frost on the other side, a cap of ice with a few icicles, frost over its bands and a shine sliding down it, glints on the ice. A little less icy than the richest drawing (`rime` 0.75: shorter feathers, fewer icicles, a lighter frost) |
  | `sunset` | "Embrasement" (the sunset, `tiles/solo/tileSoloSunset.ts`): the sun sets in a col between two ranges seen from the top of the ski area, the landscape squeezed into the lower part of the tile (`HORIZON`) so the value and the sentence stay over the sky and the sun sets under the sentence; a far range in backlight lined with gold and lost in a haze, the main snowy range cut into facets (a spur from each peak, a gully from each col: the face right of a peak, turned to the sun, lit warm, the other in a violet shade; couloirs, rock below), a valley mist, a dark middle range, a near snow slope; clouds are fractal value noise (`cloudTexture`, periodic so they drift without a seam), band by band: a grey deck over the summit, the sun only a glow (the KPI counts the cloud cover over the summit) · broken clouds lit from below, the sun piercing, soft crepuscular rays · veils of pink cirrus, the sun on the crest, the faces catching fire, the shade of the Earth climbing them and coming back down (about 32 s) · a clear sky, the disc flattened and wavering, the faces on fire, glints on the near slope, lens-flare ghosts, Venus twinkling under the time badge; a veil (`--solo-dusk-veil`) under the value, the sentence and the head; pastel in light mode (dark ink), deep in dark mode (white text) |

  **Painted scenes** (`tiles/solo/tileSoloStage.ts`, the paintings in
  `tileSoloStageSnow.ts`, `tileSoloStageGlide.ts`, `tileSoloStageSky.ts`,
  `tileSoloStageMountain.ts`, their brushes in `tileSoloStageKit.ts`): a
  realistic picture drawn on a 358 × 172 design (`STAGE_W`, `STAGE_H`),
  covering the tile anchored on its bottom right (`coverBox`), one painting
  per band (a new band fades in over the former one in half a second),
  under the flakes, streaks and sky of the engine (`sceneOf` gives each kind
  its sky and flakes). A painting has its own light: the tile takes the
  dark appearance in both modes (`data-appearance="dark"`, also on the
  header of the expanded tile, so the share image is dark too).

  | Effect | KPI | Bands | The painting, band by band |
  |---|---|---|---|
  | `spruce` | `powder_alert_chance` | 4 | a spruce in the snow, its branches loaded more and more, falling snow thicker |
  | `snow_gun` | `snowmaking_chance` | 4 | a French fan gun (orange padded mast, turret, nozzle), its plume from the centre of the nozzle, longer, denser and further left |
  | `corduroy` | `onpiste_powder_chance` | 4 | a groomed piste in corduroy, then under a dusting, powder, a thick layer; the edge of the piste between the two lines of text |
  | `fresh_tracks` | `offpiste_powder_chance` | 4 | an off-piste face, crust to deep light powder with fresh tracks |
  | `corn` | `spring_snow_chance` | 4 | corn snow in the sun, grains glinting more and more |
  | `hoarfrost` | `hard_snow_chance` | 3 | a frozen slope under a frost over the whole scene |
  | `wet_snow` | `heavy_snow_chance` | 4 | wet, heavy flakes, drops on the lens (`over`) |
  | `piste_totem` | `easy_conditions_chance` | 4 | a piste sign, black, red, blue, green |
  | `whiteout` | `whiteout_chance` | 4 | mountains fading into the white |
  | `milky_way` | `starry_night_chance` | 4 | a night sky clearing to the Milky Way over the ridges |
  | `deckchair` | `mild_day_chance` | 4 | a deckchair on a terrace, grey to sunny |
  | `chains` | `chains_chance` | 3 | a car's front wheel coming from the right on a scrolling road (sky still, far ridge, forest and road at their own speeds): wet asphalt, slush with wheel tracks, packed snow with ruts; the tyre slips now and then |
  | `spindrift` | `wind_slab_chance` | 3 | snow blown off a ridge, more and more |

  Particles, the sun and wind scenes, the frozen pane, the snow stakes and the paintings are drawn on a canvas
  (seeded: the same drawing at every load), the sky and clouds of the snow
  in CSS; a swipe eases from one scene to the next
  in about half a second. Paused off screen, a still frame with reduced
  motion;
- a `scale` KPI (avalanche danger) is a **special solo tile** with the codes
  of the official scale, and no effect: the colour of the level fills the
  whole tile (`data-scale`), the title in normal case like the other solo
  tiles, the level number at the size of the other values (2.75rem) followed
  by a small "/5" (the top of the scale), its step name ("FORT", 1.25rem
  capitals) on its right, centred on the figures, the sentence of the level
  below (its step `verdict`, "Hors-piste très déconseillé : restez sur les
  pistes."), on the plain colour (no picture, no effect). Text uses the
  ink of the level (dark on 1–3, white on 4–5, ≥ 4.5:1); on the chequered
  level 5 the tile stays red and the official red and black chequer rises
  from the bottom right corner, fading into the red away from the text
  (`--scale-solo-fill`, also the fill of the expanded box; no plates: white
  on red and on black both read ≥ 4.5:1); the time badge keeps its
  opaque cells, readable on every colour. Its only motion, sober for a
  certified value: a **sheen**, one band of light crossing the tile under
  the text (1.7 s) when it comes into view and again when another day is
  swiped in (`--scale-sheen`, `--scale-sheen-tail`); none with reduced
  motion;
- a tap opens the **expanded tile** (`TileSoloExpanded.svelte`), on the
  period shown. **Morph**: the tile grows into it and shrinks back into
  the tile when it closes (FLIP: the window is laid out at its own size, a
  `clip-path` opens it from the tile's box while the frame slides from the
  tile's place, 460 ms on `cubic-bezier(0.2, 0.9, 0.25, 1.04)`; transform
  and clip only, so the effect's canvas is never resized). The effect,
  behind, grows with it; the text and controls (`[data-fade]`, the arrows)
  fade in after 180 ms. Closing plays it back (380 ms): the text fades
  first, the window shrinks into the tile's box and fades out over its
  last 30 % on the tile; the backdrop fades out with it. A plain fade with
  reduced motion. The frame is solid (`--surface`), like the tile, so the
  page never shows through it while the blur behind fades in.
  **Header** (`--tile-expanded-hero-h`, 19rem): the tile's effect, larger,
  full width (a scale level: its colour); at the top left the place pill
  "Pyrénées › Cauterets" (`--expanded-glass`, blurred), at the top right
  "?" and × (44px, same glass); at the bottom the title (icon, rosette),
  the value (3.75rem, clear of the snow stakes; a scale level "4/5" and its
  name) and its sentence. It **swipes through the periods** like the tile,
  with the same track (`parts/tileTrack.svelte.ts`) and arrows
  (`parts/TileArrows.svelte`): when a day has several panels, the top half
  of the header jumps days (double arrows), the bottom half goes through
  every slot (single arrows). Everything below follows the period shown.
  **Below**: the time badge and the exact date ("Vendredi 15 janvier,
  toute la journée.", `slotWhen`), the KPI `description`, then a **grid of
  facts** (2 columns, an odd last one spans the row): the value ("Valeur
  médiane", "Probabilité", "Réponse"; a scale "Niveau" with the gauge of the
  five colours, the current one raised, `--scale-swatch`, the card in the
  level's colour); the **likely range** ("Fourchette", p10–p90 of a `value`
  display, 8 chances in 10; one value when both ends round alike,
  `panelRange`) or, for a `percent` or `levels` display, the **scenarios**
  giving the condition ("21 sur 51", `favourableScenarios`); **reliability**
  (word and dots); the **rank** of the resort among those of its massif
  (shown nowhere else); then a scale's official advice; then, with the
  option **`breakdown`** (`{max, items: [{driver, weight?}], total?, floor?,
  cap?: {driver, value?, reasons}}`), "Le détail de la note": each part of
  the value as a bar out of `max` (`--prob-*` like the ranking bars) with
  its label (the driver's), its value and its weight ("30 % de la note", a
  KPI param); under a line, the total of the parts ("Total pondéré", driver
  `total`) with the weighted mean of the parts set on the scale from the
  `floor` param to `max`; then, only when the total is higher than the
  value, the cap ("Plafond appliqué", alert icon, its level from driver
  `value`, its reason from `reasons` of the cap driver's id); last, under a
  line, the value shown ("Note médiane retenue", the median scenario's),
  larger and in the metal of its band; the five pillars of the Millésime
  (`station_millesime`). A value whose band has a medal
  `tone` tints the tile and the header: the value in the metal of the band as on the ranking tile (`--band-ink-metal`: the image metal `--band-metal` in dark mode, a darker metal in light mode for contrast; gradient text with `--band-ink-shadow`), its decimals at half size and its unit far smaller (`TileValue`: "/100" at 0.3em), the band's name on a medal beside it (`BadgeMedal`), on a
  wash of `--band-chip` from the top right corner (§9 "Medal tones"). The whole
  forecast chart ("Toute la prévision", option `chart`, below) is **not
  shown for now**: the data truly useful per KPI are being reviewed; the
  option is still validated and its code kept (`lib/zoomChart.ts`,
  `tiles/solo/charts/`). Its "?" blurs it and lays the explanation of the
  KPI on top (`TileBack`, the back of the ranking tiles).

  Charts of the option `chart` (disabled for now, see above), checked
  against the KPI by `bluebird validate`:

  | `chart` | Needs | Draws | Tiles |
  |---|---|---|---|
  | *(none)* / `list` | — | one row per period (time badge, value, rank) | — |
  | `columns` | `value` display | per time slot, grouped by day, the median as a column (≤ 24px, 4px rounded end) and the likely range (p10–p90) as a whisker | snow, snow at the base and at the top (days), summit wind |
  | `range` | `value` display | the likely range as a rounded bar, the median as a dot (2px surface ring) | wind chill |
  | `timeline` | `value` display + `verdict_driver` (%) | each day along the hours of its slots, every slot filled from its start by the driver's share, its value below | sunshine |
  | `rings` | `percent` display | one ring per day around the probability, the drivers with a unit below | bluebird |
  | `{kind: profile, low, high, limit}` | `scale` display, the three drivers | the resort's mountain from base to summit (stations `elevation`), split at the `limit` elevation, each part in the official colour of its level (level 5 chequered) | avalanche |

  Charts plot the time slots of the KPI, or its days when it has none.
  Thresholds of `display.bands` are dashed reference lines, named in a
  legend below the chart after the band on their notable side (`>` when
  `visibility.strong` is above `floor`, `≤` otherwise); the axis always
  reaches the next threshold beyond the data. The chosen period sits on a
  tinted band (`--chart-chosen`, never a fade: it would alter the official
  colours); every mark is a button, every day caption too (the whole day),
  hover or keyboard focus gives a tooltip.

A solo tile has exactly one KPI, live, with `verdicts` (or a `scale`
display); no `visual`, no `webcam`. Height: `--tile-solo-h` (10.75rem) for
every solo tile; the sentence holds in two lines (clamped as a last resort).

**Share button.** Every solo tile with a value has a share button in its
bottom right corner (`TileSoloShare.svelte`): a real `<button>` beside the
panels (never inside a panel's button): the share icon alone (17px, no
background or border) in the text colour at 75 % (100 % on hover, focus
or while its menu is open), so it reads on every effect and every scale
level, in a 32px tap target at `right: 26px; bottom: 6px`, just left of
the arrow column (the arrows are 24px wide at `right: 2px`) and clear of
the reliability dots; label `share.button` ("Partager l'info : Chutes de
neige"). The snow stakes (`STAKE.right` 70px) and the windsock's pole
(`SOCK.x` 0.85) stand left of it. A tap opens the
**share menu**, a native popover (top layer, a tap outside or Escape
closes it, focus back on the button) above the button, right edges
aligned (below it when there is no room above, `menuPosition`), in Liquid
Glass: `--menu-glass`, 1px `--glass-edge`, inset `--glass-hi`,
`--menu-shadow`, blur 24px saturate 180 %, radius 24px, 236px wide; its
heading "PARTAGER L'INFO", then two formats with a frame icon of their
ratio: **Publication** (4:5, "messages et fil"; Post, Publicación) and
**Story** (9:16, "plein écran"; Historia); hover and focus rows on
`--menu-row`. It grows out of the button like a Liquid Glass menu
(`transform-origin` on the button's centre, `--origin`): from 35 % on a
soft spring (`linear()` easing, 0.5s, a 5 % overshoot, then it settles),
the rows following 80 ms later (120 ms for the second format); it folds
back into the button in 0.2s when closed (`display` and `overlay`
transitioned `allow-discrete`, so the exit plays in the top layer). A
plain fade with reduced motion. It closes on scroll or resize.

Choosing a format draws the **share image** of the panel shown on the
device (`tiles/solo/tileSoloShareRender.ts`, layout in `lib/shareImage.ts`), 1080 px
wide, in the language of the site and in the appearance shown (colours
read from the tile's tokens). A value whose band has a medal `tone` is
drawn as on the tile: in the metal of its band (`--band-ink-metal`, its CSS
gradient and drop shadow turned into canvas ones by `cssGradient`,
`gradientLine` and `cssShadow` of `lib/shareImage.ts`), its unit at 0.3 of
its size and in the metal too, the band's name on its medal beside it
(`--band-ink-medal*` then `--band-medal*`, with its edge and shadow), on
the wash of `--band-chip` from the top right corner:

| Part | Post 1080×1350 | Story 1080×1920 |
|---|---|---|
| Scene band at the top: the tile's effect drawn still at the tile's proportions (360 px wide, `SCENE_SCALE` 3), fading into `--bg`; a scale level fills it with its colour instead; light mode over a painted sky adds a veil of `--bg` at the top | 720 px, fade 420 → 720 | 1000 px, fade 620 → 1000 |
| Over the scene: the logo (goggle mark of the phase of the day, two-tone wordmark with its swoosh), the resort's short name (700) and its massif (600) | name 92px | name 108px |
| Bottom, on the plain page: the KPI icon and title (and the rosette when certified), the value (700) with its unit (600, `--ink-soft`) or a scale level "4/5" with its step name in a pill of the level's colour, the sentence (600, balanced, two or three lines), one row with the time badge (exact date in the day colour, moment cell with its icon) and the reliability dots with "Fiabilité élevée", then a thin line, the site address and the sources | value 210px, padding 56/64/52 | value 250px, padding 150/72/250 (clear of the apps' bars) |

Ink over the scene: `--ink` (white in dark mode, with a soft shadow), the
level's ink over a scale colour. The image then goes to the system share
sheet with the page link (Web Share API with files); where files cannot be
shared it is downloaded. If the browser refuses the share sheet because
the tap is too old, the menu shows "L'image est prête." and a **Partager**
button that opens it at once.

## 3. Visual

The image of `full` and `banner` tiles. `compact` tiles have no image and
refuse `visual`.

<table>
<tr>
<td width="33%"><img src="docs/tiles/banner.svg" width="260" alt="Scene visual: an illustration"></td>
<td width="33%"><img src="docs/tiles/visual-photo.svg" width="260" alt="Photo visual: a photo of the leading station"></td>
<td width="33%"><img src="docs/tiles/visual-webcam.svg" width="260" alt="Webcam visual (planned): the live image of the leading station's webcam"></td>
</tr>
<tr>
<td valign="top">

**`scene`** (default) — an illustration (`TileArt.svelte`), chosen by the
option `scene`: `snowfall`, `piste`, `offpiste`, `mountain` (default from
the icon), with the ridges of the massif `skyline`.

</td>
<td valign="top">

**`photo`** — a photo of the station ranked first, drawn once per page load
among `web/src/assets/photos/<massif>/<station>/` (Openverse, credited on
the back). No photo: the illustration.

</td>
<td valign="top">

**`webcam`** *(planned)* — the live image of the leading station's webcam,
today only. Needs the written agreement of the webcam's owner ([Webcam background](docs/features/future/webcam-background/webcam-background.md)); until then the tile only links it ([LIVE badge](#5-corner-badges)).

</td>
</tr>
</table>

### Styled title (`full` and `banner`)

<table>
<tr>
<td width="50%"><img src="docs/tiles/title-sunrise.svg" width="300" alt="Full tile Bluebird: the word Bluebird large, white warming to gold"></td>
<td valign="top">

**`title_style`** — a title proper to one KPI, in the site's font (Sora, no
extra face to load), on `full` and `banner` tiles (refused on `compact` by
`bluebird validate`), drawn by `TileTitleStyled.svelte`. No animation.

**Turned off since 2026-12-19**: no tile of `config/tiles.yaml` sets
`title_style`, so every tile shows its icon and plain title, as on
`compact`. The values below and their pictures stay documented for a later
design proper to each KPI.

- **On `full`, the editorial title**: a small capital line (0.75rem, 700,
  tracking 0.14em), then the strong word large (2.125rem, 800, one line,
  ellipsis), first letter in capital. `danger_sign` splits the title with
  `splitSignTitle` (after the apostrophe, else before the last word):
  "RISQUE D'" after a small yellow danger sign, then "Avalanche";
  `sunrise` shows its one word ("Bluebird") white warming to gold
  (`--title-sunrise-1`, `-2`, a drop shadow, never `text-shadow` on
  gradient text).
- **On `banner`, the edge ("liseré")**: the standard title (1.0625rem)
  led by the style's emblem (the danger sign, a rising sun), and a 6px
  band at the foot of the image band, under the leader: yellow and black
  hazard stripes (`danger_sign`) or a dawn gradient, orange to gold to
  blue (`sunrise`).
- The title stays a real text node of the `<h2>` (screen readers,
  translation); emblems and the edge are decoration (`aria-hidden`).

<img src="docs/tiles/title-danger-sign.svg" width="300" alt="Full tile Risque d'avalanche: RISQUE D' in small capitals after a yellow danger sign, Avalanche large, the rosette beside it">

<img src="docs/tiles/title-banner-edge.svg" width="300" alt="Banner tile Risque d'avalanche: the title led by a yellow danger sign, a band of hazard stripes under the picture">

</td>
</tr>
</table>

## 4. Kind

Not set on the tile: it comes from the `kind` of its KPI in
[`config/kpis.yaml`](config/kpis.yaml). Every format and visual works for
both kinds; only the data and the theme change.

<table>
<tr>
<td width="50%"><img src="docs/tiles/banner.svg" width="300" alt="Live tile: probabilities of a period"></td>
<td width="50%"><img src="docs/tiles/rewind.svg" width="300" alt="Season tile: Rewind values in red"></td>
</tr>
<tr>
<td valign="top">

**`live`** — forecasts, refreshed every 6 hours. The tile swipes through
the periods of its KPI; the title stays the same ("Bluebird") and the
[time badge](#5-corner-badges) names the period shown ("Auj.", "Dem. |
Matin"); the expanded tile repeats it with its exact date. Values are
probabilities, amounts, Oui/Possible/Non or a level of an official scale
(see [below](#values-on-an-official-scale-and-certified-kpis)), with
reliability dots.

</td>
<td valign="top">

**`season`** — a closed season (Rewind), shown once, only under its
filter (hidden for now: `enabled: false` in `filters.yaml`; the theme
still comes from it). Red theme of the Rewind's filter, "REWIND 25/26" badge, values in
the KPI unit (4,43 m), no reliability dots, a single panel.

</td>
</tr>
</table>

### Values on an official scale and certified KPIs

Also set by the KPI, not by the tile (`display` and `certified` in
`config/kpis.yaml`), and drawn by every format: today the **avalanche
danger** (`avalanche_risk`, a `full` tile; its page:
[docs/kpi/avalanche_risk/](docs/kpi/current/avalanche_risk/avalanche_risk.md)).

<table>
<tr>
<td width="50%"><img src="docs/tiles/display-scale.svg" width="300" alt="Full tile Risque d'avalanche with the blue rosette beside the title; the leader's level 4 in red, then two rows with red squares"></td>
<td width="50%"><img src="docs/tiles/display-scale-compact.svg" width="300" alt="Compact tile Risque d'avalanche filled with the red of the leader's level"></td>
</tr>
<tr>
<td valign="top">

**Scale values** (`display: scale`) — the leader's level as a number on a
square filled with the colour of its step ("4/5", then the step name
"FORT"), the second and the third as small squares in their colours
(`data-scale`; tokens `--danger-*`): 1 green, 2 yellow, 3 orange, 4 red,
5 red and black checkerboard. A `compact` tile is filled with the leader's
level instead, like a solo tile. In the expanded tile each row's bar and
pill take the colour of the level. The explanation ("?") lists every step
with its number on the same colour, its name and its advice ("Que faire
selon le niveau ?", `steps` of `config/kpis.yaml`).

</td>
<td valign="top">

**Certified rosette** (`certified: true`) — a blue scalloped rosette with
a white check mark, right after the title (`BadgeCertified.svelte`, 16px;
white-edged on an image). For a value relayed as is from an official
source (the Météo-France avalanche bulletin). A tap opens the expanded tile
like anywhere else on it. The explanation ("?") shows a "Certifié" box
("Donnée officielle"), with a link to the source itself when the KPI has an
`certified_source` ("Lire le bulletin officiel", new tab, brand colours); the
reliability text then speaks of the bulletin's freshness and the scenarios
line is hidden. Both expanded tiles (ranking and solo) also show, under the
date, an **official note** (`TileOfficialNote.svelte`, the look of the
"Certifié" box: 10 % `--verified-bg` wash, 35 % border, rosette 24px, text
0.875rem in `--ink-soft` with the date in bold `--ink`, the same brand
button): "Donnée officielle publiée le jeu. 14 janv. à 16:00. Seule la
source officielle fait foi : lisez-la en entier avant de décider." The date
is the driver `certified_source.issued_driver`; without one, "Donnée
officielle." alone. The share image adds the date to its source line. The doc "Lire une tuile" explains the rosette on its own
page, "Les tuiles certifiées" (visual `certified` of
`web/src/docs/DocVisual.svelte`: the rosette and the official scale in its
colours), rather than on the example tile, which is a snow tile and not
certified.

</td>
</tr>
</table>

## 5. Corner badges

Stacked on the right of the head of every ranking tile, one under the
other: the time badge of the panel shown first (with the orange clock of
old values on its left), then LIVE or Rewind (LIVE only on `full` and
`banner`).

<table>
<tr>
<td width="33%"><img src="docs/tiles/badge-time.svg" width="260" alt="Time badge: Dem., in the colour of tomorrow"></td>
<td width="33%"><img src="docs/tiles/badge-webcam.svg" width="260" alt="LIVE badge under the time badge"></td>
<td width="33%"><img src="docs/tiles/badge-stale.svg" width="260" alt="Orange clock left of the time badge"></td>
</tr>
<tr>
<td valign="top">

**Time badge** — automatic on every live tile (`BadgeTime.svelte`, model
`TileTime` in `web/src/lib/periods.ts`). A small rectangular ticket (radius
5px, against the round pills), with short labels written for each language
(`config/periods.yaml`):

- day cell, in the dark colour of the day (`badge_days`: "Auj." / "Today" /
  "Hoy", "Dem." / "Tmrw" / "Mañana"; from the day after tomorrow
  `badge_later`: the short date the site writes, "Sam. 16" / "Sat 16" /
  "Sáb 16", bronze on a Saturday or Sunday, slate otherwise), white text;
  the later days only have whole-day periods, so their badge is the day alone;
- moment cell, soft, in the colour of the period `tone` with its icon
  (`badge`: "Matin" / "AM" / "Mañ.", "Aprèm" / "PM" / "Tarde"…);
- a whole day shows the day alone ("Auj."); today's night (periods of tone
  `night`) shows `badge_tonight` alone, with a moon ("Cette nuit").

Tile titles never contain the period (`{period}` is refused by
`bluebird validate`); screen readers get it in words from a hidden part of
the title ("Bluebird aujourd'hui"), the badge itself is hidden from
them. The expanded tile repeats the badge with the exact date, and its
explanation ("?") has a "Quand ?" section: the badge, the period in words
and its exact date ("Samedi 16 janvier, de 06:00 à 12:00").

</td>
<td valign="top">

**LIVE webcam link** — tile field `webcam`, live tiles only
(`BadgeLive.svelte`, rule in `web/src/lib/webcams.ts`). A link to the
official page of the leading station's webcam (new tab), shown when:

- the period is today's and in progress (a webcam shows the present);
- the station ranked first has a webcam at one of `positions` (`summit`,
  `slopes`, `village`, `nordic`; `webcams` of
  `config/stations/<massif>.yaml`; first match wins);
- its probability reaches `min_probability` (default 0.6).

The webcam image is never shown or stored.

</td>
<td valign="top">

**Old values** — automatic: the values come from an earlier refresh
because the KPI could not be recomputed. The tile fronts (ranking and
solo) show only an orange clock (`--stale-mark`) left of the time badge,
named "Données de HH:MM" for screen readers and as a tooltip; the expanded
tiles write it out, "Données de 06:00" (`BadgeStale.svelte`, `iconOnly`
on the fronts).

**REWIND 25/26** — automatic on season tiles (`BadgeRewind.svelte`), see
[Kind](#4-kind). Rewind tiles have no time badge.

</td>
</tr>
</table>

## 6. Fields and options

```yaml
- id: bluebird_day                 # unique; also the DOM id of its ranking tile
  scope: ranking                   # optional, default ranking; station = solo only
  format: full                     # full | banner | compact | solo
  visual: photo                    # optional, scene (default) | photo; not on compact
  webcam: { positions: [summit], min_probability: 0.6 }   # optional, live full/banner only
  kpis: [bluebird_day_chance]      # the tile shows the first KPI
  title: { fr: Bluebird, en: Bluebird, es: Bluebird }   # never the period
  title_style: sunrise             # optional, full or banner: sunrise | danger_sign (§3)
  icon: sun                        # optional, web/src/components/Icon.svelte
  periods: [day]                   # optional, live only; default: every period of the KPI
  options:                         # free-form, read by the components
    scene: mountain                # illustration of the `scene` visual
    theme: default                 # default | rewind (overrides the theme)
    # effect: snow                 # solo only: snow | sun | bluebird | wind | cold | stake | summit_stake | bubbles | sunset | a painted scene (spruce … spindrift) | none
```

Refused by `bluebird validate`: an unknown `format` or `scope`, `visual` or
`webcam` on a `compact` or `solo` tile, `scope: station` without `format:
solo` (and the reverse), a solo tile with more than one KPI, a season
KPI or a KPI without `verdicts` (unless `scale`), an unknown `effect`, a
`breakdown` with fewer than two parts, a part, `total` or cap `value` that
is not a driver of the KPI, a weight or `floor` that is not one of its
params, a cap without `total`, a verdict that names the toned band it
belongs to (the name is on the medal), `chart` or
`breakdown` on a ranking tile, a
station tile in `default` / `overrides` / `home` of `config/layout.yaml` or
a ranking tile in its `station` list, `webcam` on a season tile, an empty
`positions`, the old option `photo` (use `visual: photo`), `{period}` in a
title (the time badge shows the period).

The time badge reads `config/periods.yaml`: `badge_days` (one per day of
the horizon, with its day tone), `badge_tonight`, and per period a short
`badge` with its `tone` (none for the whole day).

## 7. Inventory

Every tile of `config/tiles.yaml`, in the order of `config/layout.yaml`
(`default`, the order under a filter, then `station`, the order of the
station page). Titles, filters and periods are in
README.md "Tiles on the site". Checked by `web/src/lib/tilesDoc.test.ts`.

The home page follows this order too (`home.mode: layout` in
`config/layout.yaml`): the Millésime (the rating of the day out of 100), the
bluebird day and the avalanche danger are pinned first, then every other
live tile in this order, grouped by category (Snow, Snow quality, Sky,
Comfort, Access, Safety), each on its first day-grain period not over; at
most 50 tiles. The visibility score (KPI `visibility` in `config/kpis.yaml`,
README.md "Home page visibility score") orders the mood pages (Mood filter,
hidden for now, README.md "Moods") and the home page in `scored` mode.
Nothing about it is drawn on a tile.

| Tile | KPI | Scope | Format | Visual | Kind | Webcam |
|---|---|---|---|---|---|---|
| `millesime` | `millesime` | ranking | full | photo | live | — |
| `bluebird_day` | `bluebird_day_chance` | ranking | full | photo | live | summit ≥ 60 % |
| `avalanche_risk` | `avalanche_risk` | ranking | full | photo | live | — |
| `snowfall_today` | `snowfall_chance` | ranking | full | photo | live | — |
| `powder_alert` | `powder_alert_chance` | ranking | compact | — | live | — |
| `snowmaking` | `snowmaking_chance` | ranking | compact | — | live | — |
| `snow_depth_base` | `snow_depth_base` | ranking | compact | — | live | — |
| `snow_depth_summit` | `snow_depth_summit` | ranking | compact | — | live | — |
| `onpiste_powder` | `onpiste_powder_chance` | ranking | banner | photo | live | — |
| `offpiste_powder` | `offpiste_powder_chance` | ranking | compact | — | live | — |
| `spring_snow` | `spring_snow_chance` | ranking | compact | — | live | — |
| `hard_snow` | `hard_snow_chance` | ranking | compact | — | live | — |
| `heavy_snow` | `heavy_snow_chance` | ranking | compact | — | live | — |
| `easy_conditions` | `easy_conditions_chance` | ranking | compact | — | live | — |
| `whiteout` | `whiteout_chance` | ranking | compact | — | live | — |
| `sunset` | `sunset_chance` | ranking | banner | photo | live | — |
| `starry_night` | `starry_night_chance` | ranking | compact | — | live | — |
| `sunny_slot` | `sunny_slot_chance` | ranking | compact | — | live | — |
| `wind_chill` | `wind_chill_chance` | ranking | compact | — | live | — |
| `mild_day` | `mild_day_chance` | ranking | compact | — | live | — |
| `chains` | `chains_chance` | ranking | compact | — | live | — |
| `lift_wind` | `lift_wind_chance` | ranking | compact | — | live | — |
| `wind_slab` | `wind_slab_chance` | ranking | compact | — | live | — |
| `rewind_2025_26_total_snowfall` | `season_total_snowfall` | ranking | full | photo | season | — |
| `rewind_2025_26_longest_snowfall` | `season_longest_snowfall` | ranking | banner | photo | season | — |
| `rewind_2025_26_domain_snowfall` | `season_domain_snowfall` | ranking | banner | photo | season | — |
| `rewind_2025_26_offpiste_snowfall` | `season_offpiste_snowfall` | ranking | banner | photo | season | — |
| `rewind_2025_26_deep_snow_days` | `season_deep_snow_days` | ranking | banner | photo | season | — |
| `rewind_2025_26_white_days` | `season_white_days` | ranking | banner | photo | season | — |
| `station_millesime` | `millesime` | station | solo | — | live | — |
| `station_bluebird` | `bluebird_day_chance` | station | solo | — | live | — |
| `station_avalanche` | `avalanche_risk` | station | solo | — | live | — |
| `station_snow_depth_base` | `snow_depth_base` | station | solo | — | live | — |
| `station_snow_depth_summit` | `snow_depth_summit` | station | solo | — | live | — |
| `station_powder_alert` | `powder_alert_chance` | station | solo | — | live | — |
| `station_snowmaking` | `snowmaking_chance` | station | solo | — | live | — |
| `station_onpiste_powder` | `onpiste_powder_chance` | station | solo | — | live | — |
| `station_offpiste_powder` | `offpiste_powder_chance` | station | solo | — | live | — |
| `station_spring_snow` | `spring_snow_chance` | station | solo | — | live | — |
| `station_hard_snow` | `hard_snow_chance` | station | solo | — | live | — |
| `station_heavy_snow` | `heavy_snow_chance` | station | solo | — | live | — |
| `station_easy_conditions` | `easy_conditions_chance` | station | solo | — | live | — |
| `station_whiteout` | `whiteout_chance` | station | solo | — | live | — |
| `station_sunset` | `sunset_chance` | station | solo | — | live | — |
| `station_starry_night` | `starry_night_chance` | station | solo | — | live | — |
| `station_sun` | `sunny_slot_chance` | station | solo | — | live | — |
| `station_wind_chill` | `wind_chill_chance` | station | solo | — | live | — |
| `station_mild_day` | `mild_day_chance` | station | solo | — | live | — |
| `station_chains` | `chains_chance` | station | solo | — | live | — |
| `station_lift_wind` | `lift_wind_chance` | station | solo | — | live | — |
| `station_wind_slab` | `wind_slab_chance` | station | solo | — | live | — |
| `station_snow` | `snowfall_chance` | station | solo | — | live | — |

Totals: 52 tiles — 5 `full`, 7 `banner`, 17 `compact`, 23 `solo`; 46 live, 6 season;
1 with a webcam rule. `station_snow` is defined but left out of `station` in
`config/layout.yaml`, so the station page does not show it (the snow alert,
`station_powder_alert`, takes its place).

### Alert capsule and alerts window (not configured tiles)

| Part | File | Content |
|---|---|---|
| Capsule | `web/src/tiles/alerts/AlertCapsule.svelte` | the Spot page and the station page (under the hero, after the row of the date menu and the filter chips), no heading on either: one Liquid Glass capsule (`--nav-glass`, `--glass-edge`, `--float-shadow`; `--surface` with reduced transparency) aligned left, a 2.25rem round per family in config order: `data-alert` colour for a warning or a danger, the icon alone in `--ink-faint` with no alert. The raised families come in front in turn, 5 s each (`ALERT_FRONT_MS`): the round widens in 0.9 s (`cubic-bezier(0.25, 0.8, 0.25, 1)`) to the full name alone ("Avalanche"), 0.8125rem 700, a 2 px line in `currentColor` at 55 % fills under it. Over several resorts (the Spot page, a ski area page) the count of resorts concerned is a badge (`--ink` on `--bg`) in the round's corner, kept while in front; a station page has none. Below 390 px: gap 3 px, padding 4 px 5 px, rounds not in front 2rem, text 0.75rem; the capsule never leaves its box, the family in front shrinks and its text ends with an ellipsis once widened. On screen only, still with reduced motion. A `<button>` each (44 px touch target), opening the window on that family. |
| Window | `web/src/tiles/alerts/AlertsExpanded.svelte` | in `TileExpanded`, the tapped family alone on both pages: its name as the heading, the time badge and the place under it, one card at any level. Spot page: count of resorts, level chip, sentence, the resorts as links to the station page, outlining that tile. Station page: the value, level chip, sentence, then the gauge with the warning and danger marks, the low-reliability note and "Aller à la tuile". Ski area page: as the Spot page (count of its stations concerned, their rows with their values), then "Aller à la tuile". |

### Favourite mark

`web/src/tiles/parts/BadgeFavorite.svelte`: a small filled star right after
the name of a favourite resort or ski area (lib/favorites.svelte.ts): the
podium leader (15 px) and rows (13 px) of every ranking format, the leader
and rows of the expanded ranking, the Spot cards and spot of the day, the
list of all resorts. Colour `--favorite` (gold: `#b07800` light, `#f6c343`
dark), `--favorite-on-image` (`#f6c343`) on photos through
`--favorite-mark`; never cut by an ellipsis (the name shrinks before it).
The star toggle of the station page hero is `components/FavoriteToggle.svelte`
(44 px, outline in the text colour when off).

### Spot cards (not configured tiles)

The [Spot page](README.md#spot-page), the site's home, shows **cards**
that are not tiles of `config/tiles.yaml` and are not counted above: they
come from `spot` in `config/layout.yaml`, one row per section and one card
per resort, and read the same `KpiView` as the tiles (`liveView` of the
section's KPI on the whole day of today or tomorrow), so values, medal
tones, sentences (`verdicts`) and reliability match the tiles. A row shows
its top 10 (`per_section`, `rowCards` of `lib/spot.ts`); its "Tout voir"
is turned off (`see_all: false`, docs/features/current/spot-see-all/).

| Part | Component | Content |
|---|---|---|
| Big rank number | `web/src/tiles/spot/TileSpotRank.svelte` | on each card of a section row, like a streaming service's top 10: the rank over the card's top left quarter, rising `--spot-rank-rise` 1rem above it and leaning `--spot-rank-lean` 0.75rem out on its left, `--font-logo` ExtraBold Italic (Barlow Semi Condensed) at `--spot-rank-size` 9.375rem (figures about 105px tall), filled with `--bg` and outlined by `--spot-rank-stroke` (6px stroke under the fill, so 3px shows): a cut out of the photo, which is not darkened. SVG text placed in em. Decorative (`aria-hidden`); the card's name says the rank. Not on the favourites row, nor in the "Tout voir" grid. |
| Card | `web/src/tiles/spot/TileSpot.svelte` | the resort's photo (`tilePhoto('leader')`, the mountain scene without one) under `--spot-shade`; top: rank chip (none under a big rank number, `ranked`) and driving time chip, a red round per danger alert of the resort (`tiles/alerts/AlertIcons.svelte`); bottom: name (one line, scrolling when too long), the row's icon and KPI name, value (in its band metal with the band's medal for a toned band), sentence on two lines at most, reliability dots in the text colour. An `<a>` to the station page. |
| Spot of the day | `web/src/tiles/spot/TileSpotHero.svelte` | the same on a large card (`--tile-spot-hero-h`): eyebrow "Ton spot du jour", name, value 3.25rem with its medal, sentence, chips of the `hero.reasons` values and the drive, how it was chosen, "Voir la station". |

### Station cards (not configured tiles)

The page of a **ski area** (README.md "Station page") shows its resorts as
**station cards** in a row under the hero, scrolled sideways (scroll snap,
no scrollbar) when they overflow; not tiles of `config/tiles.yaml`, not
counted above.

| Part | Component | Content |
|---|---|---|
| Card | `web/src/tiles/station/TileStation.svelte` | the resort's photo (`tilePhoto('leader')`, the mountain scene without one) under `--spot-shade-side`; at the bottom left its name (0.9375rem 700, one line, scrolling when too long: "Long names" in §9) and its flag(s), a chevron on the right. An `<a>` to the station page (`placeRoute`), named "Voir la page de …". |

## 8. Changing tiles

| Task | Where |
|---|---|
| Change the station cards of a ski area's page | `TileStation.svelte`, `--tile-station-*` in `base.css`, `PageStation.svelte` (`.members-row`), this file (§7 "Station cards", §9) |
| Change the Spot page cards | `spot` in `config/layout.yaml` (sections, hero, `per_section`, `see_all`), `TileSpot.svelte` / `TileSpotHero.svelte` / `TileSpotRank.svelte`, `--tile-spot-*` / `--spot-*` in `base.css`, this file (§7 "Spot cards", §9) |
| Add or change a tile | `config/tiles.yaml`, `config/layout.yaml`, this file (§7), README.md "Tiles on the site"; a tile of a new live KPI needs the KPI `visibility` block to reach the home page |
| Add a format | `TileFormat` in `pipeline/src/bluebird_pipeline/config.py`, `web/src/tiles/ranking/Tile<Xyz>.svelte`, `registry.ts`, this file (§2 + a picture in `render.mjs`) |
| Add a visual or a scope | the `Tile*` literal in `config.py`, the components, this file (§1/§3 + a picture) |
| Add or reorder a station page tile | a `scope: station`, `format: solo` tile in `config/tiles.yaml` (one live KPI, option `effect`), its id in `station` of `config/layout.yaml`, the KPI `verdicts` in `config/kpis.yaml` (three languages; none for a `scale` display), this file (§7), README.md "Station page" |
| Link a station webcam | `webcams` in `config/stations/<massif>.yaml`, tile `webcam` rule, this file (§5, §7) |
| Change what a tile shows (a badge, the podium, a section of the explanation) | the components, then the doc "Lire une tuile" for users: `web/src/docs/DocTileParts.svelte` (example tile and explanation with numbered marks), `DocVisual.svelte` (the other visuals) and the steps of the doc `guide` in `config/pages.yaml` (page `front`: 8 steps, page `signs`: 6, same count as the marks, tested) |
| Show a KPI on an official scale, or as certified | `display: scale` with its `steps`, `certified`, `certified_source` (with `issued_driver` for the issue date of the source) in `config/kpis.yaml`; colours `--danger-*` / `--verified-*` in `tokens.css`, `[data-scale]` in `base.css`; this file (§4) and `render.mjs` (`display: 'scale'`) |
| Add a styled title | `TitleStyle` in `config.py`, its editorial split, emblem and edge in `TileTitleStyled.svelte` / `TileRanking.svelte` (`.edge-line`) with `--title-*` tokens, tile `title_style`; this file (§3, §9) and `render.mjs` (`emblem`, `editorialTitle`) |
| Change the time badge | labels and `tone` of the periods in `config/periods.yaml`, colours `--when-*` / `--tone-*` / `--ticket-*` in `tokens.css`, `BadgeTime.svelte`, `TONE_ICONS` in `web/src/lib/periods.ts`, this file (§5, §9) |
| Change the look | `tokens.css` / `base.css` first, then the components, §9 of this file, and `render.mjs` so the pictures stay true |

After a change to `config.py`: `uv run bluebird schemas`, `npm run gen:types`.

## 9. Design: Nuit étoilée

The tile design since November 2026. Goal:
readable and sober, with Liquid Glass on surfaces and images only. A new axis,
value or format reuses these rules; it never brings its own colours, fonts or
sizes. Values below are the tokens of `web/src/styles/tokens.css` (palette,
fonts, radii) and `web/src/styles/base.css` (tile sizes, glass recipes).

### Principles

1. **Data first.** The leader's value is the biggest, most contrasted thing
   on a tile, the second and the third next; everything else is quieter.
2. **One accent.** Midnight blue for chosen states, electric blue for links
   and bars. Semantic colours (Rewind red, LIVE red, stale amber, service
   states) are separate and never decorative. The only other decorative
   colours are the section tones that start the gradient of each Spot row
   title ("Section titles" below): one per row, so the rows tell apart.
3. **Glass only where it adds depth**: cards, podium rows on an image, chips, and
   controls laid on an image. The page background stays plain, never a
   gradient or an animation (CONTEXT.md invariant 14).
4. **Same face, two weights.** Sora for everything: 700 with tight tracking
   for titles and values, 400–600 for text. The sport italic (Barlow Semi
   Condensed 800) is kept for the logo and the big rank numbers of the Spot
   rows. Styled titles (`title_style`,
   §3) are Sora too (800 for the editorial word).
5. **Equal sizes.** Every tile of a format has the same collapsed size, so the
   grid stays calm whatever the data.

### Palette (role tokens)

| Role | Token | Light | Dark |
|---|---|---|---|
| Page | `--bg` | `#e9eef7` | `#050b18` |
| Card surface (under the glass) | `--surface` | `#fbfcfe` | `#0b1530` |
| Lines, separators | `--line` | `#d8e0ee` | `#1a2850` |
| Text / soft / faint | `--ink` · `--ink-soft` · `--ink-faint` | `#0a1630` · `#3b4d70` · `#56688a` | `#e8eeff` · `#b7c4e0` · `#8fa0c4` |
| Chosen state (chips) | `--brand` / `--on-brand` | `#0a1f5c` / white | `#4f8cff` / `#04122a` |
| Links | `--link` | `#1d4ed8` | `#8db4ff` |
| Spot row titles (start of the gradient, `tone` of the section, each ≥ 4.5:1 on `--bg`) | `--section-wine` · `-blue` · `-ice` · `-violet` · `-pine` · `-sun` · `-gold` (favourites) | `#a3174f` · `#1d4ed8` · `#0e6f8c` · `#5b3fd6` · `#0d6e3c` · `#a14f00` · `#8a5d00` | `#ff8fb8` · `#4f8cff` · `#5fd3f3` · `#a99bff` · `#5ee6a0` · `#ffb547` · `#f6c343` |
| Spot rank numbers (outline; the fill is `--bg`) | `--spot-rank-stroke` | `#6f81a6` | `#9aa7c4` |
| Value pills (expanded ranking) | `--pill-bg` · `--pill-ink` · `--pill-border` | `#e3ebfb` · `#0a1f5c` · `#cfdcf6` | `#13224a` · `#e8eeff` · `#1f3366` |
| Bars (graphics only) | `--prob-low` → `--prob-high`, `--track` | `#a9bde6` → `#1d4ed8`, `#dce4f2` | `#2a4a92` → `#4f8cff`, `#1a2850` |
| Glass edge / top highlight | `--glass-edge` · `--glass-hi` | white 75 % · white 90 % | white 14 % · white 16 % |
| Rewind | `--rewind-red` · `--rewind-ink` | `#c8102e` · `#b00d27` | `#c8102e` · `#ff8a98` |
| Mood chip (text, border) | `--mood-1` … `--mood-5` | `#c2185b` · `#b45309` · `#047857` · `#0369a1` · `#6d28d9` | `#ff8fc0` · `#ffb86b` · `#6ee7b7` · `#7cc8ff` · `#c4a8ff` |
| Mood chip chosen (fill) | `--mood-fill-1` … `--mood-fill-5` / `--on-mood` | `#be185d` · `#b45309` · `#047857` · `#1d4ed8` · `#6d28d9` / white | same |
| LIVE badge | `--live-bg` / `--on-live` | `#d0021b` / white | same |
| Old values clock (tile fronts, left of the time badge) | `--stale-mark` · `--stale-mark-shade` | `#e86a00` · black 35 % (drop shadow) | `#ff9a3c` |
| Certified rosette | `--verified-bg` / `--verified-ink` | `#1d6ff2` / white | `#3b82f6` / white |
| Styled title `danger_sign` (danger sign, hazard stripes of the banner edge) | `--title-sign-bg` / `--title-sign-ink` | `#ffd400` / `#111111` (≥ 12:1) | same |
| Styled title `sunrise` (gradient word, rising sun, dawn edge) | `--title-sunrise-1` · `-2`, `--title-sunrise-shade`, `--title-sun-glow` | `#ffd166` · `#fb8500`, black 40 %, `#ffd166` | same |
| Effects of `solo` tiles (snow, wind streaks, clouds and overcast sky of the snow) | `--solo-snow` · `--solo-wind` · `--solo-cloud` · `--solo-overcast` | slate blue 90 % (flakes read grey against a bright sky) · white 60 % (on the painted sky) · slate 30 % · slate 20 % | white 85 % · ice 55 % · ice 20 % · ice 24 % |
| Windsock of `solo` tiles (wind): stripes, shade of the folds and inside, light, pole | `--solo-sock-1` · `--solo-sock-2` · `--solo-sock-shade` · `--solo-sock-light` · `--solo-pole` | `#ec5a24` (airfield orange) · `#f6f7f9` · `#3b4352` · white · `#8b96a6` | `#cf5223` · `#c3ccd8` · `#0e131c` · `#e6edf6` · `#66717f` |
| Frozen pane of `solo` tiles (cold): ice, fog of the edges, glass mild and frozen, reflection | `--solo-frost` · `--solo-frost-fog` · `--solo-pane-1` · `--solo-pane-2` · `--solo-sheen` | white 95 % · white 60 % · `#dbe3ec` · `#a8c3e3` · white 45 % | ice 58 % · ice 24 % · `#172338` · `#183457` · ice 7 % |
| Sun scene of `solo` tiles: painted sky (grey top, foot; blue top, foot) | `--solo-sky-grey-1` · `-2` · `--solo-sky-blue-1` · `-2` | `#8f9aa8` · `#c4cbd3` · `#3d86e0` · `#b9dbfb` | `#262d39` · `#3b4350` · `#0f3a80` · `#2c68b4` |
| Sun scene: clouds, lit top · body · base (grey deck; sunlit cumulus) | `--solo-cloud-grey-1…3`; `--solo-cloud-white-1…3` | `#d5dae1` · `#aab3bf` · `#7c8796`; white · `#eaf0f7` · `#a9b8cc` | `#5a6372` · `#424a57` · `#2a3039`; `#7486a8` · `#536688` · `#364462` (kept dim: the white text stays readable over them) |
| Sun scene: snowy ridges (far, crest, foot) | `--solo-ridge-1…3` | `#a9c3e2` · `#f5f9fe` · `#bccde3` | `#34507c` · `#9fb6d8` · `#4d6896` |
| Sun scene: light (bloom, core, rays and beams, lens-flare tint, glints) and text shadow | `--solo-sun` · `--solo-sun-core` · `--solo-sun-ray` · `--solo-flare` · `--solo-glint` · `--solo-text-shadow` | warm 85 % · warm white · warm white 50 % · ice 60 % · deep amber 95 % (white would vanish on the white snow) · white shadow 55 % | warm 60 % · warm white · warm 32 % · ice 40 % · white 95 % · midnight shadow 60 % |
| Snow stake of `solo` tiles (`stake`, `summit_stake`): red and white bands, outline, cap | `--solo-stake-1` · `--solo-stake-2` · `--solo-stake-edge` · `--solo-stake-cap` | `#c63c33` · white · `#8d9bb3` · `#2b3447` | `#a8352f` · `#cdd6e6` · `#060c1a` · `#1a2236` |
| Snow stake: snow (crust, body, deep shade; the summit's colder snow), farther snow, crest behind the summit | `--solo-drift-1…3`; `--solo-drift-summit-1…3`; `--solo-drift-far-1…2`; `--solo-crest-1…2` | white · `#f1f5fb` · `#c8d5ea`; white · `#ecf3fd` · `#b9cbe8`; `#dbe4f2` · `#cdd8ea`; `#dfe7f3` · `#9fb0c9` | `#9db2d6` · `#4a6290` · `#1f2f52`; `#b8ccef` · `#4f6a9e` · `#1b2c54`; `#2a3c62` · `#16233f`; `#3b5079` · `#16233f` |
| Snow stake: rim of the crust, ripples, shadows, grain, spindrift, glints; rocks, dry grass | `--solo-drift-rim` · `-ripple` · `-shade` · `-grain` · `-spin` · `-glint`; `--solo-rock-1…2` · `--solo-grass` | white · `#a9bbd8` · `#8ea3c6` · white 35 % · white 85 % · `#7fa8ec`; `#6b707a` · `#8c929c` · `#9a8f63` | ice 75 % · `#132039` · `#0b1428` · white 22 % · ice 60 % · `#eef4ff`; `#3a414d` · `#59616e` · `#6c6a4e` |
| Snow stake at the summit: rime ice, its outline, frost over the stake, glaze of the crust | `--solo-ice` · `--solo-ice-edge` · `--solo-ice-frost` · `--solo-ice-glaze` | `#f5faff` · `#8fb2dd` · white · white 95 % | `#dbe9ff` · ice 90 % · `#cfe0f5` · ice 55 % |
| Champagne bubbles of `solo` tiles (`bubbles`): outline and fill, glow from the bottom, sparkles, highlight; per cru `--band-<tone>-bubble`, `-bubble-glow`, `-bubble-spark` mapped by `[data-band]` (`base.css`) | `--solo-bubble` · `--solo-bubble-glow` · `--solo-bubble-spark` · `--solo-bubble-shine` | gold `rgba(176,128,14,.75)` · silver `rgba(110,122,142,.65)` · bronze `rgba(150,88,42,.7)` · neutral `rgba(70,98,138,.5)` · wine `rgba(142,42,74,.6)`; shine white 90 % | gold `rgba(243,210,122,.9)` · silver `rgba(227,232,240,.85)` · bronze `rgba(240,185,142,.85)` · neutral `rgba(232,238,255,.6)` · wine `rgba(242,169,196,.6)`; shine white 75 % |
| Sunset of `solo` tiles (`sunset`): sky grey (top, foot) and clear (zenith → horizon) | `--solo-dusk-grey-1…2` · `--solo-dusk-sky-1…5` | `#a3abba` · `#d6d4da`; `#7f9bd6` · `#a9b4e2` · `#d6b6d8` · `#f8c3a6` · `#ffe2b0` | `#2b3144` · `#6a6872`; `#0d1650` · `#2a3a8c` · `#7e5aa0` · `#f48a62` · `#ffd27e` |
| Sunset: the sun (rim of the disc, core, bloom, rays), clouds (shade, lit underside), cirrus | `--solo-dusk-sun` · `-core` · `-glow` · `-ray`; `--solo-dusk-cloud-1…2` · `--solo-dusk-cirrus` | `#ffa860` · `#fffdf2` · `#ffd08a` · warm white 60 %; `#a9a6c6` · `#ffc9a0` · `#ffc2cc` | `#ff9a4a` · `#fffbe6` · `#ffc070` · warm white 55 %; `#3a3a5e` · `#ffa86a` · `#ff9fb0` |
| Sunset: ranges (far; snow in shade, lit face, shadowed face, rock; middle; near slope top, foot) | `--solo-dusk-far` · `-snow` · `-lit` · `-shade` · `-rock` · `-mid` · `-near-1…2` | `#c4a9c6` · `#d8d6ef` · `#ffd8c4` · `#b9b8de` · `#9a96b8` · `#a59fc2` · `#f2e6ee` · `#c3bedb` | `#84507e` · `#6b6aa8` · `#ffb48c` · `#4b4a8a` · `#2b2547` · `#1f1940` · `#b0809a` · `#272450` |
| Sunset: light on the crests, valley mist, shade of the Earth, Venus, glints, veil under the text | `--solo-dusk-rim` · `-mist` · `-earth` · `-star` · `-glint` · `-veil` | `#fff1e4` · `#ffe6d6` · `#9d9ac8` · white · white · white 50 % | `#ffd2b0` · `#ffb890` · `#2c2a5e` · `#fffaf0` · `#fff0e8` · midnight 55 % |
| Charts of the expanded solo tile (not shown for now): marks, sunshine fill, chosen period | `--chart-mark` · `--chart-sun` · `--chart-chosen` | `--prob-high` (`#1d4ed8`) · `#c77700` · blue 9 % | `#4f8cff` · `#cc8714` · blue 14 % |
| Place pill and buttons over the header of the expanded tiles (blurred) | `--expanded-glass` | white 62 % | midnight 55 % |
| Gauge of a `scale` level in the expanded solo tile | `--scale-swatch` (set by every `data-scale` level) | level colours; level 5 chequered at 6px | same |
| Sheen of a `scale` solo tile (once when it comes into view or another day is shown) | `--scale-sheen` · `--scale-sheen-tail` | white 34 % · white 10 % | same |
| Fill of a patterned `scale` level on a solo tile and its expanded box | `--scale-solo-fill` (level 5 only) | red, the red and black chequer (22px) rising from the bottom right corner | same |
| Text on a tile image (`full`, the band of `banner`, header of the expanded ranking tile), its shadow and the shade under it | `--on-image` · `--image-text-shadow` · `--image-shade` | white · midnight shadow 45 % · midnight 40 % at the top, clear at 30 %, 45 % at 62 %, 85 % at the bottom | same |
| Podium rows on an image (`full`) | `--podium-glass-bg` · `-edge` · `-ink` · `-solid` (reduced transparency) | white 18 % · white 42 % · white · midnight 72 % | same; Rewind theme: solid red |
| Station page hero (text on the photo; the photo runs up under the logo) | `--hero-ink` · `--hero-soft` · `--hero-scrim` · `--hero-shade` · `--hero-top` · `--hero-logo-a` / `-b` / `-frame` | white · white 74 % (elevations) · midnight 62 % · black 45 % · midnight 50 % at the top, clear at `--header-h` + 3rem (veil behind the logo) · logo on the photo: white, `#5db4ff`, white frame, `drop-shadow` black 45 % | same |
| Flags of Andorra (civil) | `--flag-ad-blue` · `--flag-ad-yellow` · `--flag-ad-red` | `#10069f` · `#fedd00` · `#d50032` | same |
| Scale levels (avalanche danger, European colours) | `--danger-1-bg` … `--danger-5-bg` / `-ink` | `#3fa34d` · `#ffe11a` · `#ff9317` · `#dc0712` · `#dc0712` with `#120a0a` checkerboard / dark ink on 1–3, white on 4–5 | same (official colours) |

**Medal tones** (`tone` of a band of a `value` display: `gold`, `silver`,
`bronze`, `neutral`, `wine`; `data-band` in `base.css` maps the
`--band-<tone>-*` tokens of `tokens.css` to role variables). Any `value`
KPI may give its bands a tone; the Millésime does (grand cru gold, premier
cru silver, bon cru bronze, petit cru neutral, piquette wine).

| Where | Role variables | Recipe |
|---|---|---|
| Leader's value on an image (`full`, `banner` band, header of the expanded ranking, where the band's name sits on its medal beside the value, `BadgeMedal onImage`) | `--band-metal`, `--band-metal-shadow` | gradient text (`background-clip: text`, transparent colour) at 160°, light / mid / dark / light stops of the metal; `filter: drop-shadow` midnight 55 %, never `text-shadow`; `neutral` = plain white |
| Band name under it (ranking tile) or beside the value (`BadgeMedal`: solo tile and its expanded header; header of the expanded ranking with `onImage`, which skips `--band-ink-medal*`) | `--band-medal` · `--band-medal-ink` · `--band-medal-edge` · `--band-medal-shadow`; on a plain card a tone may set `--band-ink-medal*` first | a pill (radius 999px, 3px 10px), metal gradient with dark ink (gold `#2b1d00`, ≥ 7:1), 1px edge, midnight 35 % shadow; `neutral` = white 18 % glass with white ink (on a plain light card: midnight 6 % with a midnight ink `#0a1630` and a 30 % edge, `--band-neutral-ink-medal*`) |
| Value pill of the expanded ranking rows (no band name; the unit far smaller, `TileValue` at `--value-unit-size` 0.45em); bounds of each band on the "?" ("Que veut dire la note ?") | `--band-chip` · `--band-chip-edge` · `--band-chip-ink` | light: pale tint of the metal with a dark ink of its hue (≥ 7:1); dark: the metal at 14–24 % with a light ink; `neutral` = the usual `--pill-*` |
| `solo` tile and its expanded header (no image) | `--band-<tone>-ink-metal` → `--band-ink-metal` · `--band-ink-shadow` · `--band-chip` | the value in the metal of its band as on the ranking tile (dark mode: `--band-<tone>-metal` and `--band-metal-shadow`; light mode: darker gradients, gold `#c99a2e → #9a6f08 → #6e4c00`, silver `#8a94a6 → #5b6576 → #3d4554`, bronze `#b9773f → #8a4f1f → #6a3712`, neutral `#0a1630`, wine `#a8436a → #7a2445 → #5e1730`, no shadow); decimals at half size, the unit at 0.3em (`TileValue`, also the leader and the podium rows of the ranking tile, the expanded ranking); the band's name on a medal beside the value (`BadgeMedal`); a radial wash of the chip from the top right corner (130 % × 100 %, clear at 70 %) |

**Day colours** (`--when-<tone>`, the day cell of the time badge): dark, with
white text (`--when-ink`), at 88 % over the card, or at 80 % with a blur on
an image.

| Day tone | Label (fr · en · es) | Light | Dark |
|---|---|---|---|
| `today` | Auj. · Today · Hoy | `#0b3b66` | `#1b5c99` |
| `tonight` | Cette nuit · Tonight · Esta noche | `#2e1a6b` | `#4a3699` |
| `tomorrow` | Dem. · Tmrw · Mañana | `#0f4c45` | `#17706a` |
| `weekend` (a Saturday or Sunday after tomorrow) | Sam. 16 · Sat 16 · Sáb 16 | `#7a4a1c` | `#8c5a26` |
| `later` (another day after tomorrow) | Lun. 18 · Mon 18 · Lun 18 | `#3b465e` | `#4a5672` |

The date menu writes the weekend initials in `--when-weekend-ink`
(`#7a4a1c` light, `#f0b98e` dark) and draws each day's bar in its day
colour. Its pill and the band at the foot of its menu are filled with the
exact day colour of the chosen day (the table above, no mix, no glass),
text and focus ring in `--when-ink`; the colour passes to another day's in
0.45 s (none under reduced motion). White on every day colour stays at
4.5:1 or more (`dayCalendar.test.ts`).

**Moment colours** (`--tone-<tone>-*`, the moment cell): one hue per moment
of the ski day, like the lenses of the logo, always soft: `-bg` at 24 % over
the card with `-text`, or at 42 % over `--ticket-glass` (dark glass) on an
image with white text and a `-vivid` icon. The same style every day: the day
colour tells today from tomorrow.

| Tone | Periods | `-bg` | `-text` light · dark | `-vivid` |
|---|---|---|---|---|
| `morning` | morning | `#f9a8d4` | `#be185d` · `#f9a8d4` | `#f9a8d4` |
| `midday` | midday | `#fde047` | `#854d0e` · `#fde047` | `#fde047` |
| `afternoon` | afternoon | `#f59e0b` | `#92400e` · `#fbbf24` | `#fbbf24` |
| `evening` | evening, sunset | `#7c3aed` | `#6d28d9` · `#c4b5fd` | `#c4b5fd` |
| `night` | night, overnight (tomorrow; today: "Cette nuit") | `#1e1b4b` (dark `#3730a3`) | `#3730a3` · `#a5b4fc` | `#a5b4fc` |

These colours never appear elsewhere: none is red (Rewind, LIVE) or amber
(stale: the clock and the "Données de" pill).

Text pairs keep at least 4.5:1; `--prob-*` and `--sky` are for bars and
marks only, never text.

### Typography

Sora Variable, self-hosted (`@fontsource-variable/sora`, `--font-sans`,
`--font-display`). Titles and values use `--display-weight` (700) and
`--display-tracking` (−0.02em).

| Element | Size | Weight | Notes |
|---|---|---|---|
| Tile title (every format) | 1.0625rem | 700 | long titles (> 22 chars) 0.9375rem, one line, ellipsis; never the period |
| Styled title on `full` (editorial) | 0.75rem / 2.125rem | 700 / 800 | small line in capitals, tracking 0.14em, emblem 15px; the word on one line, ellipsis |
| Styled title on `banner` | 1.0625rem | 700 | emblem 19px before the title; edge 6px under the image band |
| Leader's value | 3.5rem (`banner` 3.25rem, `compact` 2.75rem) | 700 | unit at 0.5em; a scale level 2.25rem on its colour block (2.75rem alone on a filled `compact`), its step name at 0.4em in capitals on the same line, after "/5"; the resort's name and dots on the next line, 8px below (same in the expanded tile, 10px) |
| Leader's name | 1.0625rem (`compact` 0.9375rem) | 700 | reliability dots 7px below |
| Podium rows (second, third) | rank 0.875rem, name 0.9375rem, value 1.1875rem | 700 / 600 / 700 | `full`: glass rows 2.625rem high; `banner`: rows 3rem with a line; `compact`: 0.8125rem / 0.875rem, no dots |
| Expanded ranking: leader's value / name / sentence | 3.75rem / 1.125rem / 1rem | 700 / 700 / 600 | list title 1.0625rem 700, count 0.8125rem 600 |
| Ranking row (expanded): rank, name / value pill | 0.9375rem / 1.1875rem | 700, 600 / 700 | pill unit 0.6875rem |
| Corner badge | 0.6875rem | 800 | uppercase, 0.1em tracking |
| Time badge | 0.625rem | 700 | uppercase, 0.06em tracking, icon 12px; label line-height 1.4 so accents (MAÑ., APRÈM) are not clipped |
| Data date (above the tiles) | 1.625rem | 700 | sub-line 0.8125rem |
| Chips of the bars | 0.8125rem | 600 | |
| Tile back: title / text / section labels | 1.625rem / 0.875rem / 0.6875rem | 700 / 400 / 800 | labels uppercase; reliability level 1.375rem |

### Section titles

The titles of the Spot rows ("Meilleures stations", "Tes stations
favorites"…, `PageSpot.svelte`): Sora 700 at 1.375rem with the display
tracking, filled with a gradient from the row's tone to `--ink`, spread
over the title's own width (`width: fit-content`, `--ink` reached at
115 %) so every title fades the same way; no shadow (gradient text never
takes a `text-shadow`); plain `CanvasText` in forced colours. No icon
before it. Each section of `spot.sections` (`config/layout.yaml`) names
its `tone` (`SectionTone` in `config.py`: `wine` for the Millésime, `blue`
for the closest, `ice` for the snow, `violet` for the powder, `pine` for the off-piste, `sun` for
the sunshine; default `blue`), drawn from `--section-<tone>`; the
favourites row is `gold`, like its star, and no section takes it
(`spot.test.ts`). Every tone reads at 4.5:1 or more on `--bg` in its
mode: in light mode deep shades, never `--brand`, whose midnight blue is
as dark as the text and would not show the fade. The subtitle under it
stays 0.8125rem 500 in `--ink-soft`, and the row starts 18px below; the
first row stands 14px further from the spot of the day (`.section.lead`).

### Shapes and sizes

| What | Token / value |
|---|---|
| Card radius | `--radius-l` 24px |
| Podium rows, inner boxes | `--radius-m` 16px |
| Chips, badges, pills | 999px |
| Time badge | 5px, height 1.375rem, cells padded 6px (rectangular on purpose) |
| Image band of `banner` | `--tile-banner-h` = `--tile-front-h` − `--tile-banner-rows-h` 7rem (head and leader; 250px at 390px); the second and the third in the 7rem below |
| `compact` tile | `--tile-compact-h` = `--tile-solo-h` (10.75rem, 172px) |
| Gap between tiles | `--tile-gap` 18px |
| Room under the last tile | `--page-end` (`base.css`): the navigation bar's height, its bottom offset and the safe area, so the bar never covers a tile |
| `full` / `banner` tile | `--tile-front-h` = 2 × `--tile-compact-h` + `--tile-gap` (362px); heights include the card's border |
| Ranking tile head | padding 14px 16px 0 26px; badges in a column on the right, 6px apart |
| Ranking tile panel | padding 6px 26px 18px (room for the edge arrows; `compact` 4px 26px 12px) |
| `solo` tile | `--tile-solo-h` 10.75rem for every solo tile; head: title 1.0625rem 700 left, time badge right; padding 26px on the sides (room for the edge arrows, centred on the height); value 2.75rem (a scale level too, with "/5" at 0.45em and its step name 1.25rem beside it), sentence 0.9375rem 600 on two lines at most, dots 7px; one column, two from 768px, three from 1100px |
| Expanded tiles (solo and ranking) | the window inset 16px (+ safe areas) and `--gutter`, at most 560px wide, `--surface`; header `--tile-expanded-hero-h` 19rem: place pill 2rem high at 16px, "?" and "×" 44px round at 10px, value 3.75rem, sentence 1.0625rem 600; below: padding 16px 18px, facts in 2 columns 10px apart, cards 14px padding, radius `--radius-m`, label 0.75rem 600, figure 1.375rem 700 |
| "?" / "×" buttons (expanded tiles) | 44px round, top and right 10px |
| Station cards (a ski area's page) | `--tile-station-w` 11rem × `--tile-station-h` 4.5rem (176 × 72px), `--radius-m`, 10px apart, the row padded by `--gutter` (snap at the gutter) and 16px below; padding 10px 10px 10px 12px |
| Spot cards (Spot page) | `--tile-spot-w` 16.75rem × `--tile-spot-h` 16.5rem (268 × 264px), a row of ten scrolled sideways on every screen (arrows with a mouse from 768px), each card with its big rank number over its top left corner (`--spot-rank-size` 9.375rem Barlow Semi Condensed ExtraBold Italic, `--bg` fill, `--spot-rank-stroke` outline: `#6f81a6` light, `#9aa7c4` dark; `--spot-rank-rise` 1rem above the card, `--spot-rank-lean` 0.75rem left of it; cards `--spot-rank-gap` 1.75rem apart, so 1rem before the next number; 18px between a row's title and its cards); "Tout voir" (turned off) an auto-fill grid of columns at least that wide; spot of the day `--tile-spot-hero-h` 26rem; padding 12px 14px 14px; name 1.0625rem 700, value 2.125rem (unit 0.36em), medal 0.625rem, sentence 0.8125rem 600 on two lines; chips on `--podium-glass-solid` |

Two `compact` tiles plus one gap equal one `full` / `banner` tile (2 × 172
+ 18 = 362px): on wide screens `full` and `banner` span two grid rows
(`tileRows`).

### Surfaces (glass recipes)

| Surface | Recipe |
|---|---|
| Card (`.card-body`) | `--card-bg` (surface at 78 %), 1px `--glass-edge`, `inset 0 1px 0 --glass-hi` + `--shadow`, `backdrop-filter: blur(20px) saturate(1.6)` |
| Podium row on an image (`full`) | `--podium-glass-bg`, 1px `--podium-glass-edge`, `--podium-glass-ink`, blur 12px saturate(1.4), no text shadow; `--podium-glass-solid` with reduced transparency; reliability dots in the text colour (filled 100 %, empty 35 %), never `--prob-high` on a photo |
| Chip | surface at 75 %, 1px `--line`, inset highlight; chosen: `--brand`, no glass |
| Floating chips and place pill (under the header's island) | `--nav-glass`, blur 22px saturate(170%), 1px `--glass-edge`, inset `--glass-hi`, `--float-shadow`; 2.25rem high; chosen: `--brand`; opaque `--surface` with reduced transparency |
| Mood chip | `--surface` inside a 1px border of the `--mood-*` band, text in the same band (`background-clip: text`), both sliding left to right over 4 s (the band repeats once over 200 % of the chip); chosen: the `--mood-fill-*` band with white text; static with reduced motion. The only moving chip, never a page background |
| Place pill and buttons of the expanded tiles | `--expanded-glass` (white 62 % light, midnight 55 % dark), blur 12px saturate(140%), buttons with a 1px `--glass-edge`; opaque `--surface` with reduced transparency |
| Floating menu (share menu, place menu, the Spot page's starting point and longest drive: `AppMenu.svelte`) | `--menu-glass` (white 62 % light, midnight 52 % dark), 1px `--glass-edge`, `inset 0 1px 0 --glass-hi` + `--menu-shadow`, `backdrop-filter: blur(24px) saturate(180%)`, radius `--radius-l`; rows on `--menu-row` when hovered or focused; opaque `--surface` with reduced transparency |

Every glass surface falls back to its opaque colour with
`prefers-reduced-transparency: reduce` and without `backdrop-filter`.
A theme may make the rows solid: the Rewind theme sets red
`--podium-glass-*` tokens (`[data-tile-theme='rewind']` in `base.css`).

### Images

- `banner`: the image is a band at the top of the card (`--tile-banner-h`,
  all but the 7rem of the two rows below), under the head and the leader,
  with the shade.
- `full`: the image covers the whole card; a shade (`--image-shade`:
  darker behind the head and the values) keeps white text legible.
- The expanded ranking tile shows the same image, larger, in its header.
- White text and white glass appear only on an image with its shade; marks
  laid on an image (reliability dots, bars) are white too.

### Text over a painted scene

A painted solo scene (an effect whose `paintsSky` is true: sun, bluebird,
wind, snow stakes, sunset and the painted scenes) has bright snow under a
dark sky: no single ink reads everywhere. Once the scene has settled (the
effect's `onsettle`, about 0.9 s after a change, a resize or a new
appearance), `inkTile` (`tiles/solo/tileSoloInk.ts`) reads the pixels under
each text and control (title, value, sentence, dots, arrows, share button;
on the expanded header: title, value, sentence, arrows) and gives it an ink
(`data-ink`):

- `light`: `--solo-ink-light` with the dark halo `--solo-halo-light`;
  `dark`: `--solo-ink-dark` with the light halo `--solo-halo-dark`; icons
  get `--solo-icon-halo-*` as a drop shadow (rules in `styles/base.css`);
- the tile keeps its own ink while it reaches 4.5:1 (`INK_CONTRAST`) on the
  mean of the backdrop, its brightest tenth for a light ink (its darkest for
  a dark one) counting ×1.6 for the halo, or while the other ink is not
  1.3 times better (`INK_SWITCH`: a white title over a blue sky and a small
  cloud stays white);
- when even the chosen ink falls short, a strong halo (`data-halo="strong"`,
  `--solo-halo-*-strong`);
- the share image does the same for the resort's name over its scene.

Measured on every band of every scene (390 px, both modes): the sentence of
`corduroy`, `fresh_tracks`, `corn`, `hoarfrost`, `whiteout` and `deckchair`
turns navy over the snow; the light ink stays over the night skies.
- Photos (`visual: photo`) are free-licence pictures of the leading station;
  without one, the illustration (`TileArt`, colours `--banner-*`).

### Motion and states

- Panels slide with native scroll snap; the time badge of the head fades
  to the next one (180 ms). A tap grows the tile into its expanded window
  (460 ms morph, 380 ms back); a plain fade with reduced motion.
- Tiles arrive and leave with the `arrive` / `leave` transitions; nothing else
  moves, and never the page background. `solo` tiles have the first tile
  effects (`TileSoloEffect.svelte`): an animated background between the
  background and the text, its level set by the value, inside the tile,
  paused off screen, a still frame with reduced motion. Planned: effects
  on ranking tiles, permanent or flash (a sun glint, once per view; [Tile effects on ranking tiles](docs/features/future/ranking-tile-effects/ranking-tile-effects.md)).
- Focus: 3px `--focus` ring, 2px offset.

### Long names

Resorts show their full official name (`name`; no station sets a
`short_name`). A name wider than its box scrolls in a loop
(`tiles/parts/TileMarquee.svelte`, `tileMarquee.ts`):

- triggered by the measured width (`offsetWidth` of the name against the
  box's `clientWidth`, 1 px tolerance), never by a count of characters:
  the room changes with the value beside the name and the letters;
- one cycle: still for 35 %, then one slide with `cubic-bezier(0.65, 0,
  0.35, 1)` (slow, fast, slow) by the name's width plus a 2.5em gap, until
  its copy (out of the flow, `aria-hidden`) is where the name was; about
  60 px/s on average, the slide between 2 and 8 s (`marqueeDuration`);
- edges: a 0.75em fade on the right of the box while the name scrolls;
  on the left, the name leaving fades once it moves, but never the copy
  arriving: the left fade is a mask on the name itself (`.leaving`),
  moved the other way at the same pace as the slide (`shift`, in step with
  `slide`, both by `--marquee-distance`) so it stays on the box's edge;
  `--marquee-fade-start` is registered in `styles/base.css`; masks, so it
  works on photos, glass and plain cards in both modes;
- plays only on screen (60 % visible), from the start each time it comes
  into view; still, with an ellipsis, with reduced motion;
- used by the names of the ranking tiles (leader and rows), the header of
  the expanded ranking, the Spot and station cards and the header's station
  island; the expanded ranking rows wrap on two lines; titles keep their
  ellipsis.

### Checklist for a new axis, value or format

- [ ] Colours only from role tokens; a new colour is a new role token with a
      light and a dark value, in this table.
- [ ] Text sizes from the typography table; a new element gets a row here.
- [ ] One of the existing tile sizes, or a new `--tile-*` token shared by
      every tile of the new format, keeping the two-compacts-per-banner rule.
- [ ] Surfaces from the glass recipes, with their opaque fallback.
- [ ] Image rules above; badges in the corner slot (on `compact`: the badge
      row), the time badge first on every live tile.
- [ ] Works in the Rewind theme (through tokens, no kind-specific CSS).
- [ ] The doc "Lire une tuile" (`web/src/docs/`, doc `guide`) still
      matches the tile.
- [ ] Checked at 390 px, light and dark, French, English and Spanish.
- [ ] A picture in `docs/tiles/render.mjs`, and §1–§5 and §7 of this file.
