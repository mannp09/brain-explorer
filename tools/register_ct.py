"""Lines the Slicer sample CT up with the MNI152 T1 grid.

usage: python tools/register_ct.py CT.nrrd RORDEN_CT_TEMPLATE.nii T1.nii.gz LABELS.nii.gz OUT.nii.gz
needs: SimpleITK numpy scipy

One straight (affine) fit: move, turn, stretch and shear, nothing bent. It goes through the
Rorden CT template, which already sits in MNI space and looks like a CT, so the fit compares
like with like. A second straight fit then lines up the edge of the brain and the ventricles with
the region map itself. Values in the output are the scanner's own Hounsfield units.

Left and right come from the directions written in the NRRD file. Neither fit may mirror.
"""
import sys

import numpy as np
import SimpleITK as sitk
from scipy import ndimage as nd

ct_file, template_file, t1_file, labels_file, out_file = sys.argv[1:6]
ct = sitk.Clamp(sitk.Cast(sitk.ReadImage(ct_file), sitk.sitkFloat32), sitk.sitkFloat32, -1000, 2000)
template = sitk.ReadImage(template_file, sitk.sitkFloat32)
# The template stores stretched values. Undo its published stretch, for this fit only.
a = sitk.GetArrayFromImage(template)
a = np.where(a < 900, a - 1000, np.where(a < 3100, (a - 900) / 11 - 100, a - 3000)).astype(np.float32)
fixed = sitk.GetImageFromArray(a)
fixed.CopyInformation(template)
fixed, moving = (sitk.Clamp(image, sitk.sitkFloat32, -200, 600) for image in (fixed, ct))


def fit(start, rounds, shrink, blur):
    method = sitk.ImageRegistrationMethod()
    method.SetMetricAsMattesMutualInformation(48)
    method.SetMetricSamplingStrategy(method.REGULAR)
    method.SetMetricSamplingPercentage(0.2)
    method.SetInterpolator(sitk.sitkLinear)
    method.SetOptimizerAsRegularStepGradientDescent(1.0, 1e-4, rounds)
    method.SetOptimizerScalesFromPhysicalShift()
    method.SetShrinkFactorsPerLevel(shrink)
    method.SetSmoothingSigmasPerLevel(blur)
    method.SmoothingSigmasAreSpecifiedInPhysicalUnitsOn()
    method.SetInitialTransform(start, False)
    done = method.Execute(fixed, moving)
    return done.GetNthTransform(0) if done.GetName() == 'CompositeTransform' else done


centered = sitk.CenteredTransformInitializerFilter.GEOMETRY
rigid = sitk.Euler3DTransform(fit(sitk.Euler3DTransform(sitk.CenteredTransformInitializer(fixed, moving, sitk.Euler3DTransform(), centered)), 150, [4, 2], [4, 2]))
affine = sitk.AffineTransform(3)
affine.SetMatrix(rigid.GetMatrix())
affine.SetCenter(rigid.GetCenter())
affine.SetTranslation(rigid.GetTranslation())
affine = sitk.AffineTransform(fit(affine, 200, [4, 2, 1], [4, 2, 0]))

# Second fit. Brain is 1, fluid in the lateral ventricles 0, everything outside 0, in both pictures.
grid = sitk.ReadImage(t1_file, sitk.sitkFloat32)
labels = sitk.GetArrayFromImage(sitk.ReadImage(labels_file)).astype(int)
folded = np.where(labels > 51, labels - 51, labels)
vents = np.isin(folded, [5, 41])
pad = 6
filled = nd.binary_fill_holes(nd.binary_closing(np.pad(labels > 0, pad), iterations=4))[(slice(pad, -pad),) * 3]
hu = nd.gaussian_filter(sitk.GetArrayFromImage(sitk.Resample(ct, grid, affine, sitk.sitkLinear, -1000)), 0.8)
core = nd.binary_erosion((hu > 22) & (hu < 80), iterations=2)
parts, _ = nd.label(core)
core = nd.binary_dilation(parts == np.argmax(np.bincount(parts.ravel())[1:]) + 1, iterations=2)
core = np.array([nd.binary_fill_holes(s) for s in nd.binary_closing(core, iterations=4)])
wet = core & (hu < 18) & nd.binary_dilation(vents, iterations=10)


def picture(brain, fluid):
    image = sitk.GetImageFromArray(nd.gaussian_filter((brain & ~fluid).astype(np.float32), 1.5))
    image.CopyInformation(grid)
    return image


# Judge the fit above the base of the skull, where both pictures show the whole brain.
height = grid.GetOrigin()[2] + np.arange(labels.shape[0]) * grid.GetSpacing()[2]
where = sitk.GetImageFromArray(np.broadcast_to((height > -20)[:, None, None], labels.shape).astype(np.uint8).copy())
where.CopyInformation(grid)
method = sitk.ImageRegistrationMethod()
method.SetMetricAsMeanSquares()
method.SetMetricFixedMask(where)
method.SetMetricSamplingStrategy(method.REGULAR)
method.SetMetricSamplingPercentage(0.2)
method.SetInterpolator(sitk.sitkLinear)
method.SetOptimizerAsRegularStepGradientDescent(0.5, 1e-4, 300)
method.SetOptimizerScalesFromPhysicalShift()
nudge = sitk.AffineTransform(3)
nudge.SetCenter(grid.TransformContinuousIndexToPhysicalPoint([n / 2 for n in grid.GetSize()]))
method.SetInitialTransform(nudge, True)
method.Execute(picture(filled, vents), picture(core, wet))

turns = [np.array(t.GetMatrix()).reshape(3, 3) for t in (affine, nudge)]
assert all(np.linalg.det(t) > 0 for t in turns), 'a fit turned left into right'
print('stretch along the main directions', np.round(np.linalg.svd(turns[0] @ turns[1])[1], 3))
both = sitk.CompositeTransform([affine, nudge])
sitk.WriteImage(sitk.Resample(ct, grid, both, sitk.sitkLinear, -1000), out_file)
