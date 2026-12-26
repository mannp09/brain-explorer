// What each part is, does, and does without. `from` lists the sources (see sources.js).
// `artery` is the main supply at this level of detail, one of the four on the page; null means none of them
// is, or no source here names one. `shared` is a second one that feeds a good part of it.

const said = (text, ...from) => ({ text, from });

export const GROUPS = {
  frontal: { name: 'Frontal Lobe', color: '#6ea8ff' },
  parietal: { name: 'Parietal Lobe', color: '#ffca62' },
  temporal: { name: 'Temporal Lobe', color: '#59d6a1' },
  occipital: { name: 'Occipital Lobe', color: '#ff7f98' },
  cingulate: { name: 'Cingulate And Insula', color: '#c79bff' },
  deep: { name: 'Deep Structures', color: '#ff9d5c' },
  hind: { name: 'Hindbrain And Brainstem', color: '#7fd3e6' },
  fluid: { name: 'Fluid Spaces', color: '#4f7dff' },
};

export const REGIONS = {
  // ---------------------------------------------------------------- frontal
  superiorFrontal: {
    name: 'Superior Frontal Gyrus', group: 'frontal',
    where: said('The top ridge of the frontal lobe, folding over onto the inner face.', 'data'),
    does: said('Its back part holds the supplementary motor area, which programs complex sequences and movements that use both hands. The front is prefrontal cortex: planning and working memory.', 'motor', 'frontalSyndrome'),
    damage: said('Loss of drive, slow or missing spontaneous movement, and trouble planning.', 'frontalSyndrome'),
    artery: 'aca', supply: said('Frontal branches of the anterior cerebral artery on the inner face.', 'acaStroke'),
  },
  rostralMiddleFrontal: {
    name: 'Middle Frontal Gyrus, Front', group: 'frontal',
    where: said('The outer face of the frontal lobe, in front of the motor areas.', 'data'),
    does: said('Part of the dorsolateral prefrontal cortex: holding things in mind, planning, switching between tasks.', 'frontalSyndrome'),
    damage: said('Poor planning, poor working memory and getting stuck on whatever is in front of you.', 'frontalSyndrome'),
    artery: 'mca', supply: said('Prefrontal branches of the middle cerebral artery.', 'mcaStroke'),
  },
  caudalMiddleFrontal: {
    name: 'Middle Frontal Gyrus, Back', group: 'frontal',
    where: said('Just in front of the motor strip.', 'data'),
    does: said('Around here sit premotor cortex, which picks the plan for a movement, and the frontal eye field, a hub for moving the eyes. Its exact spot varies from person to person.', 'motor', 'eyeField'),
    damage: said('Weakness and clumsy movement on the opposite side. A stroke here can make both eyes drift toward the damaged side.', 'frontalSyndrome', 'gaze', 'eyeField'),
    artery: 'mca', supply: said('The middle cerebral artery feeds the outer frontal lobe.', 'mca'),
  },
  parsOpercularis: {
    name: 'Pars Opercularis', nick: 'Back Of Broca Area, Usually On The Left', group: 'frontal',
    where: said('The back of the inferior frontal gyrus.', 'broca'),
    does: said('In the dominant hemisphere, the left in most people, this is half of Broca area: putting language into speech.', 'broca', 'frontalSyndrome'),
    damage: said('On the language side, speech becomes slow and effortful. Lasting Broca aphasia usually takes a larger injury.', 'brocaLesion'),
    artery: 'mca', supply: said('The middle cerebral artery feeds the outer frontal lobe.', 'mca'),
  },
  parsTriangularis: {
    name: 'Pars Triangularis', nick: 'Front Of Broca Area, Usually On The Left', group: 'frontal',
    where: said('The inferior frontal gyrus, just in front of pars opercularis.', 'broca', 'data'),
    does: said('The other half of Broca area in the dominant hemisphere.', 'broca'),
    damage: said('On the language side, speech becomes slow and effortful. Lasting Broca aphasia usually takes a larger injury.', 'brocaLesion'),
    artery: 'mca', supply: said('The middle cerebral artery feeds the outer frontal lobe.', 'mca'),
  },
  parsOrbitalis: {
    name: 'Pars Orbitalis', group: 'frontal',
    where: said('The lowest, front part of the inferior frontal gyrus.', 'data'),
    does: said('Part of the prefrontal cortex, which steers behavior by weighing what the senses report.', 'prefrontal'),
    damage: null,
    artery: 'mca', supply: said('The middle cerebral artery feeds the outer frontal lobe.', 'mca'),
  },
  lateralOrbitofrontal: {
    name: 'Orbitofrontal Cortex, Outer', group: 'frontal',
    where: said('The underside of the frontal lobe, above the eye sockets.', 'data'),
    does: said('Impulse control, judgment, reading social situations and weighing rewards.', 'frontalSyndrome', 'frontal'),
    damage: said('Disinhibition: impulsive, tactless, out of step with the room.', 'frontalSyndrome'),
    artery: 'mca', supply: said('Orbitofrontal branches of the middle cerebral artery. Its neighbor, the anterior, sends some too.', 'mcaStroke', 'acaStroke'),
  },
  medialOrbitofrontal: {
    name: 'Orbitofrontal Cortex, Inner', group: 'frontal',
    where: said('The underside and inner face of the frontal lobe, by the midline.', 'data'),
    does: said('Works with the outer half on reward, judgment and emotion.', 'frontalSyndrome'),
    damage: said('Personality change. In 1848 an iron rod went through the front of Phineas Gage\u2019s brain. People who knew him said his personality changed. Later evidence suggests he recovered well.', 'prefrontal', 'frontalSyndrome', 'gageStory', 'gageLater'),
    artery: 'aca', supply: said('Orbitofrontal and frontopolar branches of the anterior cerebral artery.', 'acaStroke'),
  },
  precentral: {
    name: 'Precentral Gyrus', nick: 'Primary Motor Cortex', group: 'frontal',
    where: said('The last ridge of the frontal lobe, right in front of the central sulcus.', 'cns'),
    does: said('Sends the orders that move muscles on the opposite side of the body. The leg sits at the top and inner face, then trunk, arm, hand, and the face lowest.', 'motor', 'lateralTract'),
    damage: said('Weakness on the opposite side of the body.', 'frontalSyndrome'),
    artery: 'mca', supply: said('The precentral branch of the middle cerebral artery. The leg area over the edge belongs to the anterior.', 'mcaStroke', 'acaStroke'),
  },
  paracentral: {
    name: 'Paracentral Lobule', nick: 'Leg Area', group: 'frontal',
    where: said('The inner face of the hemisphere, where the motor and touch strips fold over the top. The back part belongs to the parietal lobe; this map colors it all frontal.', 'data', 'motor', 'touch'),
    does: said('Its front half moves the opposite leg. Its back half feels it.', 'motor', 'touch'),
    damage: said('Weakness of the opposite leg, more than the arm.', 'acaSigns'),
    artery: 'aca', supply: said('The paracentral branch of the anterior cerebral artery.', 'acaStroke'),
  },

  // --------------------------------------------------------------- parietal
  postcentral: {
    name: 'Postcentral Gyrus', nick: 'Primary Touch Cortex', group: 'parietal',
    where: said('The first ridge behind the central sulcus.', 'cns'),
    does: said('Feels touch, pressure, pain, vibration and where the body is, for the opposite side.', 'cns', 'touch'),
    damage: said('Numb or strange sensations on the opposite side.', 'stroke', 'touch'),
    artery: 'mca', supply: said('The postcentral branch of the middle cerebral artery. The leg area over the edge belongs to the anterior.', 'mcaStroke', 'acaStroke'),
  },
  superiorParietal: {
    name: 'Superior Parietal Lobule', group: 'parietal',
    where: said('The top of the parietal lobe, behind the touch strip.', 'data'),
    does: said('Part of the visual \u201cwhere\u201d stream, which follows location and movement. In a study of older adults it was also active in working memory.', 'vision', 'superiorParietal'),
    damage: said('Damage on the right can make a person ignore the left side.', 'cerebralLobes'),
    artery: 'mca', supply: said('A border zone: the middle cerebral artery feeds the outer parietal lobe and the anterior sends a superior parietal branch.', 'mca', 'acaStroke'), shared: 'aca',
  },
  inferiorParietal: {
    name: 'Angular Gyrus Area', nick: 'Inferior Parietal Lobule, Back', group: 'parietal',
    where: said('Behind and below, where the parietal, temporal and occipital lobes meet.', 'data'),
    does: said('May help pull meaning together. Pulsing it with magnets disturbs work with words, numbers, attention and memory.', 'angular'),
    damage: said('On the language side: trouble writing, calculating, naming fingers and telling left from right (Gerstmann syndrome). Judging by the magnet studies, attention and memory can suffer too.', 'cerebralLobes', 'gerstmann', 'angular'),
    artery: 'mca', supply: said('The angular branch of the middle cerebral artery.', 'mcaStroke'),
  },
  supramarginal: {
    name: 'Supramarginal Gyrus', group: 'parietal',
    where: said('The front of the inferior parietal lobe, curling over the end of the lateral fissure.', 'data'),
    does: said('Handles the sounds of words. Both sides take part.', 'supramarginal'),
    damage: said('Difficulty with word sounds, reported mostly after damage on the left. Damage on the right can make a person ignore the left side.', 'supramarginal', 'cerebralLobes'),
    artery: 'mca', supply: said('Parietal branches of the middle cerebral artery.', 'mcaStroke'),
  },
  precuneus: {
    name: 'Precuneus', group: 'parietal',
    where: said('The hidden inner face of the parietal lobe.', 'precuneus'),
    does: said('Mental imagery of space, recalling episodes from your life, and seeing things from your own point of view.', 'precuneus'),
    damage: said('Poorly known. Few people with damage to this spot alone have been studied.', 'precuneus'),
    artery: 'aca', supply: said('Parietal branches of the anterior cerebral artery, which runs back toward the parieto-occipital sulcus.', 'acaStroke'),
  },

  // --------------------------------------------------------------- temporal
  superiorTemporal: {
    name: 'Superior Temporal Gyrus', nick: 'Wernicke Area At The Back, Usually On The Left', group: 'temporal',
    where: said('The top ridge of the temporal lobe, under the lateral fissure.', 'data', 'temporal'),
    does: said('Hearing. The back part on the dominant side, usually the left, is Wernicke area, the classic hub for understanding language.', 'wernicke', 'wernickeDebate', 'cns'),
    damage: said('Wernicke aphasia, on the language side: trouble understanding, with speech that flows but makes little sense. Deep damage on either side can also take the upper quarter of the view on the opposite side.', 'wernickeAphasia', 'wernickeDebate', 'vision', 'meyer'),
    artery: 'mca', supply: said('Temporal branches of the middle cerebral artery.', 'mcaStroke'),
  },
  transverseTemporal: {
    name: 'Transverse Temporal Gyrus', nick: 'Primary Hearing Cortex', group: 'temporal',
    where: said('A small ridge hidden inside the lateral fissure, also called Heschl\u2019s gyrus.', 'data', 'hearing'),
    does: said('Where sound first reaches the cortex. Pitches are laid out side by side, like a keyboard.', 'hearing', 'cns'),
    damage: null,
    artery: 'mca', supply: said('The middle cerebral artery feeds the outer temporal lobe.', 'mca'),
  },
  middleTemporal: {
    name: 'Middle Temporal Gyrus', group: 'temporal',
    where: said('The middle ridge on the side of the temporal lobe.', 'temporal'),
    does: said('Its back part on the left helps you link things whose connection is not the obvious one.', 'semantic'),
    damage: said('Harder time finding the link between loosely related things, shown by pulsing it with magnets.', 'semantic'),
    artery: 'mca', supply: said('The middle temporal branch of the middle cerebral artery.', 'mcaStroke'),
  },
  inferiorTemporal: {
    name: 'Inferior Temporal Gyrus', group: 'temporal',
    where: said('The lowest ridge on the side of the temporal lobe.', 'temporal'),
    does: said('Part of the visual \u201cwhat\u201d stream: the form and color of objects.', 'vision', 'ventral'),
    damage: said('Trouble with complex visual tasks and visual learning.', 'vision'),
    artery: 'pca', supply: said('A border zone: the posterior cerebral artery feeds the underside and the middle feeds the side.', 'pcaStroke', 'mca'), shared: 'mca',
  },
  fusiform: {
    name: 'Fusiform Gyrus', nick: 'Faces And Words', group: 'temporal',
    where: said('The underside of the temporal lobe, running back to the occipital lobe.', 'data'),
    does: said('Holds the fusiform face area, which plays a key part in seeing faces, and beside it on the left a spot tuned to written words.', 'faces', 'words'),
    damage: said('Some people stop recognizing faces. A small injury at the word spot can take away reading.', 'vision', 'prosopagnosia', 'words'),
    artery: 'pca', supply: said('Temporal and occipitotemporal branches of the posterior cerebral artery.', 'pcaStroke'),
  },
  parahippocampal: {
    name: 'Parahippocampal Gyrus', nick: 'Places', group: 'temporal',
    where: said('The inner underside of the temporal lobe, wrapped around the hippocampus.', 'hippocampus'),
    does: said('Responds strongly to scenes and places, and seems to tie things to their context.', 'scenes', 'parahippocampal'),
    damage: said('Part of a system that new memories of facts and events depend on.', 'memory'),
    artery: 'pca', supply: said('Parahippocampal branches, mostly of the posterior cerebral artery. The anterior choroidal and middle cerebral arteries help at the front.', 'innerTemporal'),
  },
  entorhinal: {
    name: 'Entorhinal Cortex', group: 'temporal',
    where: said('The inner front end of the temporal lobe, next to the hippocampus.', 'data', 'hippocampus'),
    does: said('Part of the memory system for facts and events, working with the hippocampus.', 'memory'),
    damage: said('In Alzheimer\u2019s disease, tangles show up in and beside this area in the earliest stages.', 'braak'),
    artery: 'pca', supply: said('Shared by the anterior choroidal, middle and posterior cerebral arteries.', 'innerTemporal'), shared: 'mca',
  },

  // -------------------------------------------------------------- occipital
  pericalcarine: {
    name: 'Pericalcarine Cortex', nick: 'Primary Visual Cortex', group: 'occipital',
    where: said('Both banks of the calcarine sulcus, on the inner face at the very back.', 'visualCortex', 'vision'),
    does: said('V1, the first stop for sight in the cortex. Each side sees the opposite half of the view.', 'visualCortex'),
    damage: said('Loss of the opposite half of the view in both eyes, sometimes with the very center spared.', 'homonymous', 'hemianopsia'),
    artery: 'pca', supply: said('The calcarine branch of the posterior cerebral artery. The part for central vision may get some from the middle.', 'pcaStroke', 'vision'),
  },
  cuneus: {
    name: 'Cuneus', group: 'occipital',
    where: said('The wedge above the calcarine sulcus.', 'cortex', 'data'),
    does: said('Visual cortex. Signals for the lower half of the view arrive on this upper bank.', 'vision', 'homonymous'),
    damage: said('A blind quarter: the lower part of the view on the opposite side.', 'vision', 'homonymous'),
    artery: 'pca', supply: said('The posterior cerebral artery feeds the occipital lobe.', 'pca'),
  },
  lingual: {
    name: 'Lingual Gyrus', group: 'occipital',
    where: said('The tongue shaped ridge below the calcarine sulcus.', 'cortex', 'data'),
    does: said('Visual cortex. Signals for the upper half of the view arrive on this lower bank.', 'vision', 'homonymous'),
    damage: said('A blind quarter: the upper part of the view on the opposite side.', 'vision', 'homonymous'),
    artery: 'pca', supply: said('The posterior cerebral artery feeds the occipital lobe.', 'pca'),
  },
  lateralOccipital: {
    name: 'Lateral Occipital Cortex', group: 'occipital',
    where: said('The outer face of the occipital lobe.', 'data'),
    does: said('Helps recognize objects, and may help build scenes from them.', 'scenes', 'vision'),
    damage: said('Seeing continues, but higher visual work such as recognizing things can fail.', 'vision'),
    artery: 'pca', supply: said('The posterior cerebral artery is the main supply of the occipital lobe. The middle reaches the upper outer part.', 'pca', 'mcaStroke'),
  },

  // --------------------------------------------------- cingulate and insula
  rostralAnteriorCingulate: {
    name: 'Anterior Cingulate, Front', group: 'cingulate',
    where: said('The inner face, curling around the front of the corpus callosum.', 'cingulate', 'data'),
    does: said('Emotion and motivation. Tightly wired to the amygdala and the reward system.', 'frontalSyndrome', 'cingulate'),
    damage: said('Deep apathy and loss of will.', 'frontalSyndrome'),
    artery: 'aca', supply: said('Pericallosal and callosomarginal branches of the anterior cerebral artery.', 'acaStroke'),
  },
  caudalAnteriorCingulate: {
    name: 'Anterior Cingulate, Back', group: 'cingulate',
    where: said('The inner face, above the front half of the corpus callosum.', 'cingulate', 'data'),
    does: said('Getting started on a goal, and noticing when you have made a mistake.', 'frontalSyndrome'),
    damage: said('Severe damage on both sides can leave a person awake but neither moving nor speaking.', 'frontalSyndrome'),
    artery: 'aca', supply: said('Pericallosal and callosomarginal branches of the anterior cerebral artery.', 'acaStroke'),
  },
  posteriorCingulate: {
    name: 'Posterior Cingulate', group: 'cingulate',
    where: said('The inner face, above the back half of the corpus callosum.', 'data'),
    does: said('Busy when you remember your own life, plan ahead or let your mind wander. On this map the memory part sits mostly in the isthmus, just behind. Scientists still disagree on its exact job.', 'posteriorCingulate', 'data'),
    damage: said('Strokes rarely hit it. In Alzheimer\u2019s disease it changes early.', 'posteriorCingulate'),
    artery: 'aca', supply: said('The pericallosal branch of the anterior cerebral artery runs back over the callosal sulcus.', 'acaStroke'),
  },
  isthmusCingulate: {
    name: 'Isthmus Of The Cingulate', nick: 'Retrosplenial Area', group: 'cingulate',
    where: said('Where the cingulate narrows behind the corpus callosum.', 'data'),
    does: said('On this map it holds the retrosplenial cortex and much of the posterior cingulate: finding your way, remembering events and imagining the future.', 'retrosplenial', 'posteriorCingulate', 'data'),
    damage: said('It is affected in the most common disorders that harm memory.', 'retrosplenial'),
    artery: null, supply: null,
  },
  insula: {
    name: 'Insula', group: 'cingulate',
    where: said('Hidden deep inside the lateral fissure, under the lobes that meet there.', 'insula'),
    does: said('Reads the state of the body, and seems to take part in how feelings feel.', 'feelings', 'insula'),
    damage: said('Varies, because it has several parts with different jobs. On the right it is one of the areas tied to neglect of the left side.', 'insula', 'neglectSide'),
    artery: 'mca', supply: said('The insular segment of the middle cerebral artery runs over it.', 'mcaStroke'),
  },

  // ------------------------------------------------------------------- deep
  thalamus: {
    name: 'Thalamus', group: 'deep',
    where: said('Two egg shaped masses beside the third ventricle.', 'cns'),
    does: said('The relay. Every sense except smell stops here on the way to the cortex. It also helps keep you alert.', 'cns', 'thalamus'),
    damage: said('Often from a small stroke. Feeling, movement, memory or alertness can suffer. It can numb the whole opposite side, sometimes with lasting pain later.', 'pcaStroke', 'thalamus', 'ischemic', 'strokePain'),
    artery: 'pca', supply: said('Mostly branches of the posterior cerebral and posterior communicating arteries.', 'pcaStroke'),
  },
  hippocampus: {
    name: 'Hippocampus', group: 'deep',
    where: said('A curved ridge about 5 cm long in the inner temporal lobe, starting just behind the amygdala.', 'hippocampus'),
    does: said('Turns what happened into lasting memory of facts and events. In London taxi drivers the back part was larger.', 'memory', 'taxi'),
    damage: said('With damage on both sides, new facts and events no longer stick.', 'hippocampus', 'memory'),
    artery: 'pca', supply: said('Hippocampal branches of the posterior cerebral artery. In nearly half of the hemispheres studied, the anterior choroidal artery helps at the front.', 'innerTemporal', 'hippocampusSupply'),
  },
  amygdala: {
    name: 'Amygdala', group: 'deep',
    where: said('An almond shaped cluster at the front tip of the hippocampus.', 'amygdala', 'hippocampus'),
    does: said('Flags what matters, threats above all. It draws your gaze to the eyes in a face, which is how you spot fear.', 'fear'),
    damage: said('With loss on both sides, fear in a face becomes hard to see. If nearby areas go too, it can cause Kluver-Bucy syndrome.', 'fear', 'kluver'),
    artery: null, supply: said('The anterior choroidal artery, a branch of the internal carotid.', 'amygdala', 'amygdalaSupply'),
  },
  caudate: {
    name: 'Caudate Nucleus', group: 'deep',
    where: said('A C shaped structure along the lateral ventricle, with a large head and a thin tail.', 'caudate', 'cns'),
    does: said('Helps plan movement, and takes part in learning, memory and motivation.', 'caudate'),
    damage: said('It is one of the areas affected in Huntington disease.', 'caudate'),
    artery: 'mca', supply: said('Shared. Lenticulostriate branches of the middle cerebral artery feed much of it, the anterior feeds the lower inner head, and the anterior choroidal feeds the tail.', 'deepArteries', 'caudate'), shared: 'aca',
  },
  putamen: {
    name: 'Putamen', group: 'deep',
    where: said('The outer shell of the lentiform nucleus, under the insula.', 'putamen', 'pallidum'),
    does: said('Learning and controlling movement, including the movements of speech.', 'putamen'),
    damage: said('In Parkinson disease it loses its supply of dopamine from the midbrain. It is the most common site of bleeding from high blood pressure.', 'nigra', 'hemorrhage'),
    artery: 'mca', supply: said('Lenticulostriate branches of the middle cerebral artery.', 'mca', 'mcaStroke'),
  },
  pallidum: {
    name: 'Globus Pallidus', group: 'deep',
    where: said('Just inside the putamen.', 'cns', 'pallidum'),
    does: said('The way out of the basal ganglia. It holds movements back or lets them go.', 'pallidum', 'basalGanglia'),
    damage: said('Problems with both movement and thinking.', 'pallidum'),
    artery: 'mca', supply: said('Deep branches of the middle cerebral artery. The anterior choroidal feeds the inner part.', 'mca', 'amygdalaSupply'),
  },
  accumbens: {
    name: 'Nucleus Accumbens', group: 'deep',
    where: said('Low and forward, where the caudate and putamen meet.', 'data'),
    does: said('Lights up when you expect a reward.', 'reward'),
    damage: said('It is central to how addictive drugs work.', 'addiction'),
    artery: null, supply: null,
  },
  basalForebrain: {
    name: 'Basal Forebrain', group: 'deep',
    where: said('At the base of the brain, under the front of the basal ganglia.', 'data'),
    does: said('The main source of acetylcholine for the cortex, which may sharpen attention.', 'cns'),
    damage: said('Neurons are lost here in Alzheimer\u2019s disease.', 'cns'),
    artery: null, supply: null,
  },
  ventralDiencephalon: {
    name: 'Ventral Diencephalon', nick: 'Hypothalamus And Neighbors', group: 'deep',
    where: said('Under the thalamus. The map lumps several small parts here: hypothalamus, subthalamic nucleus, red nucleus, substantia nigra and the visual and hearing relays.', 'ventralDc'),
    does: said('The hypothalamus runs hormones and automatic body functions. The substantia nigra sends dopamine to the movement system.', 'hypothalamus', 'cns', 'nigra'),
    damage: said('Losing dopamine neurons in the substantia nigra leads to the movement problems of Parkinson disease. A subthalamic stroke causes wild flinging of the opposite limbs (hemiballismus).', 'nigra', 'hemiballismus'),
    artery: null, supply: said('Small branches from the circle of Willis feed the hypothalamus.', 'hypothalamus'),
  },
  opticChiasm: {
    name: 'Optic Chiasm', group: 'deep',
    where: said('At the base of the brain, about 1 cm above the pituitary gland.', 'chiasm'),
    does: said('Where half the fibers from each eye cross, so each side of the brain gets the opposite half of the view.', 'chiasm', 'hemianopsia'),
    damage: said('Pressure here, often from a tumor, takes the outer half of the view in both eyes.', 'bitemporal'),
    artery: null, supply: null,
  },
  whiteMatter: {
    name: 'White Matter', group: 'deep',
    where: said('Everything between the cortex and the deep gray masses.', 'cns', 'data'),
    does: said('The wiring: nerve fibers in fatty sheaths. The corpus callosum joins the two halves.', 'lateralTract', 'cns'),
    damage: said('With the corpus callosum cut, people struggle to put into words what the right half has sensed. A small stroke in the internal capsule can weaken the opposite face, arm and leg, with no language or vision loss.', 'cns', 'ischemic', 'capsule'),
    artery: null, supply: null,
  },

  // --------------------------------------------------------------- hindbrain
  brainstem: {
    name: 'Brainstem', group: 'hind',
    where: said('Midbrain, pons and medulla, top to bottom, joining the brain to the spinal cord.', 'brainstem'),
    does: said('Breathing, heart rate, blood pressure, sleep and staying conscious. Ten of the twelve pairs of cranial nerves start here.', 'brainstem'),
    damage: said('Even a small stroke can be grave. A typical sign is one side of the face and the opposite side of the body. Lateral medulla: pain and temperature are lost on the same side of the face and the opposite side of the body, with trouble swallowing and a drooping eyelid. A blocked basilar artery can leave a person awake but able to move only the eyes.', 'brainstemStroke', 'lateralMedulla', 'ischemic', 'lockedIn'),
    artery: 'vb', supply: said('Branches of the vertebral and basilar arteries, with the posterior cerebral at the top.', 'brainstemStroke'),
  },
  cerebellum: {
    name: 'Cerebellum', group: 'hind',
    where: said('Under the occipital lobes, behind the brainstem.', 'occipital', 'cns'),
    does: said('Times and smooths movement, and learns it. It cannot start one. Each half looks after its own side of the body.', 'cerebellum', 'balance'),
    damage: said('Clumsy reaching, a tremor that grows near the target, and a wide unsteady stance. Signs are on the same side as the damage.', 'balance'),
    artery: 'vb', supply: said('Three pairs: superior, anterior inferior and posterior inferior cerebellar arteries.', 'cerebellarArteries'),
  },
  vermis: {
    name: 'Cerebellar Vermis', group: 'hind',
    where: said('The strip down the middle of the cerebellum. The name means worm.', 'balance'),
    does: said('Adjusts posture and the trunk, using balance, body and eye signals.', 'balance'),
    damage: said('Poor balance and posture. The trunk sways, even when sitting.', 'balance', 'trunkSway'),
    artery: 'vb', supply: said('The cerebellar arteries, from the vertebral and basilar system.', 'cerebellarArteries'),
  },

  // ------------------------------------------------------------------ fluid
  lateralVentricle: {
    name: 'Lateral Ventricle', group: 'fluid',
    where: said('One deep in each hemisphere, curved like a C.', 'fluid'),
    does: said('Filled with cerebrospinal fluid, which cushions the brain.', 'ventricles'),
    damage: said('Fluid that cannot drain builds up: hydrocephalus. Untreated, sudden cases can be fatal.', 'hydrocephalus'),
    artery: null, supply: null,
  },
  thirdVentricle: {
    name: 'Third Ventricle', group: 'fluid',
    where: said('A thin slot between the two thalami.', 'cns'),
    does: said('Carries fluid from the lateral ventricles toward the fourth.', 'fluid'),
    damage: said('A blockage in the system backs fluid up behind it.', 'hydrocephalus'),
    artery: null, supply: null,
  },
  fourthVentricle: {
    name: 'Fourth Ventricle', group: 'fluid',
    where: said('Between the brainstem and the cerebellum.', 'fluid'),
    does: said('The last chamber before fluid leaves to bathe the outside of the brain.', 'fluid'),
    damage: said('A blockage in the system backs fluid up behind it.', 'hydrocephalus'),
    artery: null, supply: null,
  },
};

