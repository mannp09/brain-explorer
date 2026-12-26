# Data Licenses

The code is MIT (see `LICENSE`). The files in `data/` are built from the sources below by the scripts in `tools/`. None of it is for diagnosis.

## Region map: `data/labels.bin.gz`, `data/brain.bin.gz`

CerebrA, by Ana Manera, Mahsa Dadar, Vladimir Fonov and D. Louis Collins, McGill University.

- Data: https://doi.org/10.12751/g-node.be5e62, **CC0 1.0 Public Domain Dedication**
- Paper: Manera et al., *Sci Data* 2020, https://pubmed.ncbi.nlm.nih.gov/32669554/
- Changed here: the two halves are mirror images, so only the right half ships as surfaces. White matter and the unlabeled inside of the brain get codes of their own (120, 121, 122). Surfaces are smoothed and thinned.

## MRI: `data/t1.webp`, and the shape of the surfaces

ICBM 152 Nonlinear Symmetric 2009c average, T1.

- Data: https://nist.mni.mcgill.ca/icbm-152-nonlinear-atlases-2009/
- Changed here: trimmed to the brain and skull, turned into 8-bit pictures.
- Notice:

> Copyright (C) 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological Institute, McGill University. Permission to use, copy, modify, and distribute this software and its documentation for any purpose and without fee is hereby granted, provided that the above copyright notice appear in all copies. The authors and McGill University make no representations about the suitability of this software for any purpose. It is provided "as is" without express or implied warranty. The authors are not responsible for any data loss, equipment damage, property loss, or injury to subjects or patients resulting from the use or misuse of this software package.

## CT: `data/ct.webp`

"CT-MR Brain" from the 3D Slicer sample data. Slicer states that this set was "donated to 3D Slicer project by the persons visible in the images, to be used without any restrictions" ([SampleData.py](https://github.com/Slicer/Slicer/blob/main/Modules/Scripted/SampleData/SampleData.py)).

- Changed here: lined up with the MRI map, trimmed, stored as 8-bit pictures with a table that turns each value back into Hounsfield units.
- **Privacy:** everything farther than 12 mm from the brain is cut away before the file is written. The face, nose, eyes and ears are not in it, and the file carries no name, date or scanner details.

## Used to build, not included

- Clinical Toolbox CT template by Chris Rorden, BSD 2-Clause, https://github.com/neurolabusc/Clinical. It only guided the fit of the CT to the map.

## Also included

- three.js, MIT, `vendor/three/LICENSE`
- Manrope, SIL Open Font License, `fonts/OFL.txt`
