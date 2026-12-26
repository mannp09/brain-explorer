// Which number in the label map is which part, and on which side.
// 1 to 51 sit on the patient's right. The same part on the left is 51 higher.

const RIGHT = {
  1: 'rostralMiddleFrontal', 2: 'vermis', 3: 'inferiorTemporal', 4: 'accumbens', 5: 'lateralVentricle', 6: 'pericalcarine',
  7: 'lateralOrbitofrontal', 8: 'rostralAnteriorCingulate', 9: 'superiorParietal', 10: 'inferiorParietal', 11: 'brainstem',
  12: 'lingual', 13: 'postcentral', 14: 'transverseTemporal', 15: 'medialOrbitofrontal', 16: 'paracentral', 17: 'opticChiasm',
  18: 'parahippocampal', 19: 'amygdala', 20: 'vermis', 21: 'putamen', 22: 'parsTriangularis', 23: 'insula', 24: 'fusiform',
  25: 'basalForebrain', 26: 'ventralDiencephalon', 27: 'pallidum', 28: 'middleTemporal', 29: 'thirdVentricle',
  30: 'caudalAnteriorCingulate', 31: 'precuneus', 32: 'parsOpercularis', 33: 'isthmusCingulate', 34: 'lateralOccipital',
  35: 'precentral', 36: 'entorhinal', 37: 'fourthVentricle', 38: 'superiorFrontal', 39: 'cerebellum', 40: 'thalamus',
  41: 'lateralVentricle', 42: 'caudalMiddleFrontal', 43: 'cuneus', 44: 'parsOrbitalis', 45: 'superiorTemporal', 46: 'cerebellum',
  47: 'posteriorCingulate', 48: 'hippocampus', 49: 'caudate', 50: 'vermis', 51: 'supramarginal',
};

const MIDLINE = new Set(['vermis', 'brainstem', 'opticChiasm', 'thirdVentricle', 'fourthVentricle']);
const NOTHING = null;

/** code in the label file to { part, side }, or null outside the named parts */
export const PARTS = Array.from({ length: 256 }, (_, code) => {
  if (code === 120) return { part: 'whiteMatter', side: 'right' };
  if (code === 121) return { part: 'whiteMatter', side: 'left' };
  const part = RIGHT[code > 51 ? code - 51 : code];
  if (!part || code > 102) return NOTHING;
  return { part, side: MIDLINE.has(part) ? 'mid' : code > 51 ? 'left' : 'right' };
});

export const isMidline = (part) => MIDLINE.has(part);
