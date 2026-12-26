// Everyday acts, as a few stops in order. Real brains run these in parallel, over networks, with
// signals going both ways.

const said = (text, ...from) => ({ text, from });
const stop = (part, side, title, text, from) => ({ part, side, title, text, from });

export const TASKS = [
  {
    id: 'hand', name: 'Move Your Right Hand', plain: said('The left half of the brain moves the right half of the body.', 'motor', 'lateralTract'),
    stops: [
      stop('caudalMiddleFrontal', 'left', 'Pick A Plan', 'Premotor cortex chooses the movement.', ['motor']),
      stop('putamen', 'left', 'Open The Gate', 'The basal ganglia let this action through and hold others back.', ['basalGanglia']),
      stop('precentral', 'left', 'Send The Order', 'The hand area of the motor strip fires.', ['motor', 'lateralTract']),
      stop('brainstem', 'mid', 'Cross Over', 'Most of the fibers switch sides low in the brainstem, in the medulla.', ['corticospinal', 'medulla']),
      stop('cerebellum', 'right', 'Smooth It Out', 'The cerebellum corrects timing. It works for its own side, so this is the right half.', ['balance', 'cerebellum']),
      stop('postcentral', 'left', 'Feel It Happen', 'Touch and position come back, crossing over again.', ['touch', 'cns']),
    ],
  },
  {
    id: 'touch', name: 'Feel A Tap On Your Left Hand', plain: said('Touch crosses over too, before it reaches the cortex.', 'touch'),
    stops: [
      stop('brainstem', 'mid', 'Cross Over', 'Fine touch climbs the spinal cord on its own side, then crosses in the medulla. Pain and temperature cross in the spinal cord instead.', ['touch']),
      stop('thalamus', 'right', 'Relay', 'The signal stops in the thalamus.', ['cns', 'thalamus']),
      stop('postcentral', 'right', 'Feel It', 'The touch strip on the right works out where and what.', ['cns', 'touch']),
    ],
  },
  {
    id: 'left', name: 'See What Is On Your Left', plain: said('Each half of the brain sees the opposite half of the view, through both eyes.', 'visualCortex', 'hemianopsia'),
    stops: [
      stop('opticChiasm', 'mid', 'Sort The Halves', 'Half the fibers from each eye cross here, so the left of the view goes to the right.', ['chiasm', 'hemianopsia']),
      stop('ventralDiencephalon', 'right', 'Relay', 'The signal stops at the lateral geniculate, a small part of the thalamus. This map files it with the parts just below.', ['visualCortex', 'ventralDc']),
      stop('pericalcarine', 'right', 'First Sight', 'Primary visual cortex receives it.', ['visualCortex']),
      stop('lateralOccipital', 'right', 'Make Objects', 'Nearby areas help you recognize objects and scenes.', ['scenes', 'vision']),
    ],
  },
  {
    id: 'listen', name: 'Understand Speech', plain: said('Both sides hear. Language leans left in most people.', 'hearing', 'handedness'),
    stops: [
      stop('transverseTemporal', 'both', 'Hear It', 'Primary hearing cortex sorts the pitches.', ['hearing']),
      stop('superiorTemporal', 'left', 'Know The Words', 'Wernicke area, at the back of this ridge, is the classic hub for turning sound into language.', ['wernicke', 'wernickeDebate']),
      stop('middleTemporal', 'left', 'Find The Meaning', 'The back of this ridge helps pick the sense that fits.', ['semantic']),
    ],
  },
  {
    id: 'say', name: 'Say A Word', plain: said('The classic route from meaning to mouth. Newer models add a second path.', 'wernickeAphasia', 'conduction'),
    stops: [
      stop('superiorTemporal', 'left', 'Choose The Word', 'In the classic model, the word starts in Wernicke area.', ['wernickeAphasia']),
      stop('supramarginal', 'left', 'Line Up The Sounds', 'The path along the top handles the sounds of words.', ['conduction', 'supramarginal']),
      stop('parsOpercularis', 'left', 'Build The Speech', 'Broca area turns it into speech. Its front half is the ridge just ahead.', ['broca', 'wernickeAphasia']),
      stop('precentral', 'both', 'Move The Mouth', 'The face area, at the low end of the motor strip, moves the lips and tongue.', ['motor']),
    ],
  },
  {
    id: 'read', name: 'Read A Word', plain: said('Reading borrows a patch of vision near the one for faces.', 'words'),
    stops: [
      stop('pericalcarine', 'both', 'See The Marks', 'Primary visual cortex picks up the lines.', ['visualCortex']),
      stop('fusiform', 'left', 'Spot The Word', 'The visual word form area, on the left underside, knows them as writing.', ['words']),
      stop('inferiorParietal', 'left', 'Link It Up', 'The angular gyrus takes part in working with words.', ['angular']),
      stop('superiorTemporal', 'left', 'Understand It', 'In the classic account, Wernicke area handles written words as well as spoken.', ['wernicke']),
    ],
  },
  {
    id: 'face', name: 'Read A Face', plain: said('Seeing a face and spotting fear in it lean on different areas.', 'faces', 'fear'),
    stops: [
      stop('pericalcarine', 'both', 'See It', 'The image reaches primary visual cortex.', ['visualCortex']),
      stop('fusiform', 'both', 'Know It Is A Face', 'The fusiform face area plays a key part in seeing faces.', ['faces']),
      stop('amygdala', 'both', 'Check The Eyes', 'The amygdala pulls attention to the eyes and flags fear.', ['fear']),
      stop('lateralOrbitofrontal', 'both', 'Read The Room', 'Orbitofrontal cortex helps judge the social meaning.', ['frontalSyndrome']),
    ],
  },
  {
    id: 'park', name: 'Remember Where You Parked', plain: said('Memory for events and finding your way share a network.', 'retrosplenial'),
    stops: [
      stop('parahippocampal', 'both', 'Know The Place', 'It responds to scenes, and may tie the car to its surroundings.', ['scenes', 'parahippocampal']),
      stop('hippocampus', 'both', 'Store And Recall', 'The hippocampus makes the event last.', ['memory', 'taxi']),
      stop('isthmusCingulate', 'both', 'Get Your Bearings', 'Retrosplenial cortex works on finding your way.', ['retrosplenial']),
      stop('precuneus', 'both', 'Picture It', 'The precuneus helps you see the spot in your mind.', ['precuneus']),
    ],
  },
  {
    id: 'balance', name: 'Keep Your Balance', plain: said('The inner ear, the eyes and the body all report in.', 'balance'),
    stops: [
      stop('brainstem', 'mid', 'Take The Reports', 'Balance signals from the inner ear reach nuclei in the brainstem.', ['balance']),
      stop('vermis', 'mid', 'Adjust The Trunk', 'The middle of the cerebellum corrects posture.', ['balance']),
      stop('cerebellum', 'both', 'Time The Muscles', 'The cerebellum sets the timing. Damage here leaves a wide, unsteady stance.', ['balance', 'cerebellum']),
    ],
  },
  {
    id: 'ball', name: 'Track A Moving Ball', plain: said('The \u201cwhere\u201d stream runs up and over the top.', 'vision'),
    stops: [
      stop('pericalcarine', 'both', 'See It', 'Primary visual cortex catches the ball.', ['visualCortex']),
      stop('superiorParietal', 'both', 'Follow The Path', 'The dorsal stream follows where it is and how it moves.', ['vision']),
      stop('caudalMiddleFrontal', 'both', 'Aim The Eyes', 'The frontal eye field, near here, helps steer your gaze.', ['eyeField']),
    ],
  },
  {
    id: 'hold', name: 'Hold Your Tongue', plain: said('Self control leans on the front of the brain.', 'frontalSyndrome'),
    stops: [
      stop('rostralMiddleFrontal', 'both', 'Keep The Goal In Mind', 'The dorsolateral prefrontal cortex holds the plan.', ['frontalSyndrome']),
      stop('caudalAnteriorCingulate', 'both', 'Notice The Slip', 'The anterior cingulate watches for mistakes.', ['frontalSyndrome']),
      stop('lateralOrbitofrontal', 'both', 'Stop The Impulse', 'Orbitofrontal cortex reins it in.', ['frontalSyndrome']),
    ],
  },
  {
    id: 'reward', name: 'Look Forward To Dessert', plain: said('Your reward system wakes up before the first bite.', 'reward'),
    stops: [
      stop('accumbens', 'both', 'Expect A Reward', 'The nucleus accumbens lights up as you wait.', ['reward']),
      stop('caudate', 'both', 'Get Motivated', 'The caudate takes part in motivation.', ['caudate', 'reward']),
      stop('medialOrbitofrontal', 'both', 'Weigh It', 'Orbitofrontal cortex helps decide if it is worth it.', ['frontalSyndrome']),
    ],
  },
];
