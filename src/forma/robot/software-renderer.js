// Canvas fallback for computers with WebGL disabled. Reuses the same articulated mesh.
window.flatF01 = function (mount) {
  const T = THREE,
    cv = document.createElement('canvas'),
    ctx = cv.getContext('2d');
  mount.append(cv);
  let width, height, image, zbuf, rgba;
  const f = createF01(T),
    pieces = [],
    view = new T.Matrix4(),
    rot = new T.Matrix4();
  f.root.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry,
      material = o.material,
      c = material.color.clone().convertLinearToSRGB();
    const p = g.attributes.position.array,
      n = g.attributes.normal.array;
    const ids = g.index ? g.index.array : Uint32Array.from({ length: p.length / 3 }, (_, i) => i);
    pieces.push({
      o,
      p,
      n,
      ids,
      a: new Float32Array(p.length * 2),
      r: c.r * 255,
      g: c.g * 255,
      b: c.b * 255,
      gloss: material.roughness < 0.14
    });
  });
  function resize(w, h) {
    const scale = Math.min(1.35, 800 / Math.max(w, h));
    cv.width = width = Math.round(w * scale);
    cv.height = height = Math.round(h * scale);
    image = ctx.createImageData(width, height);
    rgba = image.data;
    zbuf = new Float32Array(width * height);
  }
  function renderPiece(obj, span, cy) {
    const { o, p, n, ids, a, r, g, b, gloss } = obj;
    if (!o.visible) return;
    const m = view.multiplyMatrices(rot, o.matrixWorld).elements;
    const f = height / span,
      inv = 1 / Math.max(1e-10, Math.hypot(m[0], m[1], m[2]));
    for (let i = 0, j = 0; i < p.length; i += 3, j += 6) {
      let x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      let wx = m[0] * x + m[4] * y + m[8] * z + m[12],
        wy = m[1] * x + m[5] * y + m[9] * z + m[13],
        wz = m[2] * x + m[6] * y + m[10] * z + m[14];
      let factor = f / (1 - (0.49 * wz) / span);
      a[j] = wx * factor + width * 0.5;
      a[j + 1] = height / 2 - (wy - cy) * factor;
      a[j + 2] = wz;
      x = n[i];
      y = n[i + 1];
      z = n[i + 2];
      const u = (m[0] * x + m[4] * y + m[8] * z) * inv,
        v = (m[1] * x + m[5] * y + m[9] * z) * inv,
        w = (m[2] * x + m[6] * y + m[10] * z) * inv;
      const light = 0.59 + 0.46 * Math.max(0, -0.45 * u + 0.65 * v + 0.58 * w) + 0.13 * (1 - w * w);
      const high = Math.max(0, -0.3 * u + 0.4 * v + 0.866 * w);
      const shine = gloss
        ? Math.max(0, 1 - Math.abs(2 * u * w + 0.52) * 9) * 63 +
          Math.max(0, 1 - Math.abs(2 * v * w - 0.6) * 9) * 86 +
          5
        : Math.pow(high, 28) * 56 + Math.pow(1 - Math.abs(w), 5) * 65;
      const shade = gloss && b > r ? 0.3 : light;
      a[j + 3] = r * shade + shine;
      a[j + 4] = g * shade + shine;
      a[j + 5] = b * shade + shine;
    }
    for (let i = 0; i < ids.length; i += 3) {
      const A = ids[i] * 6,
        B = ids[i + 1] * 6,
        C = ids[i + 2] * 6;
      const x = a[A],
        y = a[A + 1],
        bx = a[B],
        by = a[B + 1],
        cx = a[C],
        cy = a[C + 1];
      const d = bx - x,
        e = by - y,
        k = cx - x,
        l = cy - y,
        area = d * l - k * e;
      if (Math.abs(area) < 0.02) continue;
      const x1 = Math.max(0, Math.ceil(Math.min(x, bx, cx))),
        x2 = Math.min(width - 1, Math.max(x, bx, cx));
      const y1 = Math.max(0, Math.ceil(Math.min(y, by, cy))),
        y2 = Math.min(height - 1, Math.max(y, by, cy));
      const iv = 1 / area;
      for (let yy = y1; yy <= y2; yy++) {
        for (let xx = x1; xx <= x2; xx++) {
          const u = ((xx - x) * l - (yy - y) * k) * iv,
            v = ((yy - y) * d - (xx - x) * e) * iv,
            t = 1 - u - v;
          if (u < 0 || v < 0 || t < 0) continue;
          const zz = t * a[A + 2] + u * a[B + 2] + v * a[C + 2],
            at = yy * width + xx;
          if (zz <= zbuf[at]) continue;
          zbuf[at] = zz;
          const n = at * 4;
          rgba[n] = t * a[A + 3] + u * a[B + 3] + v * a[C + 3];
          rgba[n + 1] = t * a[A + 4] + u * a[B + 4] + v * a[C + 4];
          rgba[n + 2] = t * a[A + 5] + u * a[B + 5] + v * a[C + 5];
          rgba[n + 3] = 255;
        }
      }
    }
  }
  function paint(s) {
    if (!image) return;
    const compact = mount.clientHeight < 550;
    const span0 = Math.max(compact ? 1.15 : 0.95, ((0.83 + 0.47 * (s.wave + s.waveL)) * height) / width);
    const span = span0 * (1 - s.far) + (compact ? 2.57 : 2.31) * s.far;
    const cy = (1.72 - span0 * (compact ? 0.28 : 0.335)) * (1 - s.far) + s.far * (compact ? 1 : 0.91);
    f.root.rotation.y = s.angle;
    f.pose(s);
    f.root.updateMatrixWorld(true);
    rot.makeRotationX(s.elevation);
    rot.setPosition(0, cy * (1 - Math.cos(s.elevation)), -cy * Math.sin(s.elevation));
    zbuf.fill(-100);
    rgba.fill(0);
    for (const p of pieces) renderPiece(p, span, cy);
    ctx.putImageData(image, 0, 0);
  }
  return { resize, paint };
};
