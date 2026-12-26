"""Turns the CerebrA label map and the MNI152 T1 scan into the surfaces the page draws.

usage: python tools/build_meshes.py LABELS.nii.gz T1.nii.gz
needs: numpy scipy nibabel scikit-image fast-simplification

The template is symmetric, so only the right half and the parts on the midline are kept.
The page mirrors the right half to make the left one. Output is data/brain.bin.gz, with
data/brain.json describing it.
"""
import gzip, json, sys
from pathlib import Path

import fast_simplification
import nibabel as nib
import numpy as np
from scipy import ndimage as nd
from skimage.measure import marching_cubes

OUT = Path(__file__).resolve().parent.parent / 'data'
labels_file, t1_file = sys.argv[1:3]
image = nib.load(labels_file)
labels = np.asanyarray(image.dataobj).astype(int)
t1 = nib.load(t1_file).get_fdata().astype(np.float32)
origin = image.affine[:3, 3]
assert np.allclose(image.affine[:3, :3], np.eye(3)), 'one millimeter, x to the right, y forward, z up'

# In CerebrA 1 to 51 are on the right (x > 0) and the same part on the left is 51 higher.
right = np.where(labels > 51, labels - 51, labels)
x = np.arange(labels.shape[0]) + origin[0]
assert x[np.argwhere(labels == 48)[:, 0]].min() > 0 and x[np.argwhere(labels == 99)[:, 0]].max() < 0
match = (labels[::-1] == np.where(labels == 0, 0, np.where(labels > 51, labels - 51, labels + 51)))[labels > 0].mean()
print(f'left and right agree in {match:.1%} of labeled voxels')

CORTEX = {1: 'rostralMiddleFrontal', 3: 'inferiorTemporal', 6: 'pericalcarine', 7: 'lateralOrbitofrontal', 8: 'rostralAnteriorCingulate',
          9: 'superiorParietal', 10: 'inferiorParietal', 12: 'lingual', 13: 'postcentral', 14: 'transverseTemporal', 15: 'medialOrbitofrontal',
          16: 'paracentral', 18: 'parahippocampal', 22: 'parsTriangularis', 23: 'insula', 24: 'fusiform', 28: 'middleTemporal',
          30: 'caudalAnteriorCingulate', 31: 'precuneus', 32: 'parsOpercularis', 33: 'isthmusCingulate', 34: 'lateralOccipital', 35: 'precentral',
          36: 'entorhinal', 38: 'superiorFrontal', 42: 'caudalMiddleFrontal', 43: 'cuneus', 44: 'parsOrbitalis', 45: 'superiorTemporal',
          47: 'posteriorCingulate', 51: 'supramarginal'}
DEEP = {4: 'accumbens', 19: 'amygdala', 21: 'putamen', 25: 'basalForebrain', 26: 'ventralDiencephalon', 27: 'pallidum', 40: 'thalamus', 48: 'hippocampus', 49: 'caudate'}

half = x[:, None, None] >= -0.5
smooth = nd.gaussian_filter(t1, 0.55)
gradient = np.stack(np.gradient(nd.gaussian_filter(t1, 0.8)), -1)
pieces = []


def close(mask, reach):
    """Fill every gap narrower than twice `reach` voxels."""
    big = np.pad(mask, reach + 2)
    grown = nd.distance_transform_edt(~big) <= reach
    return (nd.distance_transform_edt(grown) > reach)[(slice(reach + 2, -reach - 2),) * 3]


def sample(volume, points):
    return nd.map_coordinates(volume, points.T, order=1, mode='nearest')


def taubin(v, f, rounds):
    """Smooth without shrinking."""
    a = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    a = np.unique(np.concatenate([a, a[:, ::-1]]), axis=0)
    count = np.bincount(a[:, 0], minlength=len(v))[:, None]
    for step in [0.5, -0.53] * rounds:
        total = np.stack([np.bincount(a[:, 0], v[a[:, 1], i], len(v)) for i in range(3)], -1)
        v = v + step * (total / np.maximum(count, 1) - v)
    return v


def normals_of(v, f):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    out = np.stack([np.bincount(f.ravel(), np.repeat(n[:, i], 3), len(v)) for i in range(3)], -1)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


