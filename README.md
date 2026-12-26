# Brain Explorer

A brain you can take apart, scan and light up. **[Open it](https://mannp09.github.io/brain-explorer/)**

![A brain in color, cut from the front, with the MRI on the cut face and its parts named](preview.png)

## What You Can Do

- **Explore.** 48 parts in 3D. Peel the cortex, pull the parts apart, cut through and see the MRI on the cut face, or turn the outside to glass. Tap a part for where it is, what it does, what happens when it is damaged and what feeds it.
- **Functions.** Twelve everyday acts, from moving your right hand to remembering where you parked. Areas light up in order, and each stop is on the correct side.
- **Blood.** Four main supply lines, what a blocked one tends to do, and the FAST test.
- **Scans.** MRI and CT in three linked planes with a crosshair, region colors, and real CT windows: brain, subdural, stroke and bone.
- **Quiz.** Find the part, name the slice.

## How It Works

The surfaces come from the scans, not from a modeler. `tools/build_meshes.py` follows the edge of the cortex in the MNI ICBM 152 average MRI and splits it by the CerebrA region map. `tools/build_scans.py` packs the slices. The page unpacks both in the browser, with no server and no build step.

| Folder | Holds |
|---|---|
| `src/core` | mesh and volume math, windows, quiz, links |
| `src/content` | every sentence, each with source ids |
| `src/view` | the page and the 3D scene (three.js) |
| `data` | surfaces, MRI, CT and labels, 2.7 MB in all |
| `tools` | the Python that builds `data` |
| `test` | left and right, orientation, sources, privacy |

```
npm start
npm test
```

## How Accurate It Is

- Every medical sentence names its sources, and the tests fail if one does not. The sources are listed at the bottom of the page.
- The brain is an average of 152 people and is made symmetric. A real one is not.
- Functions are networks. The page shows the best known stops, one by one.
- The map marks ridges, not functions, so Broca area and the others fill only part of what lights up.
- Most regions get one main artery. Real territories overlap.
- The CT is one real person, shared for free use, with the face removed. Region colors on it are borrowed from the MRI map. Measured on the shipped files, the outer edge of the brain is typically 1 mm off (95% within 5 mm) and the lateral ventricles 1 to 2 mm, more at their tips. It is a different head from the MRI, so near the skull base some colors sit on the wrong spot. Anything denser than 150 HU is left without color. Do not trust single ridges.
- Left and right on the CT were checked against the original file. Its header is in patient coordinates (left, posterior, superior), its axes form a right handed frame, and no step mirrors it. Fitted back onto the original, the shipped slices match far better as filed (r = 0.93) than mirrored (r = 0.81).

For learning, not medical advice.

## License

Code: MIT, © 2026 Mann Patel. Scans and map: see [DATA-LICENSES.md](DATA-LICENSES.md).
