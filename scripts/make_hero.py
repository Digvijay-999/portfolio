"""Turn a portrait photo into the hero's stippled 3D point cloud, saved as a DOTS v1 file.

Usage:
  python scripts/make_hero.py assets/source/dig-photo.jpg models/depth_anything_v2_vits.onnx public/shapes/hero.bin 24000

Needs: numpy, opencv-python, onnxruntime, rembg, pillow (see scripts/requirements.txt).
Depth model: depth_anything_v2_vits.onnx (Depth Anything V2 Small, Apache-2.0) from the
fabio-sim/Depth-Anything-ONNX GitHub releases (v2.0.0). Do not use the Base/Large/Giant checkpoints (CC-BY-NC).
"""
import sys
from pathlib import Path

import numpy as np, cv2, onnxruntime as ort
from rembg import remove, new_session
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dotsfile  # noqa: E402

PHOTO, DEPTH_MODEL, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
N = int(sys.argv[4]) if len(sys.argv) > 4 else 24000
rng = np.random.default_rng(7)

img = Image.open(PHOTO).convert("RGB")
W0, H0 = img.size
scale = min(1.0, 2600 / max(W0, H0))
img = img.resize((int(W0*scale), int(H0*scale)), Image.LANCZOS)
rgb = np.asarray(img)

# 1) person mask
sess = new_session("u2net_human_seg")
mask = np.asarray(remove(img, session=sess, only_mask=True)).astype(np.float32) / 255.0
mask = cv2.GaussianBlur(mask, (5, 5), 0)
ys, xs = np.where(mask > 0.5)
x0, x1, y0b, y1 = xs.min(), xs.max(), ys.min(), ys.max()
pad = 20
x0, y0b = max(0, x0 - pad), max(0, y0b - pad)
x1, y1 = min(rgb.shape[1] - 1, x1 + pad), min(rgb.shape[0] - 1, y1 + pad)
crop = rgb[y0b:y1, x0:x1]; m = mask[y0b:y1, x0:x1]
h, w = m.shape
print("crop", w, h)

# 2) depth (Depth Anything V2 Small, Apache-2.0), on a padded square
side = max(h, w)
sq = np.zeros((side, side, 3), np.uint8); oy, ox = (side - h) // 2, (side - w) // 2
sq[oy:oy+h, ox:ox+w] = crop
x = cv2.resize(sq, (518, 518), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
x = (x - np.array([0.485, 0.456, 0.406])) / np.array([0.229, 0.224, 0.225])
x = x.transpose(2, 0, 1)[None].astype(np.float32)
so = ort.InferenceSession(DEPTH_MODEL, providers=["CPUExecutionProvider"])
d = so.run(None, {so.get_inputs()[0].name: x})[0][0]
d = cv2.resize(d, (side, side), interpolation=cv2.INTER_CUBIC)[oy:oy+h, ox:ox+w]
d = cv2.GaussianBlur(d.astype(np.float32), (0, 0), 3)
inside = m > 0.5
lo, hi = np.percentile(d[inside], 2), np.percentile(d[inside], 98)
dn = np.clip((d - lo) / (hi - lo + 1e-6), 0, 1)          # 1 = closest

# 3) stipple weights: silhouette + light + edges
gray = cv2.cvtColor(crop, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
gray = cv2.createCLAHE(2.0, (8, 8)).apply((gray*255).astype(np.uint8)).astype(np.float32) / 255.0
ed = cv2.magnitude(cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3), cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3))
ed = np.clip(ed / (np.percentile(ed[inside], 98) + 1e-6), 0, 1)
wgt = (0.28 + 1.15 * gray**1.25 + 1.1 * ed) * np.clip((m - 0.5) * 2, 0, 1)
p = wgt.ravel() / wgt.sum()
idx = rng.choice(p.size, size=N, replace=True, p=p)
py, px = np.divmod(idx, w)
jx, jy = rng.random(N) - 0.5, rng.random(N) - 0.5
X = (px + jx - w / 2) / (h / 2)            # height spans [-1, 1]
Y = -(py + jy - h / 2) / (h / 2)
Z = (dn[py, px] - 0.5) * 0.55              # depth relief
L = np.clip(0.25 + 0.75 * gray[py, px] + 0.3 * ed[py, px], 0, 1)

q = np.stack([X, Y, Z], 1)
dotsfile.write(OUT, q, L)
print("points", N, "x range", X.min(), X.max(), "z range", Z.min(), Z.max(), "->", OUT)
cv2.imwrite(str(OUT) + ".mask.png", (m*255).astype(np.uint8)); cv2.imwrite(str(OUT) + ".depth.png", (dn*255*inside).astype(np.uint8))