def add(name, field, keep, rounds=2, outer=None, depth=None, mirrored=True):
    """A closed surface where `field` is zero. `keep` is the share of triangles left after thinning."""
    padded = np.pad(field, 1, constant_values=-3)
    v, f, _, _ = marching_cubes(padded, 0)
    f = f[:, ::-1]  # fields are positive inside
    v = taubin(v - 1, f, rounds).astype(np.float32)
    v, f = fast_simplification.simplify(v, f.astype(np.int32), target_reduction=1 - keep)
    n = normals_of(v, f)
    if (np.sum(np.cross(v[f[:, 0]], v[f[:, 1]]) * v[f[:, 2]]) < 0):
        f, n = f[:, ::-1], -n
    if outer is not None:
        # On the outside of the brain the scan itself knows the slope better than the thinned mesh.
        g = -np.stack([sample(gradient[..., i], v) for i in range(3)], -1)
        g /= np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
        w = np.clip(sample(outer, v), 0, 1)[:, None] * np.clip(np.sum(g * n, 1), 0, 1)[:, None]
        n = n * (1 - w * 0.75) + g * w * 0.75
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    shade = np.clip(sample(depth, v), 0, 25.5) if depth is not None else np.zeros(len(v))
    pieces.append({'name': name, 'mirrored': mirrored, 'v': v + origin, 'f': f, 'n': n, 'd': shade})
    print(f'{name}: {len(v)} points, {len(f)} triangles')


# ------------------------------------------------------------------ cortex
is_cortex = np.isin(right, list(CORTEX))
cerebral = np.isin(right, list(CORTEX) + list(DEEP) + [5, 29, 41])
wrapped = nd.binary_fill_holes(close(cerebral, 10))
white = wrapped & (right == 0) & (t1 > 77)
white = nd.binary_opening(white | is_cortex, iterations=1) & white
lab, count = nd.label(white)
white = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
depth = nd.distance_transform_edt(wrapped)

near = nd.binary_dilation(is_cortex, iterations=1)
pial = np.where(near | white, smooth - 52, -20) / 12  # about one per millimeter at the edge
index = nd.distance_transform_edt(~is_cortex, return_distances=False, return_indices=True)
owner = np.where(near, right[tuple(index)], 0)
ribbon = nd.gaussian_filter((near & ~white).astype(np.float32), 0.6)
for key, name in CORTEX.items():
    mine = (owner == key) & near & half
    box = nd.find_objects(mine.astype(np.uint8))[0]
    box = tuple(slice(max(0, s.start - 4), min(n, s.stop + 4)) for s, n in zip(box, labels.shape))
    a = nd.gaussian_filter(mine[box].astype(np.float32), 0.7)
    b = nd.gaussian_filter((near & ~mine)[box].astype(np.float32), 0.7)
    inner = (ribbon[box] - 0.45) * 2.5
    field = np.minimum(np.minimum(pial[box], (a - b) * 2.5 + 0.02), inner)
    field = np.where(half[box[0]], field, -3)
    # keep only the lumps that matter
    lumps, n = nd.label(field > 0)
    sizes = np.bincount(lumps.ravel())
    for i in range(1, n + 1):
        if sizes[i] < 0.04 * sizes[1:].max():
            field[lumps == i] = -0.5
    whole = np.full(labels.shape, -3, np.float32)
    whole[box] = field
    add(name, whole, 0.20, outer=np.clip(1.4 - pial, 0, 1), depth=depth)

# ------------------------------------------------------------ white matter
field = nd.gaussian_filter((white & half).astype(np.float32), 0.7) - 0.45
add('whiteMatter', np.where(half, field, -1), 0.12, depth=depth)

# -------------------------------------------------------------- deep parts
def blob(keys, sigma=0.8, whole=False):
    mask = np.isin(right, keys)
    return nd.gaussian_filter((mask if whole else mask & half).astype(np.float32), sigma) - 0.42

for key, name in DEEP.items():
    add(name, blob([key]), 0.35, rounds=4)
add('lateralVentricle', blob([41, 5]), 0.35, rounds=4)
add('thirdVentricle', blob([29], whole=True), 0.4, rounds=4, mirrored=False)
add('fourthVentricle', blob([37], whole=True), 0.4, rounds=4, mirrored=False)
add('opticChiasm', blob([17], 0.7, whole=True), 0.4, rounds=3, mirrored=False)
add('brainstem', blob([11], whole=True), 0.2, rounds=4, mirrored=False)

