// The standard views: where each cut goes, what to find in it, and how a student and a practicing doctor use it.
//
// `at` is the height, front to back or side to side place of the cut, in millimeters of the head map.
// `find` lists the structures in the order the page numbers them. Most are parts of the map (`parts`). What the map has
// no part for is a single point (`on`), checked by eye on the scan the view opens with, or worked out from its neighbors (`region`, `between`).
// `mark` says where to point when the part is larger than the name.
// `rows` keeps only what lies between two places front to back, where the map files the midbrain and the hypothalamus together.

const said = (text, ...from) => ({ text, from });
const part = (name, parts, note, more) => ({ name, parts: [].concat(parts), note, ...more });
const spot = (name, on, note, more) => ({ name, on, note, ...more });
const area = (name, region, note, more) => ({ name, region, note, ...more });

const CT_STUDENT = said('You lie still while an x-ray tube turns around your head. A computer stacks the slices from the bottom of the skull to the top.', 'ct', 'headct');
const CT_DOCTOR = said('Slices touch or overlap and are no thicker than 5 mm, with a brain and a bone version. Coronal and sagittal copies come from the same data.', 'headCtRule');
const MRI_STUDENT = said('A magnet and radio pulses draw this cut with no x-rays. You lie still for longer than on CT.', 'mri', 'convention');

