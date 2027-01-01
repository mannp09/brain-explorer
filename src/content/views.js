// The standard views: where each cut goes, what to find in it, and how to read, measure and report it.
//
// `at` is the height, front to back or side to side place of the cut, in millimeters of the head map.
// `find` lists the structures in the order the page numbers them. Most are parts of the map (`parts`). What the map has
// no part for is a single point (`on`), checked by eye on the scan the view opens with, or worked out from its neighbors (`region`, `between`).
// `mark` says where to point when the part is larger than the name.
// `read` is the order to check things in, `measure` holds published limits, and `write` is model wording for a report, not from a patient.
// `rows` keeps only what lies between two places front to back, where the map files the midbrain and the hypothalamus together.

const said = (text, ...from) => ({ text, from });
const part = (name, parts, note, more) => ({ name, parts: [].concat(parts), note, ...more });
const spot = (name, on, note, more) => ({ name, on, note, ...more });
const area = (name, region, note, more) => ({ name, region, note, ...more });

/** One thing to check. `find` is its place in the list of structures, or null when it is not one of them. */
const step = (find, text, ...from) => ({ ...said(text, ...from), find });
const row = (name, normal, alarm, ...from) => ({ name, normal, alarm, from });

const CT_TAKEN = said('An x-ray tube turns around your head while you lie still. Slices are no thicker than 5 mm, with a brain and a bone version.', 'ct', 'headCtRule');
const ASPECTS_TAKEN = said('A plain CT, with no dye, in a narrow window that stretches small differences. Use both levels, never one slice, and compare the two sides.', 'aspectsUse', 'narrowWindow');

export const GROUPS = [
  { id: 'head', name: 'Head CT, Base To Top', short: 'Head CT' },
  { id: 'stroke', name: 'Stroke Score, ASPECTS', short: 'ASPECTS' },
  { id: 'mri', name: 'MRI, Midline And Coronal', short: 'MRI' },
];