# -------------------------------------------------------------- cerebellum
hind = np.isin(right, [2, 20, 50, 39, 46])
closed = close(hind, 6)
deep_hind = nd.distance_transform_edt(closed)
folds = np.where(nd.binary_dilation(hind, iterations=1), smooth - 60, -20) / 10
folds = np.maximum(folds, np.where(deep_hind > 5, 1, -9))
vermis = np.isin(right, [2, 20, 50])
va = nd.gaussian_filter(vermis.astype(np.float32), 0.9)
vb = nd.gaussian_filter((hind & ~vermis).astype(np.float32), 0.9)
inside = nd.gaussian_filter(nd.binary_dilation(hind).astype(np.float32), 0.6) - 0.4
outer = np.clip(1.4 - folds, 0, 1)
add('cerebellum', np.where(half, np.minimum(np.minimum(folds, (vb - va) * 2.5), inside * 3), -3), 0.22, outer=outer, depth=deep_hind * 1.5)
add('vermis', np.minimum(np.minimum(folds, (va - vb) * 2.5 + 0.02), inside * 3), 0.22, outer=outer, depth=deep_hind * 1.5, mirrored=False)

# ------------------------------------------------------------------ writing
STEP = 0.005  # millimeters per count: 16 bits cover 327 mm
LOW = np.array([-100.0, -135.0, -80.0])
blocks, table, at = [], [], 0


def octahedral(n):
    n = np.where(np.abs(n).sum(1, keepdims=True) < 0.1, [[0, 0, 1]], n)
    n = n / np.abs(n).sum(1, keepdims=True)
    p = n[:, :2]
    flipped = (1 - np.abs(p[:, ::-1])) * np.where(p >= 0, 1, -1)
    p = np.where(n[:, 2:3] < 0, flipped, p)
    return np.round(p * 127).astype(np.int8)


def reorder(v, f):
    """Number the points in the order the triangles use them, so neighbors get close numbers."""
    f = f[np.lexsort((f.min(1),))]
    _, first = np.unique(f.ravel(), return_index=True)
    order = f.ravel()[np.sort(first)]
    back = np.empty(len(v), int)
    back[order] = np.arange(len(order))
    return order, back[f]


for piece in pieces:
    order = np.lexsort(np.round(piece['v'] / 6).T)  # neighbors in space first
    back = np.empty(len(order), int)
    back[order] = np.arange(len(order))
    f = back[piece['f']]
    order2, f = reorder(piece['v'][order], f)
    order = order[order2]
    v = np.round((piece['v'][order] - LOW) / STEP).astype(np.int64)
    assert v.min() >= 0 and v.max() < 65536 and len(v) < 65536, piece['name']
    delta = np.diff(v, axis=0, prepend=np.zeros((1, 3), int)).astype(np.uint16)
    turn = np.diff(f.ravel(), prepend=0).astype(np.uint16)
    parts = [delta.T.tobytes(), turn.tobytes(), octahedral(piece['n'][order]).T.tobytes(), np.round(piece['d'][order] * 10).astype(np.uint8).tobytes()]
    # High and low bytes apart: they compress far better that way.
    def split(raw):
        a = np.frombuffer(raw, np.uint8).reshape(-1, 2)
        return a.T.tobytes()
    raw = split(parts[0]) + split(parts[1]) + parts[2] + parts[3]
    middle = piece['v'].mean(0)
    table.append({'name': piece['name'], 'mirrored': piece['mirrored'], 'points': len(v), 'triangles': len(f), 'at': at, 'middle': np.round(middle, 1).tolist()})
    blocks.append(raw)
    at += len(raw)
packed = gzip.compress(b''.join(blocks), 9, mtime=0)
OUT.mkdir(exist_ok=True)
(OUT / 'brain.bin.gz').write_bytes(packed)
(OUT / 'brain.json').write_text(json.dumps({'step': STEP, 'low': LOW.tolist(), 'bytes': at, 'pieces': table}, separators=(',', ':')))
print(len(pieces), 'pieces', sum(len(p['f']) for p in pieces), 'triangles on one side', len(packed), 'bytes')
