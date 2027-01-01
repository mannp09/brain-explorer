// Words and settings for the scan view.

const said = (text, ...from) => ({ text, from });

export const MODES = {
  mri: { name: 'MRI', line: said('An average of 152 people, made with magnets. This is a T1 picture: white matter is bright, gray matter is gray, fluid is dark. On T2, fluid is bright. FLAIR is like T2 with the fluid turned dark. Diffusion shows a fresh stroke bright.', 'data', 'mri', 'mriPhysics', 'mriTypes', 'flair', 'ischemic') },
  ct: { name: 'CT', line: said('One real person, made with x-rays. Bone is white, air is black, and the brain sits in a thin band between.', 'data', 'ct', 'hounsfield') },
};

// Level is the middle of the gray scale and width is its reach, in Hounsfield units.
export const WINDOWS = {
  brain: { name: 'Brain', level: 40, width: 80, line: said('The everyday setting. Gray matter shows a touch brighter than white, the reverse of this MRI.', 'windows', 'hounsfield', 'data') },
  subdural: { name: 'Subdural', level: 80, width: 200, line: said('A wider setting that separates a thin layer of blood from the skull. Fresh blood is bright and hugs the brain in a crescent. After days to weeks it can match the brain, and later it turns dark. An epidural bleed is lens shaped and stops at sutures. None is marked on this scan.', 'windows', 'blood', 'headInjury') },
  stroke: { name: 'Stroke', level: 30, width: 40, line: said('A narrow setting that stretches small differences. In one study of 21 patients, even narrower, adjustable settings raised early detection from 57% to 71%. An early CT can look normal, so a normal scan does not rule out a stroke. No stroke is marked on this scan.', 'strokeWindow', 'narrowWindow', 'ischemic') },
  bone: { name: 'Bone', level: 600, width: 2800, line: said('Shows the skull in detail and flattens the brain to one gray.', 'windows') },
};

export const PLANES = {
  axial: { name: 'Axial', line: said('Axial slices split top from bottom. The other name is transverse.', 'planes') },
  coronal: { name: 'Coronal', line: said('Coronal slices split front from back, like a crown or headband. The other name is frontal.', 'planes') },
  sagittal: { name: 'Sagittal', line: said('Sagittal slices split left from right.', 'planes') },
};

export const COMPARE = [
  { title: 'CT Measures Density', text: said('X-rays circle the head. What stops them shows bright. Water is set at 0, air at \u22121000, and bone runs to 1000 and beyond.', 'ct', 'hounsfield') },
  { title: 'MRI Listens To Water', text: said('A strong magnet lines up protons in the body\u2019s water. Radio pulses knock them over, and how they settle draws the picture.', 'mri') },
  { title: 'When CT Wins', text: said('It takes seconds to minutes, and it finds bleeding and broken bone well. The cost is a small dose of radiation.', 'headct', 'ct') },
  { title: 'When MRI Wins', text: said('It shows soft tissue far more clearly and uses no x-rays. It costs more, and some implants cannot go near the magnet.', 'mri') },
];

export const FLECK = said('The white fleck near the front of the CT, on the midline, is as dense as bone. The data set does not say what it is.', 'data', 'hounsfield');
export const BORROWED = said('This CT is a different head from the MRI, so near the skull base some colors sit on the wrong spot. Anything as dense as bone is left without color. Do not trust single ridges.', 'data');
export const CONVENTION = said('On axial and coronal slices the patient\u2019s right is on your left, as if you faced them. Axial slices are seen from the feet. In the 3D Top view, left is on your left.', 'convention', 'viewing');

export const SIMPLE = [
  { title: 'Functions Are Networks', text: said('No area works alone. Each act here lights its best known stops, one by one, though they run together and talk both ways.', 'conduction', 'ventral') },
  { title: 'Left Is Not A Rule', text: said('Language leans left in most people. It sits on the right in about 4% of strong right handers and 27% of strong left handers.', 'handedness') },
  { title: 'The Brain Here Is An Average', text: said('It blends 152 scans and is made symmetric, so left and right mirror each other. Yours has its own folds and its own small differences.', 'map', 'basics') },
  { title: 'Borders Are Approximate', text: said('The map marks ridges, not functions. Areas such as Broca, Wernicke or the word spot fill only part of the ridge that lights up.', 'labels', 'map') },
  { title: 'Arteries Overlap', text: said('Each region gets one color for its main supply. Real territories cross these borders and vary. Gray parts have no single main artery among these four, or no source here names one.', 'acaStroke', 'pcaStroke', 'amygdala') },
  { title: 'The CT Is Borrowed', text: said('Region colors on the CT come from the MRI map, fitted with stretches and turns only. This is a different head from the MRI, so do not trust single ridges, least of all near the skull base. Anything as dense as bone is left without color. We measured the fit: the outer edge of the brain is typically 1 mm off and mostly within 5. The ventricles are typically 1 to 2 mm off, and more at their tips.', 'data') },
];