/** Words people type for a part that its own name does not hold. */
export const ALSO = {
  superiorFrontal: 'supplementary motor area sma', rostralMiddleFrontal: 'dorsolateral prefrontal cortex dlpfc', caudalMiddleFrontal: 'frontal eye field fef premotor',
  parsOpercularis: 'broca inferior frontal gyrus', parsTriangularis: 'broca inferior frontal gyrus', parsOrbitalis: 'inferior frontal gyrus',
  precentral: 'primary motor cortex m1', postcentral: 'primary somatosensory touch cortex s1', paracentral: 'leg motor cortex',
  inferiorParietal: 'inferior parietal lobule', supramarginal: 'inferior parietal lobule', superiorTemporal: 'wernicke', transverseTemporal: 'heschl primary auditory hearing cortex a1',
  fusiform: 'face area', entorhinal: 'memory', pericalcarine: 'primary visual cortex v1 striate calcarine', hippocampus: 'memory', amygdala: 'fear',
  insula: 'insular cortex', caudate: 'basal ganglia striatum', putamen: 'basal ganglia striatum lentiform', pallidum: 'pallidum basal ganglia lentiform', accumbens: 'basal ganglia reward',
  ventralDiencephalon: 'subthalamic nucleus red nucleus substantia nigra hypothalamus geniculate', whiteMatter: 'internal capsule corpus callosum', brainstem: 'midbrain pons medulla', cerebellum: 'cerebellar hemisphere',
  lateralVentricle: 'csf', thirdVentricle: 'csf', fourthVentricle: 'csf',
};
