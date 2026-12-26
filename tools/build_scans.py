"""Packs the T1, the CT and the label map into files a browser can open.

usage: python tools/build_scans.py LABELS.nii.gz T1.nii.gz CT_ON_T1_GRID.nii.gz
needs: numpy scipy nibabel pillow (run register_ct.py first)

data/t1.webp and data/ct.webp hold every axial slice as one sheet of tiles, bottom slice first.
In a tile the patient's right is on the left and the front is at the top, as a radiologist sees it.
data/labels.bin.gz is one byte per voxel in the same order. data/scans.json describes the three.

The CT is one real head. Everything more than 12 mm from the brain is cut away here, face, nose,
eyes and ears included, so the file that ships cannot show who it was.
"""
import gzip, io, json, sys
from pathlib import Path

import nibabel as nib
import numpy as np
from PIL import Image
from scipy import ndimage as nd

OUT = Path(__file__).resolve().parent.parent / 'data'
labels_nii, t1_nii, ct_nii = (nib.load(f) for f in sys.argv[1:4])
labels = np.asanyarray(labels_nii.dataobj).astype(np.uint8)
t1 = t1_nii.get_fdata().astype(np.float32)
ct = ct_nii.get_fdata().astype(np.float32)
assert labels.shape == t1.shape == ct.shape
origin = labels_nii.affine[:3, 3]
for image in (labels_nii, t1_nii):
    assert np.allclose(image.affine[:3, :3], np.eye(3)) and np.allclose(image.affine[:3, 3], origin)
# SimpleITK writes x and y pointing the other way. Turn that file to match.
for axis in range(3):
    if ct_nii.affine[axis, axis] < 0:
        ct = np.flip(ct, axis)

# Give the unlabeled inside of the brain two codes: 120 white matter on the right, 121 on the left, 122 the rest.
def close(mask, reach):
    big = np.pad(mask, reach + 2)
    grown = nd.distance_transform_edt(~big) <= reach
    return (nd.distance_transform_edt(grown) > reach)[(slice(reach + 2, -reach - 2),) * 3]

folded = np.where(labels > 51, labels - 51, labels)
hind = np.isin(folded, [2, 11, 20, 37, 39, 46, 50])
inside = nd.binary_fill_holes(close(labels > 0, 9))
cerebral = nd.binary_fill_holes(close((labels > 0) & ~hind, 9)) & ~hind
white = cerebral & (labels == 0) & (t1 > 77)
lab, _ = nd.label(white)
white = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1
x = np.arange(labels.shape[0])[:, None, None] + origin[0]
codes = np.where((labels == 0) & inside & (t1 > 45), 122, labels)
codes = np.where(white, np.where(x >= 0, 120, 121), codes).astype(np.uint8)

# Trim the grid to the brain and the skull around it.
found = nd.find_objects((codes > 0).astype(np.uint8))[0]
box = tuple(slice(max(0, s.start - 12), min(n, s.stop + 12)) for s, n in zip(found, codes.shape))
print('kept', box)
size = [s.stop - s.start for s in box]
low = [float(origin[i] + box[i].start) for i in range(3)]
assert (codes > 0).sum() == (codes[box] > 0).sum()

# Hounsfield units to one byte: fine steps where brain, blood and fluid sit, coarse ones for bone and air.
HU = [[0, -1000], [10, -200], [30, -20], [190, 140], [255, 2000]]
def pack_ct(hu):
    return np.interp(hu, [h for _, h in HU], [c for c, _ in HU])
far = nd.distance_transform_edt(~(labels > 0) & ~inside)
ct = np.where(far <= 12, ct, -1000)
assert ct[far > 12].max() == -1000

COLUMNS = 14
def sheet(volume, name, quality):
    w, h, n = size
    rows = -(-n // COLUMNS)
    page = np.zeros((rows * h, COLUMNS * w), np.uint8)
    for z in range(n):
        tile = volume[box][:, :, z][::-1, ::-1].T
        r, c = divmod(z, COLUMNS)
        page[r * h:(r + 1) * h, c * w:(c + 1) * w] = tile
    buffer = io.BytesIO()
    Image.fromarray(page).save(buffer, 'WEBP', quality=quality, method=6)
    (OUT / name).write_bytes(buffer.getvalue())
    back = np.asarray(Image.open(buffer).convert('L')).astype(int)
    print(name, page.shape, len(buffer.getvalue()), 'bytes, typical error', np.abs(back - page)[page > 30].mean().round(2), 'worst 1%', np.percentile(np.abs(back - page)[page > 30], 99))

OUT.mkdir(exist_ok=True)
sheet(np.clip(np.round(t1 * 2.4), 0, 255).astype(np.uint8), 't1.webp', 82)
sheet(np.clip(np.round(pack_ct(ct)), 0, 255).astype(np.uint8), 'ct.webp', 86)
raw = codes[box][::-1, ::-1].transpose(2, 1, 0).tobytes()
packed = gzip.compress(raw, 9, mtime=0)
(OUT / 'labels.bin.gz').write_bytes(packed)
print('labels', len(packed), 'bytes')
(OUT / 'scans.json').write_text(json.dumps({'size': size, 'low': low, 'columns': COLUMNS, 'hu': HU}, separators=(',', ':')))
