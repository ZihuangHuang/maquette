<img src="icons/icon-192.png" width="96" alt="">

# Maquette

Turn a flat drawing into a furnished 3D house you can walk through: https://zihuanghuang.github.io/maquette/

Open a floor plan as a PDF, a screenshot, a photo or an SVG, photograph a sketch, or draw one with a finger. Maquette reads the walls, windows, doors, stairs and rooms, builds the house at its real size, furnishes it and plants a garden. Artwork that is not a plan becomes a house shaped like it, and a hole in the artwork becomes a courtyard.

- **Look around:** turn the house, lift its floors apart, walk through the rooms or take a guided tour.
- **Change it:** twelve contemporary styles, four settings (meadow, lake, hills, city street), any hour of the day, and other finishes, furniture or pictures for whatever you press. Two versions can be compared side by side.
- **Keep it:** save a picture, a coloured plan of every floor, a film of the tour, or the whole house as one web page.
- **Send it:** a house travels as one `.maquette` file, all houses together as a backup, and somebody's choices as a short message.
- **Model studio:** the same artwork as a layered model, with stacked sheets, pins or soft shapes.

Every button shows its name, and **What the buttons do**, at the top of the menu, explains each one.

The app speaks English and Mandarin (中文). It starts in the language of the device, and one button switches it. The Mandarin text is in `words.js`.

What a plan does not show is assumed: window heights, the facade, the roof, the planting and any furniture that is not drawn.

`python3 one-file.py` packs the whole app into one HTML file that opens without a website, for places where this address is slow or blocked.

Everything runs in the browser. Drawings, photos and the camera picture stay on the device.

## How it is put together

| Step | Files |
|---|---|
| Read exact lines from a PDF or SVG | `plans.js`, `cad.js` |
| See a plan in a picture or photo: walls, openings, lettering | `eye.js` with the trained weights in `eyes.js` and `glyphs.js`, `sight.js` |
| Read a sketch, and clean sheets without a trained eye | `reader.js`, `paper.js`, `trace.js`, `scan.js` |
| Turn artwork into a house | `art.js` |
| Name and furnish rooms, fill in what is missing | `fit.js`, `mend.js` |
| Correct what was misread | `edit.js` |
| Build the house, its rooms and garden | `house.js`, `rooms.js`, `joiner.js`, `sets.js`, `garden.js`, `dress.js`, `form.js` |
| Compose the facade: terrace roof, entrance, window panels | `front.js` |
| Materials, styles and light | `styles.js`, `skin.js`, `rays.js` |
| Change finishes and furniture, compare two versions | `mine.js`, `swap.js`, `versus.js` |
| Wall art and bathrooms | `hang.js`, `paint.js` |
| Settings around the house | `scene.js`, `places.js` |
| Houses as files, backups and links | `keep.js` |
| Somebody's choices as a message | `choice.js` |
| Coloured floor plans | `leaf.js` |
| Grass | `turf.js` |
| Real sunlight: where the sun stands, the cities, hours of sun in each room, the sheet and the sun's path | `sun.js`, `cities.js`, `sunhours.js`, `sunlight.js` |
| Show it and walk through it | `place.js`, `walk.js`, `roam.js`, `home.js` |

`node tests/sun.js`, `node tests/cities.js` and `node tests/sunhours.js` check the sums behind the real sunlight, without a browser.

## A link to one house

A file made with **Send this house** can stand on this site: put it into `houses/` as `NAME.maquette`, and `?house=NAME` at the end of the address opens it.
Whatever is put there is public.

## Putting a new version online

`page.html` is the app with its files side by side: open that one while working on it. `python3 tools/pack.py 17` then makes what is
sent to people: `index.html` with the start code in it, the packed files in `packs/`, `version.json`, and the number in `sw.js`.
The start code (`tools/start.js`) fetches those pieces, keeps each one on the device, goes on where a weak connection broke off,
and starts from what is kept from the second opening on.

`tools/split-three.js` cuts three.js down to what the app uses. Run it again when the app starts to use another part of three.js.

`python3 tools/zip.py . ../maquette-app.zip` packs the app for another web host. `python3 tools/claude.py . OUT` makes the page and the
list of files for the copy that runs inside Claude.
A picture that changes gets a new file name, because phones keep icons and pictures under their name.

## Rights

© 2026 Zihuang Huang. All rights reserved. The code can be read here because the app is served from this repository; that is not a licence to copy, change, publish or sell it, its design or its logo.

Work by others inside Maquette keeps its own licence: three.js and fflate (MIT), PDF.js (Apache 2.0), Adobe's CMap resources (BSD) and the typeface Geologica (OFL 1.1). The texts are in `vendor/` and in the app under **About Maquette**.