const ASPECTS_STUDENT = said('A plain CT, with no dye. The reader narrows the gray scale so that a small loss of brightness is easier to see.', 'aspects', 'narrowWindow');
const ASPECTS_DOCTOR = said('Use both levels, never one slice, on a plain CT with a narrow stroke window. Many readers check every slice. It holds up with several slice angles. Always compare with the other side.', 'aspectsUse', 'narrowWindow');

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
    student: {
      shows: said('The bottom of the skull, where the brainstem leaves through a large hole. The two tonsils of the cerebellum sit just behind it.', 'convention', 'medulla'),
      taken: CT_STUDENT,
      level: said('You are here when you see the round medulla and the hole in the skull base, and no fourth ventricle.', 'convention', 'data'),
      hook: said('Look for a gray plug in a dark ring. No ring, no room.', 'convention', 'data'),
      use: said('To check that the brain is not being pushed down through the hole. That is tonsillar herniation, and it can kill.', 'herniation'),
    },
    practicing: {
      order: said('Part of every head CT. Slow down here when the question is raised pressure, a mass low in the skull or a patient who is getting harder to wake.', 'headCtRule', 'herniation'),
      taken: CT_DOCTOR,
      level: said('Look for the medulla, tonsils, mastoids and the rim of the foramen magnum together.', 'convention'),
      check: [
        said('Fluid: is there a dark ring all the way around the medulla?', 'convention'),
        said('Tonsils: do they crowd the ring on one side or both?', 'convention', 'herniation'),
        said('Bone: switch to the bone window for a break in the skull base.', 'headCtRule', 'windows'),
      ],
      flags: [said('No fluid left and tonsils packed into the hole. This presses on the brainstem and blocks fluid, and breathing and heart can stop suddenly.', 'herniation')],
      changes: said('If you suspect raised pressure, do not do a lumbar puncture. Secure the airway, lower the pressure and find the mass.', 'sah', 'herniation'),
    },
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
    student: {
      shows: said('The back room of the skull: pons, fourth ventricle and cerebellum. The temporal lobes are in front.', 'convention', 'cerebellum'),
      taken: CT_STUDENT,
      level: said('You are here when the fourth ventricle shows as a dark pocket behind a wide pons.', 'convention', 'data'),
      hook: said('From front to back: dark, gray, dark, gray. Cistern, pons, fourth ventricle, cerebellum.', 'convention', 'data'),
      use: said('To look for bleeding, a stroke or a mass near the brainstem. The space is tight, so swelling can block the fluid quickly.', 'bleedRule', 'herniation'),
    },
    practicing: {
      order: said('Look hard here for sudden unsteadiness, cranial nerve signs, vomiting with headache, or a drop in alertness.', 'headCtRule', 'herniation'),
      taken: CT_DOCTOR,
      level: said('Pons, middle peduncles and fourth ventricle should share one slice.', 'convention'),
      check: [
        said('Fourth ventricle: on the midline, open and free of blood?', 'convention', 'ventricles'),
        said('Cistern: dark in front of the pons, with no bright clot in the basilar artery?', 'cisterns', 'basilar'),
        said('Cerebellum: any bright bleed or dark wedge, side against side?', 'convention', 'bleedRule'),
        said('Then the temporal lobes and the bone around them.', 'convention'),
      ],
      flags: [
        said('A dense basilar artery. In 95 patients with suspected stroke at the back of the brain, it found a clot with 71% sensitivity and 98% specificity.', 'basilar'),
        said('A cerebellar bleed of 15 mL or more, or one with a worsening patient, a squeezed brainstem or blocked fluid.', 'bleedRule'),
      ],
      changes: said('Those bleeds go to surgery at once. A basilar clot can be removed within 24 hours in selected patients. A clean CT does not clear the brainstem of stroke, so MRI may follow.', 'bleedRule', 'strokeRule', 'headCtRule'),
    },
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
    student: {
      shows: said('The pool of fluid at the center of the skull base, with the midbrain behind it and the temporal lobes at its sides.', 'convention'),
      taken: CT_STUDENT,
      level: said('You are here when a dark pool sits in the middle and the midbrain is just behind it.', 'convention', 'data'),
      hook: said('The pool should be dark. Bright means blood. Gone means pressure.', 'cisterns'),
      use: said('To find blood from a burst aneurysm, and to see if swelling is squeezing the midbrain.', 'sah', 'cisterns', 'herniation'),
    },
    practicing: {
      order: said('The key slice for a sudden severe headache and for a head injury with a falling level of alertness.', 'sah', 'headInjury', 'headCtRule'),
      taken: CT_DOCTOR,
      level: said('Look for gyrus rectus in front, the cistern in the center and the peduncles behind.', 'convention'),
      check: [
        said('Blood: is any cistern gray or white instead of dark?', 'cisterns', 'bloodCan'),
        said('Shape: is the pool open and the same on both sides?', 'convention', 'headInjury'),
        said('Temporal horns: thin, or wide and round?', 'cisterns'),
        said('Inner temporal lobe: does one side push toward the midbrain?', 'herniation'),
      ],
      flags: [
        said('Blood in the cisterns.', 'cisterns', 'sah'),
        said('One side of the pool gone, with a large fixed pupil on the same side: uncal herniation.', 'herniation'),
        said('Squeezed cisterns after an injury, above all with a shift over 5 mm or a worsening exam.', 'headInjury'),
      ],
      changes: said('In one study, CT within 6 hours of the headache found all 121 bleeds among 953 people, when trained radiologists read it. After 6 hours a clear CT can miss one, so a lumbar puncture is next unless pressure looks high.', 'sixHours', 'sah'),
    },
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
    student: {
      shows: said('The midbrain with fluid around its back and sides, the hippocampi beside it and the Sylvian fissures farther out.', 'convention'),
      taken: CT_STUDENT,
      level: said('You are here when the midbrain is ringed by fluid behind and at its sides.', 'convention', 'data'),
      hook: said('A gray island with a dark shore at its back.', 'convention', 'data'),
      use: said('To see if the brain above is pressing down, and to follow the middle cerebral artery out into its cleft.', 'herniation', 'mca'),
    },
    practicing: {
      order: said('Compare it with the slice below in head injury, suspected large artery stroke and coma.', 'headInjury', 'strokeRule', 'headCtRule'),
      taken: CT_DOCTOR,
      level: said('Midbrain, aqueduct and quadrigeminal cistern share this slice.', 'convention'),
      check: [
        said('Cisterns: open behind and at both sides?', 'convention', 'headInjury'),
        said('Sylvian fissures: same width, and dark?', 'convention', 'cisterns'),
        said('Middle cerebral arteries: is one brighter than the other?', 'strokeWindow'),
        said('Midbrain: small bright spots after a hard injury?', 'headInjury'),
      ],
      flags: [
        said('Lost cisterns after an injury. Their state is one of the CT signs that helps predict death at 6 months.', 'traumaCt'),
        said('A bright middle cerebral artery on the side that fits the symptoms: a likely clot.', 'strokeWindow'),
      ],
      changes: said('Squeezed cisterns support urgent surgery. A likely artery clot sends the patient for vessel imaging and a clot removal team.', 'headInjury', 'strokeRule'),
    },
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
    student: {
      shows: said('The deep gray nuclei on each side of the third ventricle, with the internal capsule running between them.', 'convention', 'basalGanglia'),
      taken: CT_STUDENT,
      level: said('You are here when you see a thin third ventricle with a thalamus on each side and two front horns ahead of it.', 'convention', 'data'),
      hook: said('From the middle out: slit, thalamus, capsule, lens, insula.', 'convention', 'data'),
      use: said('The most useful slice for stroke and for bleeds from high blood pressure. Small damage here can weaken a whole side of the body.', 'hemorrhage', 'capsule'),
    },
    practicing: {
      order: said('Any sudden weakness, speech trouble or drop in alertness. The first job is to tell a bleed from a clot.', 'strokeRule', 'headCtRule'),
      taken: CT_DOCTOR,
      level: said('Front horns, third ventricle, thalami and the back limb of the capsule share this slice.', 'convention'),
      check: [
        said('Blood: anything bright in the putamen, thalamus or ventricles?', 'hemorrhage', 'bloodCan'),
        said('Midline: measure from the true midline to the septum between the front horns.', 'shift'),
        said('Insula: is its thin gray ribbon still there on both sides?', 'ribbon'),
        said('Lentiform nucleus: are its edges as sharp as on the other side?', 'aspectsUse'),
        said('Ventricles: too big or too small?', 'convention'),
      ],
      flags: [
        said('A bright deep bleed. The putamen is the most common site.', 'hemorrhage'),
        said('A lost insular ribbon in the first 6 hours of a stroke. In one small study that followed patients forward, 12 of 16 had it.', 'ribbon'),
        said('A shift over 5 mm.', 'shift', 'headInjury'),
      ],
      changes: said('No blood opens the door to clot-busting drugs within 4.5 hours of onset. If there is a bleed, estimate its volume as A times B times C, divided by 2. At 30 mL or more it adds a point to the ICH Score.', 'strokeRule', 'abc', 'bleedScore'),
    },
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
    student: {
      shows: said('The two lateral ventricles as long dark shapes on each side of the midline.', 'convention', 'ventricles'),
      taken: CT_STUDENT,
      level: said('You are here when the ventricles are long and the thalamus is gone from the slice.', 'convention', 'data'),
      hook: said('Two dark wings. They should match in size and sit on the midline.', 'convention', 'data'),
      use: said('To judge ventricle size, and to see if one half of the brain has been pushed across.', 'convention', 'shift'),
    },
    practicing: {
      order: said('For a suspected blocked or failing shunt, for a mass, and for an older person with a new slow gait, leaking urine and slower thinking.', 'headCtRule', 'nph'),
      taken: CT_DOCTOR,
      level: said('Ventricle bodies with caudate at the outer wall and corona radiata beyond it.', 'convention'),
      check: [
        said('Size: too big, too small, or one side only?', 'convention'),
        said('Match: do the folds near the top look tight while the ventricles look big?', 'nph'),
        said('Blood: does any sit in the ventricles?', 'bleedScore'),
        said('Midline: is the cingulate pushed under the falx?', 'herniation'),
      ],
      flags: [
        said('A front horn width over 0.3 of the inner skull width counts as enlarged. The number changes with the slice, so say which one you used.', 'evans'),
        said('Shift under the falx. It can trap the anterior cerebral artery and weaken the opposite leg.', 'herniation'),
        said('Blood in the ventricles adds a point to the ICH Score.', 'bleedScore'),
      ],
      changes: said('Big ventricles with the three signs lead to a trial removal of 30 to 50 mL of spinal fluid. If walking, bladder control or thinking improves, a shunt may help.', 'nph'),
    },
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
    student: {
      shows: said('White matter on both sides with a rim of folded cortex. The ventricles are below this cut.', 'convention', 'data'),
      taken: CT_STUDENT,
      level: said('You are here when the ventricles have gone and white matter fills each half.', 'convention', 'data'),
      hook: said('No dark holes left: two half ovals of white matter.', 'convention', 'data'),
      use: said('To see damage in the white matter, and thin layers of blood along the inside of the skull.', 'headInjury', 'windows'),
    },
    practicing: {
      order: said('Useful after a hard head injury, and when weakness suggests damage in the deep white matter.', 'headInjury', 'borderZone'),
      taken: CT_DOCTOR,
      level: said('Above the ventricles and below the top folds.', 'convention', 'data'),
      check: [
        said('Edges: a thin bright or gray layer under the skull? Use the subdural window.', 'windows'),
        said('Folds: open and equal on both sides?', 'convention'),
        said('White matter: small bright spots, or dark patches on one side?', 'headInjury', 'convention'),
        said('Midline: is the falx straight?', 'convention'),
      ],
      flags: [
        said('An acute subdural bleed thicker than 10 mm, or a shift over 5 mm.', 'subduralRule'),
        said('Tiny bleeds in white matter after an injury: a sign of torn nerve fibers.', 'headInjury'),
        said('Strokes in the white matter between two artery territories often come from low blood flow. Check the arteries in the neck and head.', 'borderZone'),
      ],
      changes: said('A subdural bleed past those limits should be removed, whatever the coma score. If the exam is worse than the CT explains, MRI is next.', 'subduralRule', 'traumaRule'),
    },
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
    student: {
      shows: said('The top of the brain: folds, grooves and the cleft between the two halves.', 'convention'),
      taken: CT_STUDENT,
      level: said('You are here when you see only folds and grooves.', 'convention', 'data'),
      hook: said('Find the omega. That is the hand, so the groove just behind it is the central sulcus.', 'handKnob'),
      use: said('To find the motor strip, and to catch small bleeds that hide in the top grooves.', 'handKnob', 'convexity'),
    },
    practicing: {
      order: said('Do not stop reading before the top. Look here for sudden headache, brief numbness or weakness, and weakness of one hand or leg.', 'convexity', 'handKnob', 'acaSigns'),
      taken: CT_DOCTOR,
      level: said('The last slices with brain. The hand knob marks the motor strip.', 'handKnob', 'convention'),
      check: [
        said('Grooves: is any one bright instead of dark?', 'convexity'),
        said('Hand knob and leg area: a dark patch on the side opposite the weakness?', 'handKnob', 'acaSigns'),
        said('Folds: tight at the top while the ventricles are big?', 'nph'),
        said('Bone: a break in the skull with blood under it?', 'headInjury'),
      ],
      flags: [
        said('Blood in one top groove without an injury. Up to age 60, often a spasm of the brain arteries. Over 60, often amyloid in the vessel walls.', 'convexity'),
        said('An epidural bleed over 30 mL.', 'epiduralRule'),
      ],
      changes: said('Blood high in a groove sends the search away from the usual aneurysm. An epidural bleed over 30 mL should be removed, whatever the coma score.', 'convexity', 'epiduralRule'),
    },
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
    student: {
      shows: said('Seven of the ten ASPECTS regions, on the slice through the thalamus and basal ganglia. All ten belong to the middle cerebral artery.', 'aspects', 'aspectsUse'),
      taken: ASPECTS_STUDENT,
      level: said('You are here when the caudate, the lentiform nucleus and the thalamus are all in view.', 'aspectsUse'),
      hook: said('Four deep, three on the surface: C, L, IC, I, then M1 to M3 from front to back.', 'aspects', 'aspectsUse'),
      use: said('Start at 10 and take away 1 for each region that looks dark or blurred. A low score means a large stroke.', 'aspects', 'aspectsUse'),
    },
    practicing: {
      order: said('A stroke that could come from a blocked carotid or middle cerebral artery. Brain imaging should be done as fast as possible. Hospitals often aim for 25 minutes from arrival.', 'strokeRule'),
      taken: ASPECTS_DOCTOR,
      level: said('Any slice that holds the thalamus, caudate and lentiform nucleus.', 'aspectsUse'),
      check: [
        said('Exclude blood first.', 'strokeRule'),
        said('Go deep, then out: C, L, IC, I, M1, M2, M3.', 'aspectsUse'),
        said('Compare each region with the same one on the other side.', 'aspectsUse'),
        said('Very dark with wide grooves suggests an old stroke.', 'aspectsUse'),
      ],
      flags: [said('A score of 7 or less. In the first study, dependence and death rose sharply from there.', 'aspects', 'aspectsUse')],
      changes: said('Clot removal is recommended for a blocked carotid or M1 within 6 hours when the score is 3 to 10, the stroke scale is 6 or more and the person was well before. From 6 to 24 hours, 6 to 10 qualifies, and 3 to 5 does too under age 80 with no major swelling. This is the January 2026 text. A correction came out in July 2026, so check the current one.', 'strokeRule'),
    },
  },
  {
    id: 'aspects-upper', group: 'stroke', name: 'ASPECTS Supraganglionic Level', short: 'Supraganglionic', plane: 'axial', at: 26, scan: 'ct', window: 'stroke', aspects: 'upper',
    find: [
      area('M4, Front Cortex', 'M4', said('Roughly the front third, above M1.', 'aspectsUse'), { tag: 'M4' }),
      area('M5, Side Cortex', 'M5', said('The middle third, above M2.', 'aspectsUse'), { tag: 'M5' }),
      area('M6, Back Cortex', 'M6', said('The back third, above M3.', 'aspectsUse'), { tag: 'M6' }),
      part('Lateral Ventricle', 'lateralVentricle', said('Not scored. It tells you that you are above the deep nuclei.', 'aspectsUse', 'data')),
    ],
    student: {
      shows: said('The last three ASPECTS regions, on a slice just above the basal ganglia.', 'aspectsUse'),
      taken: ASPECTS_STUDENT,
      level: said('You are here when the lentiform nucleus and thalamus are gone and the ventricle bodies are in view.', 'aspectsUse', 'data'),
      hook: said('M4, M5 and M6 stack on top of M1, M2 and M3, about 2 cm higher.', 'aspectsUse'),
      use: said('To finish the score. A stroke can spare the lower slice and still take the cortex up here.', 'aspectsUse'),
    },
    practicing: {
      order: said('Always read with the ganglionic level. One slice alone is not a score.', 'aspectsUse'),
      taken: ASPECTS_DOCTOR,
      level: said('Just above the caudate head and lentiform nucleus.', 'aspectsUse'),
      check: [
        said('M4, M5, M6, front to back, side against side.', 'aspectsUse'),
        said('Is the edge between gray and white matter still sharp?', 'aspectsUse', 'convention'),
        said('Add the marks from both levels and take them from 10.', 'aspectsUse'),
      ],
      flags: [said('A score of 0 to 2 means almost the whole territory is already hurt.', 'aspects', 'strokeRule')],
      changes: said('Even at 0 to 2, clot removal within 6 hours is reasonable in selected people under 80 with no major swelling. The score is one part of the choice, next to time, age, stroke scale and earlier health. This is the January 2026 text, corrected in July 2026, so check the current one.', 'strokeRule'),
    },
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
    student: {
      shows: said('The brain cut into a left half and a right half: callosum on top, brainstem below, cerebellum behind.', 'planes', 'cns'),
      taken: MRI_STUDENT,
      level: said('You are here when the whole callosum and the fourth ventricle show in one slice.', 'data', 'cns'),
      hook: said('Down the stem: thin, fat, thin. Midbrain, pons, medulla.', 'brainstem', 'data'),
      use: said('To see the pituitary, the brainstem and the tonsils, which are hard to judge on flat axial slices.', 'skullNeck', 'pituitary'),
    },
    practicing: {
      order: said('For a possible Chiari malformation, a mass near the pituitary, blocked fluid, or an illness like Parkinson disease that does not quite fit.', 'skullNeck', 'pituitary', 'blockage', 'hummingbird'),
      taken: said('A T1 slice on the midline. A slice a few millimeters off loses the thin midline structures. This one is 1 mm off center, because the falx blurs the exact middle of an average brain.', 'mriTypes', 'data'),
      level: said('Callosum, aqueduct region, fourth ventricle and tonsil in one slice.', 'data', 'ventricles'),
      check: [
        said('Callosum: whole and even?', 'cns', 'headInjury'),
        said('Pituitary: does anything rise from its cup toward the chiasm?', 'pituitary', 'chiasm'),
        said('Aqueduct and fourth ventricle: open?', 'blockage'),
        said('Midbrain: a full top, or thin?', 'hummingbird'),
        said('Tonsils: how far below the opening?', 'tonsils'),
      ],
      flags: [
        said('Tonsils more than 5 mm below the opening are abnormal. From 3 to 5 mm is borderline.', 'tonsils'),
        said('A mass at the chiasm, which can take the outer half of both visual fields.', 'pituitary', 'bitemporal'),
        said('A thin midbrain. In one study it measured 56 mm\u00b2 in progressive supranuclear palsy and 118 mm\u00b2 in healthy people.', 'hummingbird'),
        said('Big ventricles above a small fourth ventricle point to the aqueduct, the most common place for a block.', 'blockage'),
      ],
      changes: said('With low tonsils, scan the neck part of the spinal cord too, since a fluid cavity in the cord is common with Chiari. With a mass at the chiasm, test the visual fields and think of hormones that run too high or too low.', 'skullNeck', 'pituitary', 'bitemporal'),
    },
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
    student: {
      shows: said('A cut like a headband through the middle of the brain, with the memory circuit near the bottom.', 'planes', 'hippocampus'),
      taken: MRI_STUDENT,
      level: said('You are here when two small bumps hang under the third ventricle.', 'hypothalamus', 'data'),
      hook: said('Follow the midline down: bridge, slit, two bumps.', 'data', 'cns'),
      use: said('To look for damage from a lack of vitamin B1, called Wernicke encephalopathy.', 'thiaminScan', 'thiamin'),
    },
    practicing: {
      order: said('Confusion, eye movement trouble or unsteady walking in anyone who eats poorly, not only in people who drink.', 'thiaminScan', 'thiamin'),
      taken: said('Coronal slices with T2 or FLAIR as well as this T1. The changes show bright on T2 and FLAIR.', 'thiaminScan'),
      level: said('Mammillary bodies, third ventricle and thalami in one slice.', 'data', 'hypothalamus'),
      check: [
        said('Inner thalami and the rim of the third ventricle: bright on both sides?', 'thiaminScan'),
        said('Mammillary bodies: bright?', 'thiaminScan'),
        said('Around the aqueduct and the roof of the midbrain, on the slices behind.', 'thiaminScan'),
      ],
      flags: [said('Matching bright rims. Of 56 patients, 80% had them at the thalami and third ventricle, 59% around the aqueduct and 45% in the mammillary bodies.', 'thiaminScan')],
      changes: said('The exam and the response to thiamine make the diagnosis, so do not wait for the scan. Anyone at risk gets 100 mg of thiamine into a vein before a sugar drip. A common plan for Wernicke itself is much stronger: 500 mg three times a day for 2 days, then less.', 'thiamin'),
    },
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
    student: {
      shows: said('Both hippocampi in cross section, so the two sides can be compared.', 'hippocampus', 'seizures'),
      taken: MRI_STUDENT,
      level: said('You are here when the hippocampus is a small curl with the pons between the two sides.', 'data', 'hippocampus'),
      hook: said('Two curls, one on each side of the stem. Do they match?', 'data', 'hippocampus'),
      use: said('To look for a small or scarred hippocampus in epilepsy, and for shrinkage in memory loss.', 'seizures', 'medialScale'),
    },
    practicing: {
      order: said('New epilepsy, seizures that drugs do not stop, or a memory problem under review.', 'epilepsyRule', 'dementiaRule'),
      taken: said('Coronal T1 and T2 slices through the temporal lobes. Epilepsy MRI follows its own set of sequences, so ask for it by name.', 'seizures', 'epilepsyRule'),
      level: said('Hippocampal body with the pons in the same slice.', 'data', 'hippocampus'),
      check: [
        said('Size: is one hippocampus smaller?', 'seizureSide'),
        said('Scarring: do the T2 slices show it on the small side?', 'seizures'),
        said('Temporal horn: wider on one side?', 'medialScale'),
        said('Callosum: how steep is the angle between the ventricles?', 'callosalAngle'),
      ],
      flags: [
        said('One small hippocampus. In 41 surgery patients, volume picked the correct side in 76% and never the wrong one.', 'seizureSide'),
        said('A medial temporal shrinkage score at or over the limit for the age. One study of 1,147 people proposed 1.5 at 45 to 74 years, 2 at 75 to 84 and 2.5 at 85 to 94.', 'scaleCuts', 'medialScale'),
        said('A callosal angle under 90 degrees suggests normal pressure hydrocephalus. It is measured at the posterior commissure, near this cut.', 'callosalAngle'),
      ],
      changes: said('A scarred hippocampus that fits the seizures can make surgery an option. It stops seizures in about 60%. Shrinkage supports Alzheimer disease but does not prove it.', 'seizures', 'medialScale'),
    },
  },
];

export const NOTE = {
  sides: said('On axial and coronal scans the patient\u2019s right is on your left. Picture yourself standing at their feet and looking up at the cut.', 'convention', 'viewing'),
  sagittal: said('On this sagittal scan the front of the head is on your left.', 'data'),
  tilt: said('Each cut here is flat. A real scan may be tilted a little, so the same slice can catch slightly different parts.', 'data', 'aspectsUse'),
  score: said('The regions here are worked out from the brain map on this page, on the patient\u2019s left side only. Real readers judge them by eye. This tool is for practice and must not be used on a patient.', 'data', 'aspectsUse'),
};
