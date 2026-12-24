# ECG study tool

**From heart to ECG**: a 3D heart that activates and contracts while the ECG writes itself. For nursing and medical students, and for anyone who wants to *see* where the waves come from.

![The 3D heart during the QRS, with the 12 leads, the explanation and the tracing](docs/screenshot.jpg)

> **For learning only.** This is not a medical device and must not be used to interpret patients' ECGs.

## Use it

**[Open the app](https://mq1995.github.io/ecg-study-tool/)** in a recent browser with WebGL 2 (about 6 MB).

To use it offline, download [`index.html`](index.html) and open it: it is a single file. The app itself sends no data anywhere.

## What it does

- Follows the electrical impulse through the heart, with the cardiac vector and its projection on the selected lead
- 12 leads and 20 rhythms: sinus rhythms, AV blocks, atrial and ventricular arrhythmias, ischemia, bundle branch blocks, asystole
- An explanation for every phase of the beat and every rhythm, including what the model simplifies
- Whole, cutaway, transparent and valve views; rotate, move and zoom with mouse, trackpad, touch or keyboard
- Anatomical labels you can switch on by type: chambers, valves, great vessels, coronaries, conduction system
- A conduction system that follows the inner surface of the CT-based ventricles
- A tracing on square ECG paper: 1 small box = 40 ms × 0.1 mV
- Panels you open, close and resize from tabs at the edges, on computer, tablet and phone
- Share a link to the exact view: same rhythm, instant, lead and angle
- 14 languages: English, Italian, Spanish, French, Brazilian Portuguese, German, Polish, Turkish, Russian, Arabic, Hindi, Simplified Chinese, Japanese, Korean

## How it works

The waves are computed, not drawn. The heart is divided into about 17,000 cells; activation spreads from cell to cell, and the voltage at each electrode is the sum of their contributions through a torso with lungs and blood. The torso weights are precomputed (`src/calcolo.dati.js`); activation and leads are calculated live in the page.

Conduction speeds, entry points and ischemic areas are chosen, within physiological limits, to give typical tracings. Trust shapes, directions and comparisons between leads; amplitudes are indicative. The Guide inside the app lists the known limits.

## Build

```sh
npm install
npm run build
```

This rebuilds `index.html` from `src/`. Code comments are in Italian.

## Translations

The texts are in `src/lang/`, one per line; the rules are in [`src/lang/README.md`](src/lang/README.md) (in Italian). English and all languages except Italian were translated with AI and have **not yet been reviewed by native-speaking clinicians**: corrections are very welcome.

## Credits

Heart shape from CT by Rodero et al. and body from BodyParts3D, both CC BY 4.0. Details in [NOTICE.md](NOTICE.md).
