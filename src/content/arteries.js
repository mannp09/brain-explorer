// Blood supply at the level of whole regions, and what a blocked artery tends to do.

const said = (text, ...from) => ({ text, from });

export const ARTERIES = {
  aca: {
    name: 'Anterior Cerebral Artery', short: 'Anterior', color: '#59d6a1',
    feeds: said('The inner face of the frontal and parietal lobes. A branch of the internal carotid.', 'acaStroke', 'arteries'),
    signs: [
      said('Weakness of the opposite leg, more than the arm.', 'acaSigns'),
      said('Little drive to move or speak, when the inner frontal lobe is hit.', 'frontalSyndrome'),
      said('Loss of bladder control can occur.', 'ischemic'),
    ],
    note: said('Uncommon: under 5% of strokes in most counts.', 'acaCount', 'acaStroke'),
  },
  mca: {
    name: 'Middle Cerebral Artery', short: 'Middle', color: '#ff7a70',
    feeds: said('The outer face of the frontal, parietal and temporal lobes, and the basal ganglia.', 'mca'),
    signs: [
      said('Weakness of the opposite side, face and arm more than leg, with numbness and loss of the opposite half of the view.', 'ischemic', 'motor', 'mca'),
      said('On the side for language, usually the left: trouble speaking or understanding.', 'stroke', 'wernickeAphasia'),
      said('Neglect: one side of the world, usually the left, goes unnoticed. Usually after damage on the right.', 'stroke', 'neglectSide', 'ischemic'),
    ],
    note: said('The artery most often involved in stroke. FAST was built around it.', 'mca', 'mcaStroke'),
  },
  pca: {
    name: 'Posterior Cerebral Artery', short: 'Posterior', color: '#6ea8ff',
    feeds: said('The occipital lobe, the underside of the temporal lobe, the hippocampus and the thalamus.', 'pcaStroke', 'pca'),
    signs: [
      said('Loss of the opposite half of the view, in both eyes. The center is sometimes spared.', 'vision', 'homonymous'),
      said('Memory can suffer.', 'ischemic'),
      said('FAST does not ask about sight, so this one can slip by.', 'fast', 'fastMisses'),
    ],
    note: said('In about seven of ten people both branch from the basilar artery.', 'pca'),
  },
  vb: {
    name: 'Vertebral And Basilar Arteries', short: 'Vertebrobasilar', color: '#ffca62',
    feeds: said('The brainstem and cerebellum.', 'willis', 'cerebellarArteries'),
    signs: [
      said('Crossed signs: one side of the face, the opposite side of the body.', 'brainstemStroke'),
      said('Clumsy movement and poor balance, when the cerebellum is hit.', 'balance'),
      said('Breathing, heart rhythm and consciousness are at risk.', 'brainstemStroke'),
    ],
    note: said('Even a small stroke here can be grave.', 'brainstemStroke'),
  },
};

export const FAST = {
  steps: [
    { letter: 'F', name: 'Face', text: 'Ask for a smile. Does one side droop?' },
    { letter: 'A', name: 'Arms', text: 'Raise both. Does one drift down?' },
    { letter: 'S', name: 'Speech', text: 'Repeat a phrase. Slurred or strange?' },
    { letter: 'T', name: 'Time', text: 'Any of these: call 911 right away.' },
  ],
  from: ['fast'],
  misses: said('In one study 11% of strokes and mini-strokes had none of these signs. Sudden trouble seeing, walking or keeping your balance, a numb or weak leg, or a severe headache also mean 911.', 'fastMisses', 'signs', 'fast'),
};
