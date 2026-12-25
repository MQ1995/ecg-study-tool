# Data sources and attribution

The project itself is licensed under the [GNU GPL, version 3 or later](LICENSE). That license does not replace the ones below, which still apply to the material they cover.

The app embeds adapted data from two open sources. Both must stay credited in any copy or derivative.

- **Heart shape**: average heart of 19 healthy adults from CT. Rodero C, et al., *Linking statistical shape models and simulated function in the healthy adult human heart*, PLoS Computational Biology, 2021. Data: [Zenodo 4593739](https://zenodo.org/record/4593739), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: resampled, smoothed, combined with hand-modeled structures (leaflets, chordae, papillary muscles, trabeculae, fat, coronary arteries, distant parts of the vessels).
- **Skin and bones**: BodyParts3D, © The Database Center for Life Science, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: enlarged by 5%, simplified, arms opened by about 10°, some costal cartilages modeled.
- **3D engine**: [three.js](https://threejs.org), MIT License (notice kept inside `index.html`).
- **Fonts**: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) ExtraBold for headings, © The Bricolage Grotesque Project Authors, and [Onest](https://github.com/googlefonts/onest) for text, © The Onest Project Authors. Both [SIL Open Font License 1.1](https://openfontlicense.org), embedded as subsets.

## Model details not covered in the Guide

- The CT source sets the thickness of the atria, right ventricle and great vessels; it was not measured.
- The atria used for the ECG come from the CT; Bachmann's bundle, which CT cannot distinguish, is traced by hand. The ventricles used for the ECG have smooth walls, mapped point by point onto the CT shape.
- The position and tilt of the valve rings follow the CT; the sheet between aortic and mitral valve, the trigones and the membranous septum are modeled. The two valve planes open at about 130°.
- The heart is placed where the body atlas has its own, matching valves and chambers. Face and groin are simplified; the cartilages of the eighth to tenth ribs are modeled.
- The ECG uses the visible skin and chest electrodes. Limb signals are taken at the root of each limb, since limbs conduct almost like wires.
