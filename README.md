# ECG: from zero to hero

**From heart to ECG**: a 3D heart that activates and contracts while the ECG writes itself. For nursing and medical students, and for anyone who wants to *see* where the waves come from.

![The heart in cutaway during the QRS, with the conduction system labelled, the cardiac vector, the lead II tracing and the explanation of each phase](docs/screenshot.jpg)

> **For learning only.** This is not a medical device and must not be used to interpret patients' ECGs.

## Use it

**[Open the app](https://mq1995.github.io/ecg-study-tool/)** in a recent browser with WebGL 2 (about 8 MB).

To use it offline, download [`index.html`](index.html) and open it: it is a single file. The app itself sends no data anywhere.

## What it does

- Follows the electrical impulse through the heart, with the cardiac vector and its projection on the selected lead
- 12 leads and 21 rhythms: sinus rhythms, AV blocks, atrial and ventricular arrhythmias, ischemia, bundle branch blocks, asystole
- Choose where a premature ventricular beat starts (right or left outflow tract, left ventricular apex) and compare the tracings
- Swap the limb electrodes on any rhythm and see how the leads change
- An explanation for every phase of the beat and every rhythm, including what the model simplifies
- Three lead views: Einthoven's triangle, the axis wheel with the QRS axis, and a cross-section of the chest with V1 to V6 around the heart
- Whole, cutaway, transparent and valve views; rotate, move and zoom with mouse, trackpad, touch or keyboard
- Anatomical labels you can switch on by type: chambers, valves, great vessels, coronaries, conduction system
- A conduction system that follows the inner surface of the CT-based ventricles
- A tracing on square ECG paper: 1 small box = 40 ms × 0.1 mV
- One screen with everything in view: the heart, the ECG paper and the explanation, on computer, tablet and phone; light and dark theme
- Step through the beat one moment at a time, with the matching stretch highlighted on the tracing
- Share a link to the exact view: same rhythm, instant, lead and angle
- A course of 21 short interactive lessons, from the cell to reading a 12-lead ECG, with quizzes and cases, in all 15 languages. The pacemaker lesson has an adjustable sensitivity “fence” to see undersensing and oversensing
- The first visit asks where to start: guided lessons or free simulation
- Opens in the browser's language, with English as the fallback. 15 languages: English, Italian, Spanish, French, Brazilian Portuguese, German, Polish, Turkish, Greek, Russian, Arabic, Hindi, Simplified Chinese, Japanese, Korean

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

The texts are in `src/lang/`, one per line; the rules are in [`src/lang/README.md`](src/lang/README.md) (in Italian). English and all languages except Italian were translated with AI and have **not yet been reviewed by native-speaking clinicians**: corrections are very welcome. The content of the lessons has not been reviewed by a clinician yet either.

## Found a mistake?

Use “Report a mistake or a bug” in the app and describe what is wrong: an issue is opened here for you, with your place in the app, and you do not need a GitHub account. You can also [open one here](https://github.com/MQ1995/ecg-study-tool/issues/new), in any language. Please never include patient data.

## Credits

Heart shape from CT by Rodero et al. and body from BodyParts3D, both CC BY 4.0. Details in [NOTICE.md](NOTICE.md).

## License

Copyright (C) 2026 MQ1995. The code and the original texts are free software under the [GNU General Public License](LICENSE), version 3 or later: you can use, study, share and change them, but if you distribute a modified version you must share its source under the same license. There is no warranty.

Third-party data, fonts and three.js keep their own licenses, listed in [NOTICE.md](NOTICE.md).