export const SHOTS = [
  {
    id: 'foramen', group: 'head', name: 'Foramen Magnum', short: 'Foramen', plane: 'axial', at: -60, scan: 'ct', window: 'brain',
    find: [
      part('Medulla', 'brainstem', said('The lowest part of the brainstem. Breathing and heart rate are run from here.', 'medulla', 'brainstem')),
      spot('Cerebellar Tonsil', [9, -50, -60], said('The lowest inner part of the cerebellum, one on each side, behind the medulla.', 'convention', 'data')),
      spot('Fluid Around The Medulla', [0, -29, -60], said('Dark on CT. It means there is still room around the brainstem.', 'convention', 'data'), { single: true }),
    ],
    shows: said('The bottom of the skull, where the brainstem leaves through a large hole. The cerebellar tonsils sit just behind it.', 'convention', 'medulla'),
    hook: said('Look for a gray plug in a dark ring. No ring, no room.', 'convention', 'data'),
    level: said('The round medulla sits inside the rim of the foramen magnum. The fourth ventricle is not in view.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('Part of every head CT. Slow down for raised pressure, a mass low in the skull or a patient who is getting harder to wake.', 'headCtRule', 'herniation'),
    read: [
      step(2, 'Fluid: is there a dark ring all the way around the medulla?', 'convention'),
      step(1, 'Tonsils: do they crowd the ring on one side or both?', 'convention', 'herniation'),
      step(0, 'Medulla: is it round and in the middle, or pushed?', 'convention', 'herniation'),
      step(null, 'Bone: on the bone window, is there a break in the skull base?', 'headCtRule', 'windows'),
    ],
    measure: [
      row('Fluid Ring, By Eye', 'Dark all the way around', 'Gone, with the tonsils in the hole', 'ctCare', 'herniation'),
      row('Tonsil Tip, On Sagittal MRI', 'Above the hole, or up to 3 mm below', 'More than 5 mm below', 'tonsils'),
    ],
    write: {
      normal: said('The foramen magnum is patent. Cerebrospinal fluid is preserved around the medulla. No tonsillar herniation.', 'headReport', 'ctCare'),
      finding: said('Both cerebellar tonsils extend into the foramen magnum, with complete effacement of the fluid around the medulla, consistent with tonsillar herniation.', 'headReport', 'ctCare', 'herniation'),
    },
    flags: [said('No fluid left and tonsils packed into the hole. This presses on the brainstem, and breathing and heart can stop suddenly.', 'herniation')],
    next: said('If you suspect raised pressure, do not do a lumbar puncture. Secure the airway, lower the pressure and find the mass.', 'sah', 'herniation'),
  },
  {
    id: 'fossa', group: 'head', name: 'Posterior Fossa', short: 'Fossa', also: 'Brachium Pontis Level', plane: 'axial', at: -34, scan: 'ct', window: 'brain',
    find: [
      part('Pons', 'brainstem', said('The wide middle of the brainstem, in front of the fourth ventricle.', 'brainstem', 'convention')),
      part('Fourth Ventricle', 'fourthVentricle', said('A small dark pocket between the pons and the cerebellum. It should sit on the midline.', 'ventricles', 'convention')),
      spot('Middle Cerebellar Peduncle', [21, -42, -34], said('The thick bridge from the pons to the cerebellum. Its old name, brachium pontis, names this level.', 'convention', 'cerebellum')),
      part('Vermis', 'vermis', said('The strip that joins the two halves of the cerebellum.', 'cerebellum')),
      part('Cerebellum', 'cerebellum', said('Balance and smooth movement. Each half works for its own side of the body.', 'cerebellum', 'balance')),
      spot('Prepontine Cistern', [0, -11, -34], said('Fluid in front of the pons. The basilar artery runs in it.', 'cisterns', 'convention'), { single: true }),
      part('Temporal Lobe', ['middleTemporal', 'inferiorTemporal', 'superiorTemporal'], said('The lower tips of the temporal lobes sit in front, one on each side.', 'convention', 'temporal')),
    ],
    shows: said('The back room of the skull: pons, fourth ventricle and cerebellum. The temporal lobes are in front.', 'convention', 'cerebellum'),
    hook: said('From front to back: dark, gray, dark, gray. Cistern, pons, fourth ventricle, cerebellum.', 'convention', 'data'),
    level: said('A wide pons, the middle peduncles and the dark fourth ventricle share one slice.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('Sudden unsteadiness, cranial nerve signs, vomiting with headache, or a drop in alertness.', 'headCtRule', 'herniation'),
    read: [
      step(1, 'Fourth ventricle: is it open, on the midline and free of blood?', 'convention', 'ventricles'),
      step(5, 'Cistern: is it dark in front of the pons, with no bright basilar artery?', 'cisterns', 'basilar'),
      step(0, 'Pons: is there a bright bleed?', 'ctCare'),
      step(4, 'Cerebellum: is there a bright bleed or a dark wedge, side against side?', 'convention', 'bleedRule'),
      step(6, 'Temporal lobes: are they even, with whole bone around them?', 'convention'),
    ],
    measure: [
      row('Cerebellar Bleed: A Times B Times C In cm, Halved', 'None', '15 mL or more', 'bleedRule', 'abc'),
      row('Fourth Ventricle, By Eye', 'Open, on the midline', 'Squeezed, shifted or full of blood', 'bleedRule', 'convention'),
    ],
    write: {
      normal: said('The fourth ventricle is midline and normal in size. No hemorrhage or mass effect in the posterior fossa.', 'headReport', 'convention'),
      finding: said('Acute hemorrhage in the right cerebellar hemisphere, 3.5 by 3.0 by 3.5 cm, about 18 mL, with compression of the fourth ventricle and enlarged lateral ventricles.', 'headReport', 'abc', 'bleedRule'),
    },
    flags: [
      said('A cerebellar bleed of 15 mL or more, or any size with a worsening patient, a squeezed brainstem or blocked fluid.', 'bleedRule'),
      said('A large cerebellar stroke can swell and block the fourth ventricle. Call a neurosurgeon early.', 'strokeRule'),
      said('A dense basilar artery. In 95 patients with a suspected stroke here, it found a clot with 71% sensitivity and 98% specificity.', 'basilar'),
    ],
    next: said('Those bleeds go to surgery at once. A basilar clot can be removed within 24 hours in selected patients. A clean CT does not rule out a brainstem stroke, so MRI may follow.', 'bleedRule', 'strokeRule', 'headCtRule'),
  },
  {
    id: 'suprasellar', group: 'head', name: 'Suprasellar Cistern', short: 'Suprasellar', plane: 'axial', at: -18, scan: 'ct', window: 'brain',
    find: [
      spot('Suprasellar Cistern', [9, -4, -18], said('The dark pool in the center of the slice, above the pituitary.', 'convention', 'data'), { single: true }),
      part('Midbrain', ['brainstem', 'ventralDiencephalon'], said('The top of the brainstem. Its two front legs are the cerebral peduncles, which carry the movement paths.', 'brainstem', 'corticospinal'), { rows: [-60, -8] }),
      spot('Interpeduncular Cistern', [0, -13, -18], said('The notch of fluid between the two peduncles.', 'convention', 'data'), { single: true }),
      spot('Ambient Cistern', [13, -32, -18], said('A thin band of fluid around the side of the midbrain.', 'convention', 'data')),
      part('Amygdala', 'amygdala', said('In front of the hippocampus, on the inner side of the temporal lobe.', 'amygdala')),
      part('Temporal Horn', 'lateralVentricle', said('The tip of the lateral ventricle in the temporal lobe. It is normally thin, and hard to see on this CT.', 'ventricles', 'cisterns')),
      part('Gyrus Rectus', 'medialOrbitofrontal', said('The straight fold on the underside of the frontal lobe, beside the midline.', 'convention', 'frontal'), { mark: [4, 35, -18] }),
    ],
    shows: said('The pool of fluid at the center of the skull base, with the midbrain behind it and the temporal lobes at its sides.', 'convention'),
    hook: said('The pool should be dark. Bright means blood. Gone means pressure.', 'cisterns'),
    level: said('Gyrus rectus in front, the dark pool in the center and the peduncles of the midbrain behind.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('A sudden severe headache, or a head injury with falling alertness.', 'sah', 'headInjury', 'headCtRule'),
    read: [
      step(0, 'Blood: is the pool gray or white instead of dark?', 'cisterns', 'bloodCan'),
      step(2, 'Behind: is the notch between the peduncles dark too?', 'cisterns', 'bloodCan'),
      step(3, 'Shape: are the cisterns open and the same on both sides?', 'convention', 'headInjury'),
      step(5, 'Temporal horns: are they thin, or wide and round?', 'cisterns', 'ctCare'),
      step(4, 'Inner temporal lobe: does one side push toward the midbrain?', 'herniation'),
    ],
    measure: [
      row('Blood, Modified Fisher Grade', '0: no blood', '1: thin, under 1 mm. 3: thick, 1 mm or more. With blood in the ventricles, thin is 2 and thick is 4', 'fisher', 'fisherGrades'),
      row('Temporal Horn Width', 'A thin slit, or not seen', '2 mm or more on both sides, with tight folds, points to blocked fluid', 'hornWidth', 'cisterns'),
      row('Cisterns, Rotterdam Score', 'Open: 0', 'Squeezed: 1. Gone: 2', 'traumaCt', 'rotterdam'),
    ],
    write: {
      normal: said('The basal cisterns are patent. No subarachnoid hemorrhage. The temporal horns are not enlarged.', 'headReport', 'cisterns'),
      finding: said('Diffuse, thick acute subarachnoid hemorrhage in the suprasellar cistern and both Sylvian fissures, without intraventricular blood (modified Fisher grade 3). The temporal horns measure 4 mm, concerning for early hydrocephalus. CT angiography is recommended.', 'headReport', 'fisherGrades', 'hornWidth', 'ctCare'),
    },
    flags: [
      said('Any blood in the cisterns.', 'cisterns', 'sah'),
      said('One side of the pool gone, with a large fixed pupil on the same side: uncal herniation.', 'herniation'),
      said('Squeezed cisterns after an injury, above all with a shift over 5 mm or a worsening exam.', 'headInjury'),
    ],
    next: said('Blood here starts the search for an aneurysm. In one study, CT within 6 hours found all 121 bleeds among 953 people, read by trained radiologists. After 6 hours a clear CT can miss one, so a lumbar puncture is next unless pressure looks high.', 'sixHours', 'sah', 'ctCare'),
  },
  {
    id: 'midbrain', group: 'head', name: 'Midbrain', short: 'Midbrain', plane: 'axial', at: -10, scan: 'ct', window: 'brain',
    find: [
      part('Midbrain', ['brainstem', 'ventralDiencephalon'], said('Eye movements, alertness and the movement paths all pass through here.', 'brainstem'), { rows: [-60, -12] }),
      spot('Cerebral Aqueduct', [0, -33, -10], said('A narrow pipe from the third to the fourth ventricle. This model shows only a trace of it.', 'ventricles', 'data'), { single: true }),
      spot('Quadrigeminal Cistern', [0, -42, -10], said('The fluid just behind the midbrain.', 'convention', 'data'), { single: true }),
      spot('Ambient Cistern', [13, -30, -10], said('The fluid at each side of the midbrain, joined to the one behind.', 'convention', 'data')),
      part('Hippocampus', 'hippocampus', said('Makes new memories. It curves along the inner temporal lobe.', 'hippocampus')),
      spot('Sylvian Fissure', [45, 3, -10], said('The deep cleft between the frontal and temporal lobes. The middle cerebral artery runs in it.', 'convention', 'mca')),
      part('Vermis', 'vermis', said('The top of the cerebellum shows behind the cistern.', 'cerebellum', 'data')),
    ],
    shows: said('The midbrain with fluid around its back and sides, the hippocampi beside it and the Sylvian fissures farther out.', 'convention'),
    hook: said('A gray island with a dark shore at its back.', 'convention', 'data'),
    level: said('The midbrain, the aqueduct and the quadrigeminal cistern share this slice.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('Head injury, coma, or a suspected stroke from a large artery. Compare with the slice below.', 'headInjury', 'strokeRule', 'headCtRule'),
    read: [
      step(2, 'Cistern behind: is it open and dark?', 'convention', 'headInjury'),
      step(3, 'Cisterns at the sides: are they open and equal?', 'convention', 'headInjury'),
      step(0, 'Midbrain: are there small bright spots after a hard injury?', 'headInjury'),
      step(5, 'Sylvian fissures: are they dark, with the same width?', 'convention', 'cisterns'),
      step(5, 'Middle cerebral arteries: is one brighter than the other?', 'strokeWindow', 'ctCare'),
    ],
    measure: [
      row('Cisterns, Rotterdam Score', 'Open: 0', 'Squeezed: 1. Gone: 2', 'traumaCt', 'rotterdam'),
      row('Middle Cerebral Artery, In Hounsfield Units (HU)', 'About 40 on each side', 'Over 43, and more than 1.2 times the other side. Clots measured about 59', 'arteryDensity', 'arteryRatio'),
    ],
    write: {
      normal: said('The perimesencephalic cisterns are patent and symmetric. No hyperdense vessel.', 'headReport', 'ctCare'),
      finding: said('Hyperdense left middle cerebral artery, 58 HU compared with 41 HU on the right, suspicious for acute clot. CT angiography is recommended.', 'headReport', 'arteryDensity', 'ctCare'),
    },
    flags: [
      said('Lost cisterns after an injury. Their state helps predict death at 6 months.', 'traumaCt'),
      said('A bright middle cerebral artery on the side that fits the symptoms: a likely clot.', 'strokeWindow'),
    ],
    next: said('Squeezed cisterns support urgent surgery. A likely clot sends the patient for vessel imaging and to a clot removal team.', 'headInjury', 'strokeRule'),
  },
  {
    id: 'ganglia', group: 'head', name: 'Basal Ganglia', short: 'Ganglia', also: 'Third Ventricle Level', plane: 'axial', at: 4, scan: 'ct', window: 'brain',
    find: [
      part('Caudate Head', 'caudate', said('It bulges into the front horn of the lateral ventricle.', 'caudate', 'convention')),
      part('Lentiform Nucleus', ['putamen', 'pallidum'], said('Putamen outside, globus pallidus inside. Together they look like a lens.', 'basalGanglia', 'convention')),
      area('Internal Capsule', 'capsule', said('White matter bent like a boomerang between the deep nuclei. It carries movement and feeling.', 'capsule', 'data')),
      part('Thalamus', 'thalamus', said('The relay for almost every sense, on each side of the third ventricle.', 'thalamus')),
      part('Insula', 'insula', said('Cortex hidden deep in the Sylvian fissure.', 'insula', 'convention')),
      part('Third Ventricle', 'thirdVentricle', said('A thin dark slit on the midline.', 'ventricles', 'convention')),
      spot('Pineal Gland', [0, -28, 4], said('Often white with calcium, as on this CT. One study saw that in 72% of 518 normal scans. On the MRI, which is another head, this spot is fluid.', 'pineal', 'data'), { single: true }),
    ],
    shows: said('The deep gray nuclei on each side of the third ventricle, with the internal capsule running between them.', 'convention', 'basalGanglia'),
    hook: said('From the middle out: slit, thalamus, capsule, lens, insula.', 'convention', 'data'),
    level: said('A thin third ventricle with a thalamus on each side and the two front horns ahead of it.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('Any sudden weakness, speech trouble or drop in alertness. The first job is to tell a bleed from a clot.', 'strokeRule', 'headCtRule'),
    read: [
      step(1, 'Blood: is anything bright in the lentiform nucleus?', 'hemorrhage', 'bloodCan'),
      step(3, 'Thalamus: is there blood here, or spilling into the ventricle?', 'hemorrhage', 'ctCare'),
      step(5, 'Midline: is the third ventricle thin and central?', 'convention', 'shift'),
      step(4, 'Insula: is its thin gray ribbon there on both sides?', 'ribbon'),
      step(1, 'Lentiform edges: are they as sharp as on the other side?', 'aspectsUse'),
      step(2, 'Capsule: is there a small dark spot on one side?', 'capsule', 'ctCare'),
    ],
    measure: [
      row('Midline Shift, At The Septum', '0 mm', 'Over 5 mm', 'shift', 'headInjury'),
      row('Bleed Volume: A Times B Times C In cm, Halved', 'None', '30 mL or more adds a point to the ICH (intracerebral hemorrhage) Score', 'abc', 'bleedScore'),
      row('Density, In Hounsfield Units (HU)', 'Water 0, white matter 20 to 30, gray matter 37 to 45', 'Fresh blood 45 to 65', 'ctCare'),
    ],
    write: {
      normal: said('No acute intracranial hemorrhage, mass effect or midline shift. Gray and white matter differentiation is preserved.', 'headReport', 'ctCare'),
      finding: said('Acute hemorrhage centered in the left putamen, 4.5 by 3.5 by 4.0 cm, about 32 mL, with 6 mm of rightward midline shift. No intraventricular extension.', 'headReport', 'abc', 'shift'),
    },
    flags: [
      said('A bright deep bleed. The putamen is the most common site.', 'hemorrhage'),
      said('A lost insular ribbon in the first 6 hours: an early sign of a stroke in the middle cerebral artery.', 'ribbon'),
      said('A shift over 5 mm.', 'shift', 'headInjury'),
    ],
    next: said('No blood opens the door to clot-busting drugs within 4.5 hours of onset. With a bleed, its volume helps to judge the risk of death.', 'strokeRule', 'bleedScore'),
  },
  {
    id: 'ventricles', group: 'head', name: 'Lateral Ventricles', short: 'Ventricles', plane: 'axial', at: 22, scan: 'ct', window: 'brain',
    find: [
      part('Lateral Ventricle', 'lateralVentricle', said('The body of the ventricle, one on each side of the midline.', 'ventricles', 'convention')),
      part('Caudate Body', 'caudate', said('It lies along the outer wall of the ventricle.', 'caudate', 'convention')),
      spot('Corona Radiata', [26, -10, 22], said('Fibers fanning up from the internal capsule to the cortex.', 'convention', 'capsule')),
      spot('Corpus Callosum', [0, -38, 22], said('The bridge between the two halves, here at its back end.', 'cns', 'data'), { single: true }),
      part('Precuneus And Cingulate', ['precuneus', 'posteriorCingulate', 'isthmusCingulate'], said('Inner cortex beside the midline, behind the callosum.', 'precuneus', 'posteriorCingulate')),
    ],
    shows: said('The two lateral ventricles as long dark shapes on each side of the midline.', 'convention', 'ventricles'),
    hook: said('Two dark wings. They should match in size and sit on the midline.', 'convention', 'data'),
    level: said('Long ventricles with the caudate at the outer wall. The thalamus is gone from the slice.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('A blocked or failing shunt, a mass, or an older person with a new slow gait, leaking urine and slower thinking.', 'headCtRule', 'nph'),
    read: [
      step(0, 'Size: are the ventricles too big, too small, or uneven?', 'convention'),
      step(0, 'Blood: does any sit in the ventricles?', 'bleedScore'),
      step(3, 'Midline: is it straight, or is one side pushed under the falx?', 'herniation'),
      step(2, 'White matter: is there a dark patch on one side?', 'convention', 'ctCare'),
      step(null, 'Match: are the folds near the top tight while the ventricles are big?', 'nph'),
    ],
    measure: [
      row('Evans Index: Front Horn Width Over Inner Skull Width', '0.3 or less', 'Over 0.3. Name the slice, as the number changes with it', 'evans'),
      row('Midline Shift', '0 mm', 'Over 5 mm', 'shift', 'headInjury'),
      row('Blood In The Ventricles', 'None', 'Any adds a point to the ICH (intracerebral hemorrhage) Score', 'bleedScore'),
    ],
    write: {
      normal: said('The ventricles are normal in size and shape. No intraventricular hemorrhage. No midline shift.', 'headReport'),
      finding: said('Enlarged lateral ventricles, Evans index 0.38, out of proportion to the sulci, which are tight at the vertex. This raises the question of normal pressure hydrocephalus.', 'headReport', 'evans', 'nph'),
    },
    flags: [
      said('Shift under the falx. It can trap the anterior cerebral artery and weaken the opposite leg.', 'herniation'),
      said('New large ventricles with blood in them: the fluid may be blocked.', 'ctCare'),
    ],
    next: said('Big ventricles with the three signs lead to a trial removal of 30 to 50 mL of spinal fluid. If walking, bladder control or thinking improves, a shunt may help.', 'nph'),
  },
  {
    id: 'semiovale', group: 'head', name: 'Centrum Semiovale', short: 'Semiovale', plane: 'axial', at: 38, scan: 'ct', window: 'brain',
    find: [
      spot('Centrum Semiovale', [24, -14, 38], said('The large field of white matter above the ventricles.', 'convention')),
      part('Superior Frontal Gyrus', 'superiorFrontal', said('The long fold beside the midline in front.', 'convention', 'frontal')),
      part('Precentral Gyrus', 'precentral', said('The motor strip, in front of the central sulcus.', 'motor', 'convention')),
      { name: 'Central Sulcus', between: ['precentral', 'postcentral'], note: said('The groove between movement in front and touch behind. Here it is the border on the map.', 'convention', 'data') },
      part('Postcentral Gyrus', 'postcentral', said('The touch strip, behind the central sulcus.', 'touch', 'convention')),
      spot('Interhemispheric Fissure', [0, 30, 38], said('The cleft between the two halves. The falx, a stiff sheet, sits in it.', 'fluid', 'convention'), { single: true }),
    ],
    shows: said('White matter on both sides with a rim of folded cortex, just above the ventricles.', 'convention', 'data'),
    hook: said('No dark holes left: two half ovals of white matter.', 'convention', 'data'),
    level: said('The ventricles are gone and white matter fills each half.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('After a hard head injury, and when weakness suggests damage in the deep white matter.', 'headInjury', 'borderZone'),
    read: [
      step(null, 'Edges: is there a thin bright or gray layer under the skull? Use the subdural window.', 'windows'),
      step(5, 'Midline: is the cleft straight?', 'convention'),
      step(3, 'Folds: are the grooves open and equal on both sides?', 'convention'),
      step(0, 'White matter: are there small bright spots, or dark patches?', 'headInjury', 'convention'),
    ],
    measure: [
      row('Acute Subdural Thickness', 'None', 'Over 10 mm', 'subduralRule'),
      row('Midline Shift', '0 mm', 'Over 5 mm', 'subduralRule', 'shift'),
      row('White Matter Change On MRI, Fazekas Grade', '0: none. 1: small dots', '2: starting to merge. 3: large merged areas, with a higher risk of disability or death', 'fazekas', 'whiteMatterRisk'),
    ],
    write: {
      normal: said('No extra-axial collection. The sulci are symmetric and the midline is preserved. White matter density is normal.', 'headReport'),
      finding: said('Acute subdural hematoma over the right cerebral convexity, up to 12 mm thick, with effaced right-sided sulci and 7 mm of leftward midline shift.', 'headReport', 'subduralRule', 'ctCare'),
    },
    flags: [
      said('An acute subdural bleed thicker than 10 mm, or a shift over 5 mm.', 'subduralRule'),
      said('In coma, a thinner subdural may still need surgery: the exam drops, the pupils are uneven or the pressure stays high.', 'subduralRule'),
      said('Tiny bleeds in white matter after an injury: a sign of torn nerve fibers.', 'headInjury'),
      said('Strokes between two artery territories often come from low blood flow. Check the arteries in the neck and head.', 'borderZone'),
    ],
    next: said('A subdural bleed past those limits should be removed, whatever the coma score. If the exam is worse than the CT explains, MRI is next.', 'subduralRule', 'traumaRule'),
  },
  {
    id: 'vertex', group: 'head', name: 'Vertex', short: 'Vertex', plane: 'axial', at: 64, scan: 'ct', window: 'brain',
    find: [
      part('Superior Frontal Gyrus', 'superiorFrontal', said('Fills most of the front of the slice.', 'convention', 'data')),
      part('Precentral Gyrus', 'precentral', said('The motor strip.', 'motor')),
      spot('Hand Knob', [36, -22, 64], said('A bump on the motor strip shaped like an omega. It moves the opposite hand.', 'handKnob', 'motor')),
      { name: 'Central Sulcus', between: ['precentral', 'postcentral'], note: said('The knob pushes into it from the front. Here it is the border on the map.', 'handKnob', 'data') },
      part('Postcentral Gyrus', 'postcentral', said('The touch strip.', 'touch')),
      part('Paracentral Lobule', 'paracentral', said('The motor and touch strips fold over the top edge here. This part serves the opposite leg and foot.', 'motor', 'acaSigns')),
      part('Superior Parietal Lobule', 'superiorParietal', said('Behind the touch strip.', 'convention', 'superiorParietal')),
    ],
    shows: said('The top of the brain: folds, grooves and the cleft between the two halves.', 'convention'),
    hook: said('Find the omega. That is the hand, so the groove just behind it is the central sulcus.', 'handKnob'),
    level: said('The last slices with brain. You see only folds and grooves.', 'convention', 'data'),
    taken: CT_TAKEN,
    when: said('Do not stop before the top. Look here for sudden headache, brief numbness, or weakness of one hand or leg.', 'convexity', 'handKnob', 'acaSigns'),
    read: [
      step(3, 'Grooves: is any one bright instead of dark?', 'convexity'),
      step(2, 'Hand knob: is there a dark patch opposite the weak hand?', 'handKnob'),
      step(5, 'Leg area: is there a dark patch opposite the weak leg?', 'acaSigns'),
      step(0, 'Folds: are they tight here while the ventricles are big?', 'nph'),
      step(null, 'Bone: is there a break in the skull with blood under it?', 'headInjury'),
    ],
    measure: [
      row('Epidural Volume', 'None', 'Over 30 mL', 'epiduralRule'),
      row('Epidural Thickness', 'None', '15 mm or more: past the limit for only watching', 'epiduralRule'),
      row('Midline Shift', '0 mm', '5 mm or more: past the limit for only watching', 'epiduralRule'),
    ],
    write: {
      normal: said('The sulci at the vertex are normal, without subarachnoid hemorrhage. No extra-axial collection. No skull fracture.', 'headReport'),
      finding: said('Acute lens-shaped epidural hematoma over the left parietal convexity, 18 mm thick, about 35 mL, with 6 mm of rightward midline shift and an overlying skull fracture.', 'headReport', 'epiduralRule', 'ctCare'),
    },
    flags: [
      said('Blood in one top groove without an injury. Up to age 60, often a spasm of the brain arteries. Over 60, often amyloid in the vessel walls.', 'convexity'),
      said('The same blood can come from a clot in the veins of the brain. Ask for a scan of the veins.', 'veinClot'),
      said('An epidural bleed in a patient in coma with uneven pupils. Surgery should not wait.', 'epiduralRule'),
    ],
    next: said('An epidural bleed over 30 mL should be removed, whatever the coma score. Blood high in one groove sends the search away from the usual aneurysm.', 'epiduralRule', 'convexity'),
  },
  {
    id: 'aspects-lower', group: 'stroke', name: 'ASPECTS Ganglionic Level', short: 'Ganglionic', plane: 'axial', at: 4, scan: 'ct', window: 'stroke', aspects: 'lower',
    find: [
      area('C, Caudate', 'C', said('Its head often has a second supply from the anterior cerebral artery, so it can be spared.', 'aspectsUse'), { tag: 'C' }),
      area('L, Lentiform Nucleus', 'L', said('A blurred edge here is an early sign.', 'aspectsUse'), { tag: 'L' }),
      area('IC, Internal Capsule', 'IC', said('About half the readers in the method paper scored only its back limb.', 'aspectsUse'), { tag: 'IC' }),
      area('I, Insula', 'I', said('Look for the thin gray ribbon.', 'ribbon'), { tag: 'I' }),
      area('M1, Front Cortex', 'M1', said('Cortex in front of the front end of the Sylvian fissure.', 'aspectsUse'), { tag: 'M1' }),
      area('M2, Side Cortex', 'M2', said('Cortex beside the insula.', 'aspectsUse'), { tag: 'M2' }),
      area('M3, Back Cortex', 'M3', said('Cortex behind M2.', 'aspectsUse'), { tag: 'M3' }),
    ],
    shows: said('Seven of the ten regions of ASPECTS, the Alberta Stroke Program Early CT Score. All ten belong to the middle cerebral artery.', 'aspects', 'aspectsUse'),
    hook: said('Four deep, three on the surface: C, L, IC, I, then M1 to M3 from front to back.', 'aspects', 'aspectsUse'),
    level: said('The caudate, the lentiform nucleus and the thalamus are all in view.', 'aspectsUse'),
    taken: ASPECTS_TAKEN,
    when: said('A stroke that could come from a blocked carotid or middle cerebral artery. Scan as fast as possible. Hospitals often aim for 25 minutes from arrival.', 'strokeRule'),
    read: [
      step(null, 'Blood: is there any? Rule it out first.', 'strokeRule'),
      step(0, 'Caudate: is it as bright as on the other side?', 'aspectsUse'),
      step(1, 'Lentiform nucleus: is its edge blurred?', 'aspectsUse'),
      step(2, 'Internal capsule: is it darker than on the other side?', 'aspectsUse'),
      step(3, 'Insula: is the gray ribbon there?', 'ribbon'),
      step(4, 'Cortex: is M1, M2 or M3 dark, side against side?', 'aspectsUse'),
    ],
    measure: [
      row('ASPECTS, Both Levels', '10', '7 or less: dependence and death rose sharply in the first study', 'aspects', 'aspectsUse'),
      row('Points Lost Here', '0 of 7', '1 for each dark or blurred region', 'aspects', 'aspectsUse'),
    ],
    write: {
      normal: said('No acute hemorrhage. No early ischemic change at either level. ASPECTS is 10.', 'headReport', 'aspectsUse'),
      finding: said('Loss of gray and white matter differentiation in the left insula, lentiform nucleus and M2 cortex. No hemorrhage. The upper level is normal. ASPECTS is 7.', 'headReport', 'aspectsUse'),
    },
    flags: [
      said('A score of 7 or less.', 'aspects', 'aspectsUse'),
      said('A very dark area with wide grooves is likely an old stroke. Do not count it as new.', 'aspectsUse'),
    ],
    next: said('With a blocked carotid or first part of the middle cerebral artery, clot removal is recommended within 6 hours at a score of 3 to 10, if the stroke scale is 6 or more and the person was well before. From 6 to 24 hours, 6 to 10 qualifies, and 3 to 5 does too under age 80 with no major swelling. This is the January 2026 text. A correction came out in July 2026, so check the current one.', 'strokeRule'),
  },
  {
    id: 'aspects-upper', group: 'stroke', name: 'ASPECTS Supraganglionic Level', short: 'Supraganglionic', plane: 'axial', at: 26, scan: 'ct', window: 'stroke', aspects: 'upper',
    find: [
      area('M4, Front Cortex', 'M4', said('Roughly the front third, above M1.', 'aspectsUse'), { tag: 'M4' }),
      area('M5, Side Cortex', 'M5', said('The middle third, above M2.', 'aspectsUse'), { tag: 'M5' }),
      area('M6, Back Cortex', 'M6', said('The back third, above M3.', 'aspectsUse'), { tag: 'M6' }),
      part('Lateral Ventricle', 'lateralVentricle', said('Not scored. It tells you that you are above the deep nuclei.', 'aspectsUse', 'data')),
    ],
    shows: said('The last three regions of ASPECTS, the Alberta Stroke Program Early CT Score, just above the basal ganglia.', 'aspectsUse'),
    hook: said('M4, M5 and M6 stack on top of M1, M2 and M3, about 2 cm higher.', 'aspectsUse'),
    level: said('The lentiform nucleus and thalamus are gone and the ventricle bodies are in view.', 'aspectsUse', 'data'),
    taken: ASPECTS_TAKEN,
    when: said('Always read with the ganglionic level. A stroke can spare the lower slice and still take the cortex up here.', 'aspectsUse'),
    read: [
      step(3, 'Level: are the ventricle bodies in view and the deep nuclei gone?', 'aspectsUse', 'data'),
      step(0, 'M4, front: is it dark, side against side?', 'aspectsUse'),
      step(1, 'M5, side: is the edge between gray and white matter sharp?', 'aspectsUse', 'convention'),
      step(2, 'M6, back: is it dark, side against side?', 'aspectsUse'),
      step(null, 'Sum: how many marks on both levels? Take them from 10.', 'aspectsUse'),
    ],
    measure: [
      row('Points Lost Here', '0 of 3', '1 for each dark or blurred region', 'aspects', 'aspectsUse'),
      row('ASPECTS, Both Levels', '10', '3 to 5: a large stroke. 0 to 2: almost the whole territory', 'aspects', 'strokeRule'),
    ],
    write: {
      normal: said('No early ischemic change at either level. ASPECTS is 10.', 'headReport', 'aspectsUse'),
      finding: said('Low density in the right M4 and M5 cortex, in addition to the right insula and lentiform nucleus below. No hemorrhage. ASPECTS is 6.', 'headReport', 'aspectsUse'),
    },
    flags: [said('A score of 0 to 2 means almost the whole territory is already hurt.', 'aspects', 'strokeRule')],
    next: said('Even at 0 to 2, clot removal within 6 hours is reasonable in selected people under 80 with no major swelling. Time, age, stroke scale and earlier health count too. This is the January 2026 text, corrected in July 2026, so check the current one.', 'strokeRule'),
  },
  {
    id: 'midline', group: 'mri', name: 'Midline Sagittal', short: 'Midline', plane: 'sagittal', at: 1, scan: 'mri', window: 'brain',
    find: [
      area('Corpus Callosum', 'white', said('The bright arch that joins the two halves.', 'cns', 'mriTypes'), { seed: [1, 0, 27] }),
      part('Thalamus', 'thalamus', said('Under the arch, beside the third ventricle.', 'thalamus')),
      spot('Midbrain', [1, -24, -12], said('The top of the brainstem, short and narrow.', 'brainstem')),
      spot('Pons', [1, -26, -34], said('The round belly of the brainstem.', 'brainstem')),
      spot('Medulla', [1, -42, -56], said('The lower stem that becomes the spinal cord.', 'medulla')),
      part('Fourth Ventricle', 'fourthVentricle', said('The dark tent behind the pons.', 'ventricles', 'data')),
      part('Vermis', 'vermis', said('The middle of the cerebellum, folded like a leaf.', 'cerebellum', 'data')),
      spot('Cerebellar Tonsil', [1, -58, -52], said('The lowest tip of the cerebellum. It usually sits above the skull opening. Up to 3 mm below can be normal.', 'tonsils')),
      spot('Pituitary', [1, 2, -32], said('A small gland in a cup of bone, under the optic chiasm.', 'pituitary', 'chiasm')),
    ],
    shows: said('The brain cut into a left half and a right half: callosum on top, brainstem below, cerebellum behind.', 'planes', 'cns'),
    hook: said('Down the stem: thin, fat, thin. Midbrain, pons, medulla.', 'brainstem', 'data'),
    level: said('The whole callosum, the fourth ventricle and the tonsil show in one slice.', 'data', 'cns'),
    taken: said('A magnet and radio pulses, no x-rays. This is a T1 slice, with white matter bright. It is 1 mm off center, because the falx blurs the exact middle of an average brain.', 'mri', 'mriTypes', 'data'),
    when: said('A possible Chiari malformation (low tonsils), a mass near the pituitary, blocked fluid, or an illness like Parkinson disease that does not quite fit.', 'skullNeck', 'pituitary', 'blockage', 'hummingbird'),
    read: [
      step(0, 'Callosum: is it whole and even?', 'cns', 'headInjury'),
      step(8, 'Pituitary: does anything rise from its cup toward the chiasm?', 'pituitary', 'chiasm'),
      step(2, 'Midbrain: is its top full, or thin?', 'hummingbird'),
      step(3, 'Pons: is its belly full and round?', 'hummingbird', 'brainstem'),
      step(5, 'Fourth ventricle: is it open, and in step with the ventricles above?', 'blockage'),
      step(7, 'Tonsils: how far below the opening?', 'tonsils'),
    ],
    measure: [
      row('Tonsil Tip Below The Foramen Magnum', 'Up to 3 mm', '3 to 5 mm borderline. Over 5 mm abnormal', 'tonsils'),
      row('Pituitary Height', 'Up to 6 mm in children, 8 in men and after menopause, 10 in women of childbearing age, 12 in late pregnancy or just after birth', 'Taller than the limit for age and sex', 'pituitaryHeight'),
      row('Midbrain Area', 'About 118 mm\u00b2', 'About 56 mm\u00b2 in progressive supranuclear palsy', 'hummingbird'),
    ],
    write: {
      normal: said('The corpus callosum, brainstem and pituitary are normal. The cerebellar tonsils are above the foramen magnum.', 'mriReport', 'tonsils'),
      finding: said('The cerebellar tonsils extend 9 mm below the foramen magnum, which may be a Chiari malformation. No sign of a spinal fluid leak or raised pressure. MRI of the cervical spine is recommended to look for a fluid cavity in the cord.', 'mriReport', 'tonsils', 'skullNeck', 'chiariMimics'),
    },
    flags: [
      said('A mass at the chiasm, which can take the outer half of both visual fields.', 'pituitary', 'bitemporal'),
      said('Big ventricles above a small fourth ventricle. The aqueduct is the most common place for a block.', 'blockage'),
    ],
    next: said('With low tonsils, scan the neck part of the spinal cord too. With a mass at the chiasm, test the visual fields and check for hormones that run too high or too low.', 'skullNeck', 'pituitary', 'bitemporal'),
  },
  {
    id: 'mammillary', group: 'mri', name: 'Coronal, Mammillary Bodies', short: 'Mammillary', plane: 'coronal', at: -10, scan: 'mri', window: 'brain',
    find: [
      spot('Mammillary Body', [3, -10, -15], said('Two small bumps under the third ventricle, part of the memory circuit.', 'hypothalamus', 'data')),
      part('Third Ventricle', 'thirdVentricle', said('The slit on the midline above them.', 'ventricles')),
      part('Thalamus', 'thalamus', said('On each side of the third ventricle.', 'thalamus')),
      part('Lentiform Nucleus', ['putamen', 'pallidum'], said('The lens shape, outside the internal capsule.', 'basalGanglia', 'capsule')),
      part('Insula', 'insula', said('Cortex at the bottom of the Sylvian fissure.', 'insula')),
      part('Hippocampus', 'hippocampus', said('Its front end shows in the inner temporal lobe.', 'hippocampus', 'data')),
      spot('Corpus Callosum', [1, -10, 27], said('The bright bridge over the ventricles.', 'cns', 'mriTypes'), { single: true }),
    ],
    shows: said('A cut like a headband through the middle of the brain, with the memory circuit near the bottom.', 'planes', 'hippocampus'),
    hook: said('Follow the midline down: bridge, slit, two bumps.', 'data', 'cns'),
    level: said('Two small bumps hang under the third ventricle, with a thalamus on each side.', 'hypothalamus', 'data'),
    taken: said('Coronal MRI, made with a magnet and no x-rays. This is T1. Add T2 or FLAIR (T2 with the fluid turned dark), where the changes show bright.', 'mri', 'thiaminScan', 'flair'),
    when: said('Confusion, eye movement trouble or unsteady walking in anyone who eats poorly, not only in people who drink.', 'thiaminScan', 'thiamin'),
    read: [
      step(2, 'Inner thalami: are they bright on both sides?', 'thiaminScan'),
      step(1, 'Third ventricle: is its rim bright?', 'thiaminScan'),
      step(0, 'Mammillary bodies: are they bright?', 'thiaminScan'),
      step(null, 'Slices behind: is the rim of the aqueduct or the roof of the midbrain bright?', 'thiaminScan'),
    ],
    measure: [
      row('Signal On T2 Or FLAIR, By Eye', 'No bright rim', 'Bright and matching on both sides', 'thiaminScan'),
      row('Mammillary Body Height, By Eye', 'Equal in 86% of 151 healthy people', 'Uneven alone is not proof of disease: 14% had it', 'mammillaryShape'),
    ],
    write: {
      normal: said('The mammillary bodies and medial thalami are normal in signal. The third ventricle is normal in size.', 'mriReport', 'thiaminScan'),
      finding: said('Symmetric high FLAIR signal in the medial thalami, around the third ventricle and in the mammillary bodies. In the right clinical setting this is consistent with Wernicke encephalopathy.', 'mriReport', 'thiaminScan'),
    },
    flags: [said('Matching bright rims suggest Wernicke encephalopathy, from a lack of vitamin B1. Of 56 patients, 80% had them at the thalami and third ventricle, 59% around the aqueduct and 45% in the mammillary bodies.', 'thiaminScan')],
    next: said('Do not wait for the scan. The exam and the response to thiamine (vitamin B1) make the diagnosis. Anyone at risk gets 100 mg into a vein before a sugar drip. A common plan for Wernicke itself is 500 mg three times a day for 2 days, then less.', 'thiamin'),
  },
  {
    id: 'hippocampal', group: 'mri', name: 'Coronal, Hippocampal Body', short: 'Hippocampus', plane: 'coronal', at: -22, scan: 'mri', window: 'brain',
    find: [
      part('Hippocampus', 'hippocampus', said('The curled gray strip in the inner temporal lobe.', 'hippocampus')),
      part('Parahippocampal Gyrus', 'parahippocampal', said('The fold just under the hippocampus.', 'parahippocampal', 'data')),
      part('Fusiform Gyrus', 'fusiform', said('The next fold out, on the underside.', 'faces', 'data')),
      part('Thalamus', 'thalamus', said('Above the brainstem, on each side of the midline.', 'thalamus')),
      part('Pons', 'brainstem', said('The brainstem, cut lengthwise.', 'brainstem')),
      part('Insula', 'insula', said('Between the frontal lobe above and the temporal lobe below.', 'insula')),
      part('Lateral Ventricle', 'lateralVentricle', said('Its body sits under the callosum. Its temporal horn lies beside the hippocampus.', 'ventricles', 'hippocampus')),
    ],
    shows: said('Both hippocampi in cross section, so the two sides can be compared.', 'hippocampus', 'seizures'),
    hook: said('Two curls, one on each side of the stem. Do they match?', 'data', 'hippocampus'),
    level: said('Each hippocampus is a small curl, with the pons between the two sides.', 'data', 'hippocampus'),
    taken: said('Coronal T1 and T2 MRI slices through the temporal lobes, with no x-rays. Epilepsy MRI has its own set of sequences, so ask for it by name.', 'mri', 'seizures', 'epilepsyRule'),
    when: said('New epilepsy, seizures that drugs do not stop, or a memory problem under review.', 'epilepsyRule', 'dementiaRule'),
    read: [
      step(0, 'Size: is one hippocampus smaller?', 'seizureSide'),
      step(0, 'Signal: is the small side bright on T2, with its inner pattern lost?', 'sclerosis'),
      step(6, 'Temporal horn: is it wider on one side?', 'medialScale', 'scaleSteps'),
      step(1, 'Parahippocampal fold: is it thin?', 'scaleSteps'),
      step(6, 'Ventricles: how steep is the angle under the callosum?', 'callosalAngle'),
    ],
    measure: [
      row('Medial Temporal Atrophy (MTA) Score, 0 To 4', '0: no shrinkage. 1: only the choroid fissure is wide', '1.5 or more at 45 to 74 years, 2 or more at 75 to 84, 2.5 or more at 85 to 94', 'medialScale', 'scaleSteps', 'scaleCuts'),
      row('Callosal Angle, At The Posterior Commissure', 'About 112 degrees', 'Under 90 degrees suggests normal pressure hydrocephalus', 'callosalAngle'),
      row('Hippocampal Size, Side Against Side', 'Equal', 'One side clearly smaller', 'seizureSide', 'sclerosis'),
    ],
    write: {
      normal: said('The hippocampi are symmetric, with normal size, signal and internal structure. The temporal horns are not enlarged.', 'mriReport', 'sclerosis'),
      finding: said('The right hippocampus is small, with high T2 signal and loss of internal structure, consistent with right hippocampal sclerosis. The left hippocampus is normal.', 'mriReport', 'sclerosis'),
    },
    flags: [
      said('One small hippocampus in a person with seizures. In 41 surgery patients, volume picked the correct side in 76% and never the wrong one.', 'seizureSide'),
      said('An MTA score at or over the limit for the age.', 'scaleCuts', 'medialScale'),
    ],
    next: said('A scarred hippocampus that fits the seizures can make surgery an option. It stops seizures in about 60%. Shrinkage supports Alzheimer disease but does not prove it.', 'seizures', 'medialScale', 'scaleSteps'),
  },
];

export const NOTE = {
  sides: said('On axial and coronal scans the patient\u2019s right is on your left. Picture yourself standing at their feet and looking up at the cut.', 'convention', 'viewing'),
  sagittal: said('On this sagittal scan the front of the head is on your left.', 'data'),
  tilt: said('Each cut here is flat. A real scan may be tilted a little, so the same slice can catch slightly different parts.', 'data', 'aspectsUse'),
  score: said('The regions here are worked out from the brain map on this page, on the patient\u2019s left side only. Real readers judge them by eye. This tool is for practice and must not be used on a patient.', 'data', 'aspectsUse'),
};
