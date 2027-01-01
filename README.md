# Brain Explorer

A brain you can take apart, scan and light up. **[Open it](https://mannp09.github.io/brain-explorer/)**

![A brain in color, cut from the front, with the MRI on the cut face and its parts named](preview.png)

## What You Can Do

- **Explore.** 48 parts in 3D. Peel the cortex, pull the parts apart, cut through and see the MRI on the cut face, or turn the outside to glass. Tap a part for where it is, what it does, what happens when it is damaged and what feeds it.
- **Functions.** Twelve everyday acts, from moving your right hand to remembering where you parked. Areas light up in order, and each stop is on the correct side.
- **Blood.** Four main supply lines, what a blocked one tends to do, and the FAST test.
- **Scans.** MRI and CT in three linked planes with a crosshair, region colors, and real CT windows: brain, subdural, stroke and bone.
- **Views.** Thirteen standard scan views in reading order. The plane stands in the 3D brain, which opens there, next to the matching CT or MRI slice. Point at either picture and the same spot is marked in both. Beside them, one panel reads the slice the way it is read in practice: what to check and in what order, what to measure and where normal ends, how it is written in a report, and when it is ordered. Press a step and the structure lights up in both pictures. The two ASPECTS levels come with the ten regions to mark and the score that is left.
- **Quiz.** Find the part, name the slice.

## How It Works

The surfaces come from the scans, not from a modeler. `tools/build_meshes.py` follows the edge of the cortex in the MNI ICBM 152 average MRI and splits it by the CerebrA region map. `tools/build_scans.py` packs the slices. The page unpacks both in the browser, with no server and no build step.

| Folder | Holds |
|---|---|
| `src/core` | mesh and volume math, windows, standard views, ASPECTS regions, quiz, links |
| `src/content` | every sentence, each with source ids |
| `src/view` | the page and the 3D scene (three.js) |
| `data` | surfaces, MRI, CT and labels, 2.7 MB in all |
| `tools` | the Python that builds `data` |
| `test` | left and right, orientation, standard views against the map, sources, privacy |

```
npm start
npm test
```

## The Standard Views

The pictures are worked out from the scans on this page. No image was copied. Cuts are in millimeters of the MNI head map. The main sources of each view are below, and the page has the number of every source after each sentence.

| View | Cut | Main Sources |
|---|---|---|
| 1. Foramen Magnum | Axial, z −60 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [Merck Manual, herniation](https://www.merckmanuals.com/professional/neurologic-disorders/coma-and-impaired-consciousness/brain-herniation), [ACR-ASNR-SPR head CT parameter](https://gravitas.acr.org/PPTS/DownloadPreviewDocument?DocId=76) |
| 2. Posterior Fossa | Axial, z −34 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [AHA/ASA 2022 bleed guideline](https://pubmed.ncbi.nlm.nih.gov/35579034/), [Goldmakher 2009](https://pubmed.ncbi.nlm.nih.gov/19038918/), [AHA/ASA 2026 stroke guideline](https://pubmed.ncbi.nlm.nih.gov/41582814/) |
| 3. Suprasellar Cistern | Axial, z −18 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [Khan 2023](https://pubmed.ncbi.nlm.nih.gov/36619182/), [Perry 2011](https://pubmed.ncbi.nlm.nih.gov/21768192/), [Merck Manual, subarachnoid bleed](https://www.merckmanuals.com/professional/neurologic-disorders/stroke/subarachnoid-hemorrhage-sah) |
| 4. Midbrain | Axial, z −10 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [Maas 2005](https://pubmed.ncbi.nlm.nih.gov/16331165/), [Merck Manual, brain injury](https://www.merckmanuals.com/professional/injuries-poisoning/traumatic-brain-injury-tbi/traumatic-brain-injury-tbi) |
| 5. Basal Ganglia | Axial, z 4 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [AHA/ASA 2026 stroke guideline](https://pubmed.ncbi.nlm.nih.gov/41582814/), [Truwit 1990](https://pubmed.ncbi.nlm.nih.gov/2389039/), [Hemphill 2001](https://pubmed.ncbi.nlm.nih.gov/11283388/) |
| 6. Lateral Ventricles | Axial, z 22 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [Merck Manual, NPH](https://www.merckmanuals.com/professional/neurologic-disorders/delirium-and-dementia/normal-pressure-hydrocephalus), [Toma 2011](https://pubmed.ncbi.nlm.nih.gov/21221031/) |
| 7. Centrum Semiovale | Axial, z 38 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [Bullock 2006, subdural](https://pubmed.ncbi.nlm.nih.gov/16710968/), [Mangla 2011](https://pubmed.ncbi.nlm.nih.gov/21918038/) |
| 8. Vertex | Axial, z 64 mm | [UNC Neuroradiology Basics](https://rads.web.unc.edu/wp-content/uploads/sites/12234/2018/04/Neuroradiology-Basics.pdf), [Yousry 1997](https://pubmed.ncbi.nlm.nih.gov/9055804/), [Kumar 2010](https://pubmed.ncbi.nlm.nih.gov/20231664/), [Bullock 2006, epidural](https://pubmed.ncbi.nlm.nih.gov/16710967/) |
| 9. ASPECTS Ganglionic Level | Axial, z 4 mm | [Barber 2000](https://pubmed.ncbi.nlm.nih.gov/10905241/), [Pexman 2001](https://pubmed.ncbi.nlm.nih.gov/11559501/), [AHA/ASA 2026 stroke guideline](https://pubmed.ncbi.nlm.nih.gov/41582814/) |
| 10. ASPECTS Supraganglionic Level | Axial, z 26 mm | [Barber 2000](https://pubmed.ncbi.nlm.nih.gov/10905241/), [Pexman 2001](https://pubmed.ncbi.nlm.nih.gov/11559501/), [AHA/ASA 2026 stroke guideline](https://pubmed.ncbi.nlm.nih.gov/41582814/) |
| 11. Midline Sagittal | Sagittal, x 1 mm | [Merck Manual, skull and neck junction](https://www.merckmanuals.com/professional/neurologic-disorders/craniocervical-junction-abnormalities/craniocervical-junction-abnormalities), [Aboulezz 1985](https://pubmed.ncbi.nlm.nih.gov/4056132/), [Oba 2005](https://pubmed.ncbi.nlm.nih.gov/15985570/), [Merck Manual, pituitary](https://www.merckmanuals.com/professional/endocrine-and-metabolic-disorders/pituitary-disorders/pituitary-lesions) |
| 12. Coronal, Mammillary Bodies | Coronal, y −10 mm | [Zuccoli 2009](https://pubmed.ncbi.nlm.nih.gov/18945789/), [Merck Manual, thiamin](https://www.merckmanuals.com/professional/nutritional-disorders/vitamin-deficiency-dependency-and-toxicity/thiamin-deficiency) |
| 13. Coronal, Hippocampal Body | Coronal, y −22 mm | [ILAE 2019](https://pubmed.ncbi.nlm.nih.gov/31135062/), [Jackson 1990](https://pubmed.ncbi.nlm.nih.gov/2183282/), [Ferreira 2015](https://pubmed.ncbi.nlm.nih.gov/25752192/), [Ishii 2008](https://pubmed.ncbi.nlm.nih.gov/18500524/) |

The tests check that every cut goes through every structure it lists, that the patient's right is on the left of the picture, that the eight CT levels climb in order, and that the ten ASPECTS regions sit on the right two levels.

## How Accurate It Is

- Every medical sentence names its sources, and the tests fail if one does not. The sources are listed at the bottom of the page.
- The brain is an average of 152 people and is made symmetric. A real one is not.
- Functions are networks. The page shows the best known stops, one by one.
- The map marks ridges, not functions, so Broca area and the others fill only part of what lights up.
- Most regions get one main artery. Real territories overlap.
- The CT is one real person, shared for free use, with the face removed. Region colors on it are borrowed from the MRI map. Measured on the shipped files, the outer edge of the brain is typically 1 mm off (95% within 5 mm) and the lateral ventricles 1 to 2 mm, more at their tips. It is a different head from the MRI, so near the skull base some colors sit on the wrong spot. Anything denser than 150 HU is left without color. Do not trust single ridges.
- Left and right on the CT were checked against the original file. Its header is in patient coordinates (left, posterior, superior), its axes form a right handed frame, and no step mirrors it. Fitted back onto the original, the shipped slices match far better as filed (r = 0.93) than mirrored (r = 0.81).
- The map has no name for the cisterns, the internal capsule, the corpus callosum, the pituitary or the cerebellar tonsils. In the standard views these are single points checked on the scan each view opens with, or worked out from the parts around them.
- The map files the front of the midbrain with the lower thalamus region, and its optic chiasm runs back into the mammillary bodies.
- The ASPECTS regions are an estimate from the map. Real readers judge them by eye.
- Cuts are flat. A real scan may be tilted a little.

For learning, not medical advice.

## License

Code: MIT, © 2026 Mann Patel. Scans and map: see [DATA-LICENSES.md](DATA-LICENSES.md).
