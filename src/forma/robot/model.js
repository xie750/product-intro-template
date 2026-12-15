// F-01 articulated shell. Dimensions are in millimetres until the final root transform.
window.createF01 = function (T) {
  const V = T.Vector3,
    PI = Math.PI,
    TAU = PI * 2,
    sin = Math.sin,
    cos = Math.cos,
    min = Math.min,
    max = Math.max;
  // A photographic light tent with high contrast strip-box reflections.
  function lightTent() {
    const faces = [],
      sz = 128;
    for (let f = 0; f < 6; f++) {
      const c = document.createElement('canvas');
      c.width = c.height = sz;
      const g = c.getContext('2d'),
        d = g.createImageData(sz, sz);
      for (let y = 0; y < sz; y++)
        for (let x = 0; x < sz; x++) {
          let a = ((x + 0.5) * 2) / sz - 1,
            b = ((y + 0.5) * 2) / sz - 1;
          let [u, v, w] = [
            [1, -b, -a],
            [-1, -b, a],
            [a, 1, b],
            [a, -1, -b],
            [a, -b, 1],
            [-a, -b, -1]
          ][f];
          const k = 1 / Math.hypot(u, v, w);
          u *= k;
          v *= k;
          w *= k;
          const beam = (a, b, p = 12) => 1 / (1 + Math.pow(a, p) + Math.pow(b, p));
          let L = 17 + 67 * max(0, v) + max(0, -v) * 66 + 14 * max(0, w);
          L += 235 * beam((u - 0.43) / 0.21, (v - 0.51) / 0.45) * max(0, min(1, w * 5));
          L += 126 * beam((u + 0.61) / 0.094, (v - 0.12) / 0.71) * max(0, min(1, w * 5));
          L += 180 * beam((v - 0.81) / 0.05, (u + 0.06) / 0.74) * max(0, min(1, w * 5));
          L += 233 * beam((v - 0.46) / 0.51, (w + 0.53) / 0.14);
          let i = (y * sz + x) * 4;
          d.data[i] = L * 0.96;
          d.data[i + 1] = L * 0.98;
          d.data[i + 2] = L * 1.035;
          d.data[i + 3] = 255;
        }
      g.putImageData(d, 0, 0);
      faces.push(c);
    }
    const env = new T.CubeTexture(faces);
    env.colorSpace = T.SRGBColorSpace;
    env.needsUpdate = true;
    return env;
  }
  const env = lightTent();
  function mat(color, metalness, roughness, envMapIntensity = 1, extra = {}) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      envMap: env,
      envMapIntensity,
      ...extra
    });
  }
  const shell = mat(0xebe9e7, 0.18, 0.37, 0.89),
    white = mat(0xfaf9f7, 0.21, 0.32, 0.9),
    graphite = mat(0x222328, 0.56, 0.31),
    carbon = mat(0x0c0c0f, 0.23, 0.45),
    joint = mat(0x414146, 0.81, 0.24, 1.4),
    steel = mat(0xb3b2b2, 0.9, 0.27, 1.4),
    trim = mat(0x898a8e, 0.91, 0.27, 1.4),
    glass = mat(0x32343b, 0.95, 0.099, 2.45),
    rubber = mat(0x121317, 0.04, 0.68),
    orange = mat(0xfd5805, 0.24, 0.27, 1, { emissive: 0xff3c00, emissiveIntensity: 0.23 }),
    pulse = mat(0xff6305, 0.25, 0.2, 1, { emissive: 0xff3801, emissiveIntensity: 0.46 });
  const joints = [];
  function group(p, x = 0, y = 0, z = 0) {
    let g = new T.Group();
    g.position.set(x, y, z);
    if (p) p.add(g);
    joints.push(g);
    return g;
  }
  const root = group(),
    unit = group(root);
  unit.scale.setScalar(0.001);
  function mesh(p, g, m, x = 0, y = 0, z = 0) {
    let o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  const orb = (p, m, x, y, z, a, b = a, c = a, n = 16) => {
    let o = mesh(p, new T.SphereGeometry(1, n, (n * 0.625) | 0), m, x, y, z);
    o.scale.set(a, b, c);
    return o;
  };
  const cyl = (p, m, x, y, z, r, h, axis = 'y', r2 = r, n = 24) => {
    const o = mesh(p, new T.CylinderGeometry(r, r2, h, n), m, x, y, z);
    if (axis === 'x') o.rotation.z = -PI / 2;
    if (axis === 'z') o.rotation.x = PI / 2;
    return o;
  };
  function pipe(p, m, r, pts, segments = 0) {
    const points = pts.map(a => new V(...a)),
      curve = points.length === 2 ? new T.LineCurve3(...points) : new T.CatmullRomCurve3(points);
    return mesh(
      p,
      new T.TubeGeometry(curve, segments || (pts.length === 2 ? 1 : pts.length * 2), r, 6, false),
      m
    );
  }
  function ellipse(p, m, x, y, z, rx, rz, r) {
    let o = mesh(p, new T.TorusGeometry(1, r / rx, 5, 40), m, x, y, z);
    o.scale.set(rx, rz, rx);
    o.rotation.x = PI / 2;
    return o;
  }
  // Loft cubic cross sections. Each section is y, half-width, half-depth, centre Z, centre X.
  function loft(p, m, rows, steps = 3, sides = 36, part = PI, lift = 0) {
    let prof = new T.CatmullRomCurve3(rows.map(([y, x, z]) => new V(x, y, z))),
      axis = new T.CatmullRomCurve3(rows.map(([y, x, z, zc = 0, xc = 0]) => new V(xc, y, zc)));
    let point = (t, phi, add = 0) => {
      let scale = prof.getPoint(t),
        origin = axis.getPoint(t),
        k = (typeof part === 'function' ? part(t) : part) * phi;
      return [
        origin.x + sin(k) * (scale.x + add + lift),
        scale.y,
        origin.z + cos(k) * (scale.z + add + lift)
      ];
    };
    let pos = [],
      idx = [],
      count = (rows.length - 1) * steps;
    for (let i = 0; i <= count; i++)
      for (let j = 0; j <= sides; j++) {
        pos.push(...point(i / count, (2 * j) / sides - 1));
        if (i < count && j < sides) {
          let a = i * (sides + 1) + j,
            b = a + sides + 1;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    let geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (part === PI) {
      const n = geo.attributes.normal;
      for (let i = 0; i <= count; i++) {
        let a = i * (sides + 1),
          b = a + sides;
        let v = new V().fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize();
        n.setXYZ(a, v.x, v.y, v.z);
        n.setXYZ(b, v.x, v.y, v.z);
      }
    }
    mesh(p, geo, m);
    return (t, r, add) => point(t, r / PI, add);
  }
  function seam(p, fn, coords, m = graphite, th = 0.68) {
    const dense = [];
    for (let j = 0; j < coords.length - 1; j++) {
      let [t, a] = coords[j],
        [u, b] = coords[j + 1];
      const n = 1 + Math.floor(10 * Math.abs(u - t) + 4 * Math.abs(b - a));
      for (let k = 0; k < n; k++) dense.push(fn(t + ((u - t) * k) / n, a + ((b - a) * k) / n, 0.15));
    }
    dense.push(fn(...coords.at(-1), 0.15));
    pipe(p, m, th, dense, Math.max(coords.length * 3, dense.length * 2));
  }
  function bolt(p, pos, n = 2) {
    orb(p, graphite, ...pos, n, n, n, 8);
  }
  function hinge(p, x, y, z, r, len) {
    cyl(p, graphite, x, y, z, r, len, 'x');
    for (const s of [-1, 1]) {
      cyl(p, joint, x + s * len * 0.47, y, z, r * 1.02, len * 0.1, 'x');
      cyl(p, steel, x + s * len * 0.528, y, z, r * 0.83, len * 0.025, 'x');
      cyl(p, graphite, x + s * len * 0.55, y, z, r * 0.75, len * 0.043, 'x');
      cyl(p, trim, x + s * len * 0.574, y, z, r * 0.36, len * 0.02, 'x');
      cyl(p, carbon, x + s * len * 0.59, y, z, r * 0.17, len * 0.026, 'x', r * 0.17, 8);
    }
  }
  const hips = group(unit, 0, 910, 0),
    spine = group(hips, 0, 58, 0);
  orb(hips, carbon, 0, 0, -4, 120, 61, 70, 24);
  orb(hips, rubber, 0, 61, -1, 86, 63, 68, 24);
  const pelvis = loft(hips, shell, [
    [-58, 4, 4, 46],
    [-52, 25, 38, 41],
    [-13, 59, 72, 14],
    [28, 99, 86, 4],
    [54, 131, 93],
    [77, 118, 87],
    [81, 103, 80],
    [78, 26, 24]
  ]);
  ellipse(hips, graphite, 0, 52, 0, 129, 93, 1.1);
  for (let s of [-1, 1])
    seam(hips, pelvis, [
      [0.17, 0.33 * s],
      [0.31, 0.73 * s],
      [0.45, 0.79 * s],
      [0.62, 0.76 * s]
    ]);
  loft(spine, rubber, [
    [-4, 105, 73],
    [36, 88, 71],
    [82, 97, 76],
    [155, 112, 81],
    [192, 108, 72],
    [221, 72, 60]
  ]);
  for (let i = 0; i < 17; i++) {
    let r = 90 + 0.00268 * (i * 8 - 24) ** 2;
    ellipse(spine, graphite, 0, 18 + i * 8, 0, r, 71 + i * 0.69, 2.5);
  }
  for (let s of [-1, 1]) {
    pipe(spine, graphite, 8, [
      [s * 57, 0, 59],
      [s * 70, 70, 54],
      [s * 98, 158, 40]
    ]);
    pipe(spine, joint, 3, [
      [s * 63, 0, 57],
      [s * 77, 70, 51],
      [s * 102, 146, 38]
    ]);
  }
  const torso = group(spine, 0, 350, 0);
  const chest = loft(
    torso,
    shell,
    [
      [-218, 10, 11, 20],
      [-205, 57, 85, 13],
      [-170, 91, 99, 12],
      [-112, 135, 108, 9],
      [-59, 155, 120, 11],
      [-5, 162, 128, 13],
      [38, 163, 114, 8],
      [72, 157, 99, 2],
      [98, 116, 83, -1],
      [125, 72, 64, -3],
      [125, 15, 12, -3]
    ],
    4,
    56
  );
  for (const s of [-1, 1]) {
    loft(torso, shell, [
      [-26, 19, 37, 0, s * 147],
      [3, 23, 62, 0, s * 143],
      [28, 23, 70, 0, s * 141],
      [65, 23, 55, 0, s * 142],
      [82, 19, 30, 0, s * 140],
      [88, 3, 3, 0, s * 134]
    ]);
  }
  loft(torso, white, [
    [99, 97, 81, -4],
    [123, 76, 70, -2],
    [131, 63, 57, -1],
    [128, 51, 46, -1]
  ]);
  ellipse(torso, carbon, 0, 126, -2, 69, 63, 2);
  for (const s of [-1, 1]) {
    seam(torso, chest, [
      [0.117, s * 0.7],
      [0.19, s * 0.66],
      [0.28, s * 0.626],
      [0.37, s * 0.6],
      [0.412, s * 0.677],
      [0.452, s * 0.858],
      [0.49, s * 1.24],
      [0.51, s * 1.56]
    ]);
    seam(torso, chest, [
      [0.449, s * 0.87],
      [0.373, s * 0.927],
      [0.31, s * 1.047],
      [0.26, s * 1.131]
    ]);
    seam(torso, chest, [
      [0.7, s * 1.31],
      [0.83, s * 0.78],
      [0.878, s * 0.12],
      [0.878, 0]
    ]);
    for (const [t, r] of [
      [0.175, 0.565],
      [0.513, 1.13],
      [0.65, 1.14]
    ])
      bolt(torso, chest(t, s * r), 1.8);
    cyl(torso, graphite, 165 * s, 20, 0, 65, 52, 'x');
    cyl(torso, steel, 172 * s, 20, 0, 66, 2, 'x');
    cyl(torso, carbon, 182 * s, 20, 0, 65, 13, 'x');
    seam(
      torso,
      chest,
      [
        [0.45, s * 0.91],
        [0.463, s * 0.991],
        [0.479, s * 1.082],
        [0.488, s * 1.178]
      ],
      carbon,
      4.3
    );
    if (s === 1)
      seam(
        torso,
        chest,
        [
          [0.45, 0.902],
          [0.455, 0.941],
          [0.461, 0.978]
        ],
        orange,
        4.55
      );
  }
  // Four slotted bars and a recessed alignment datum.
  for (let i = 0; i < 4; i++) {
    let a = 0.57 + i * 0.046;
    seam(
      torso,
      chest,
      [
        [0.58, a],
        [0.605, a + 0.045]
      ],
      carbon,
      1.94
    );
  }
  seam(
    torso,
    chest,
    [
      [0.596, 0.186],
      [0.596, 0.52]
    ],
    joint,
    0.66
  );
  bolt(torso, chest(0.596, 0.15), 2.25);

  // Articulated neck, insulated cable loops and machined pivot.
  cyl(torso, carbon, 0, 179, 0, 43, 145, 'y', 53);
  for (let i = 0; i < 12; i++)
    cyl(torso, i === 8 ? trim : graphite, 0, 139 + i * 10, 0, 49 - i * 0.51, 5);
  for (let s of [-1, 1]) {
    pipe(torso, steel, 6, [
      [s * 25, 132, 45],
      [s * 29, 236, 19]
    ]);
    pipe(torso, graphite, 9, [
      [s * 26, 142, 43],
      [s * 28, 181, 34]
    ]);
    pipe(torso, graphite, 13, [
      [s * 48, 126, 18],
      [s * 55, 187, 8],
      [s * 56, 242, -10]
    ]);
    for (const y of [149, 219]) hinge(torso, s * 54, y, y === 149 ? 17 : -4, 12, 18);
    pipe(torso, trim, 6, [
      [s * 30, 133, -41],
      [s * 29, 234, -42]
    ]);
    for (let i = 0; i < 2; i++)
      pipe(
        torso,
        orange,
        3.4,
        [
          [s * 42, 137 + i * 10, -18],
          [s * (60 - i * 9), 155 + i * 6, -47],
          [s * (55 - i * 6), 224, -41],
          [s * 42, 246, -34]
        ],
        18
      );
  }
  const head = group(torso, 0, 269, 0);
  const skull = [
    [-102, 2, 1, 106],
    [-98, 17, 14, 98],
    [-82, 40, 39, 75],
    [-49, 73, 77, 36],
    [-23, 92, 101, 10],
    [12, 105, 113, -2],
    [45, 103, 111, -7],
    [77, 90, 96, -8],
    [105, 69, 77, -8],
    [126, 39, 43, -7],
    [133, 1, 1, -6]
  ];
  const dome = loft(head, white, skull, 5, 60);
  const aperture = t => 0.01 + Math.pow(max(0, sin(PI * Math.pow(t, 0.78))), 0.36) * (0.86 + 0.38 * t);
  function visor(top, off, m) {
    let rows = skull.slice(0, 9);
    rows.push([top, 54, 58, -6]);
    loft(head, m, rows, 5, 34, aperture, off);
  }
  visor(117, 1.3, graphite);
  visor(115, 2.4, glass);
  for (let s of [-1, 1]) {
    seam(head, dome, [
      [0.193, s * 1.61],
      [0.289, s * 1.51],
      [0.383, s * 1.37],
      [0.474, s * 1.32]
    ]);
    seam(
      head,
      dome,
      [
        [0.737, s * 0.969],
        [0.739, s * 1.44],
        [0.695, s * 2.07],
        [0.619, s * 2.48],
        [0.607, s * PI]
      ],
      joint,
      0.73
    );
    bolt(head, dome(0.711, s * 1.095), 1.65);
    for (let i = 0; i < 7; i++) bolt(head, dome(0.511, s * (2.09 + i * 0.067)), 1.35);
    cyl(head, shell, s * 97, 18, 1, 45, 12, 'x', 45, 48);
    cyl(head, carbon, s * 105, 18, 1, 42, 5, 'x', 42, 48);
    cyl(head, graphite, s * 108, 18, 1, 38, 5, 'x', 38, 48);
    cyl(head, steel, s * 111, 18, 1, 30, 2, 'x', 30, 48);
    cyl(head, joint, s * 112, 18, 1, 26, 3, 'x', 26, 48);
    cyl(head, graphite, s * 114, 18, 1, 24, 2, 'x', 24, 48);
    pipe(
      head,
      pulse,
      2.1,
      Array.from({ length: 10 }, (_, i) => [
        s * 111,
        18 + 35 * cos(0.2 + i * 0.12),
        1 - 35 * sin(0.2 + i * 0.12)
      ])
    );
    cyl(head, pulse, s * 111, 18, -34, 1.8, 1, 'x', 1.8, 12);
  }
  // Mirror-finish face, no human features. Status light is confined to the temple arcs.
  const arms = [],
    legs = [];
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'L' : 'R',
      arm = group(torso, 212 * s, 20, 0),
      elbow = group(arm, 0, -245, 0),
      palm = group(elbow, 0, -248, 0);
    arm.name = 'upperArm' + side;
    elbow.name = 'forearm' + side;
    palm.name = 'wrist' + side;
    arms.push({ s, arm, elbow, palm });
    orb(arm, graphite, 0, 0, 0, 54, 65, 63);
    const pauldron = loft(
      arm,
      shell,
      [
        [-71, 42, 37],
        [-68, 47, 52],
        [-36, 50, 65],
        [-5, 56, 71],
        [23, 55, 68],
        [52, 49, 58, 0, -s * 4],
        [73, 30, 39, 0, -s * 9],
        [80, 1, 1, 0, -s * 14]
      ],
      3
    );
    seam(arm, pauldron, [
      [0.1, -1.35],
      [0.18, -0.61],
      [0.207, 0.04],
      [0.168, 0.66],
      [0.11, 1.31]
    ]);
    bolt(arm, pauldron(0.361, 0.23 * s), 2.25);
    if (s === 1) {
      // Small laser engraved F-01 on the upper arm.
      const glyphs = [
        [
          [0, 0],
          [0, 10],
          [7, 10]
        ],
        [
          [0, 5],
          [5, 5]
        ],
        [
          [9, 4],
          [16, 4]
        ],
        [
          [20, 0],
          [20, 10]
        ],
        [
          [20, 10],
          [27, 10]
        ],
        [
          [27, 10],
          [27, 0]
        ],
        [
          [27, 0],
          [20, 0]
        ],
        [
          [30, 7],
          [34, 10],
          [34, 0]
        ]
      ];
      for (const glyph of glyphs)
        for (let i = 0; i < glyph.length - 1; i++) {
          const curve = glyph
            .slice(i, i + 2)
            .map(([x, y]) => [0.51 + y * 0.005, 0.49 + (x - 17) * 0.015]);
          seam(arm, pauldron, curve, carbon, 0.95);
        }
    }
    cyl(arm, carbon, 0, -78, 0, 41, 49);
    const upper = loft(arm, shell, [
      [-229, 23, 31],
      [-216, 32, 36],
      [-178, 36, 40],
      [-117, 44, 48],
      [-87, 44, 48],
      [-66, 41, 42],
      [-57, 24, 26]
    ]);
    seam(arm, upper, [
      [0.1, s * 0.62],
      [0.32, s * 0.49],
      [0.62, s * 0.21],
      [0.83, s * 0.18]
    ]);
    hinge(arm, 0, -245, 0, 31, 58);
    cyl(elbow, graphite, 0, -35, 0, 25, 48);
    const cuff = loft(elbow, shell, [
      [-245, 22, 22],
      [-237, 27, 24],
      [-194, 26, 25],
      [-130, 32, 36],
      [-86, 41, 45],
      [-54, 41, 43],
      [-28, 31, 36],
      [-20, 23, 24]
    ]);
    seam(elbow, cuff, [
      [0.081, s * 0.07],
      [0.36, s * 0.11],
      [0.57, s * 0.44],
      [0.79, s * 0.65]
    ]);
    ellipse(elbow, trim, 0, -235, 0, 26, 24, 1);
    cyl(elbow, joint, 0, -245, 0, 21, 24);
    cyl(elbow, steel, 0, -248, 0, 22, 3);
    orb(palm, graphite, 0, -12, 0, 20, 25, 23);
    cyl(palm, trim, 0, -10, 0, 22, 4);
    cyl(palm, orange, 0, -14, 0, 22, 2);
    loft(
      palm,
      carbon,
      [
        [-96, 10, 32],
        [-86, 18, 44],
        [-35, 22, 36],
        [-9, 14, 18]
      ],
      2,
      20
    );
    orb(palm, shell, 10 * s, -53, 0, 16, 43, 42, 20);
    for (let j = 0; j < 4; j++) {
      const d = j - 1.5,
        len = [0.77, 0.93, 1, 0.91][j];
      let finger = group(palm, 0, -89, d * 21);
      finger.rotation.x = -d * 0.066;
      finger.rotation.z = -s * 0.075;

      for (let i = 0; i < 3; i++) {
        let h = [34, 27, 23][i] * len;
        orb(finger, trim, 0, 0, 0, 9.2, 10, 9.2, 12);
        cyl(finger, graphite, 0, -h / 2, 0, 8, h, 'y', 8, 10);
        orb(finger, shell, s * 5, -h * 0.5, 0, 5, h * 0.39, 8, 10);
        if (i === 2) orb(finger, rubber, 0, -h + 2, 0, 8, 10, 8, 10);
        if (i < 2) {
          finger = group(finger, 0, -h, 0);
          finger.rotation.z = -s * (i === 0 ? 0.36 : 0.21);
        }
      }
    }
    const thumb = group(palm, -13 * s, -40, 31);
    thumb.rotation.x = -0.51;
    thumb.rotation.z = -s * 0.64;
    orb(thumb, joint, 0, 0, 0, 13);
    cyl(thumb, graphite, 0, -16, 0, 11, 30);
    orb(thumb, shell, s * 5, -17, 3, 8, 17, 12);
    orb(thumb, joint, 0, -35, 0, 11);
    pipe(thumb, graphite, 9, [
      [0, -34, 0],
      [0, -63, -11]
    ]);
    orb(thumb, rubber, 0, -63, -11, 9);
    const leg = group(hips, 96 * s, 0, 0),
      knee = group(leg, 0, -354, 0),
      foot = group(knee, 0, -445, 0);
    leg.name = 'thigh' + side;
    knee.name = 'shin' + side;
    foot.name = 'ankle' + side;
    legs.push({ s, leg, knee, foot });
    hinge(leg, 0, -4, 0, 48, 73);
    const thigh = loft(leg, shell, [
      [-339, 32, 38],
      [-329, 40, 48],
      [-279, 46, 55],
      [-199, 63, 70],
      [-135, 70, 82],
      [-91, 71, 82],
      [-51, 62, 76],
      [-19, 39, 56, 0, s * 18],
      [23, 20, 32, 0, s * 31],
      [54, 7, 14, 0, s * 41]
    ]);
    seam(
      leg,
      thigh,
      [
        [0.165, -s * 0.58],
        [0.31, -s * 0.34],
        [0.49, s * 0.15],
        [0.68, s * 0.46],
        [0.856, s * 0.56]
      ],
      joint,
      0.86
    );
    seam(leg, thigh, [
      [0.556, -s * 1.3],
      [0.615, -s * 0.67],
      [0.676, s * 0.04],
      [0.724, s * 0.69]
    ]);
    bolt(leg, thigh(0.706, s * 0.29), 2);
    hinge(leg, 0, -354, 0, 43, 69);
    cyl(knee, carbon, 0, -44, 0, 32, 45);
    const shin = loft(knee, shell, [
      [-429, 27, 33],
      [-424, 35, 41],
      [-364, 29, 38],
      [-269, 32, 39],
      [-211, 42, 52, -4],
      [-146, 55, 70, -12],
      [-99, 53, 70, -12],
      [-58, 46, 52, -2],
      [-33, 37, 38],
      [-24, 26, 28]
    ]);
    seam(knee, shin, [
      [0.087, s * 0.29],
      [0.299, s * 0.36],
      [0.444, s * 0.22],
      [0.536, -s * 0.034],
      [0.622, -s * 0.55],
      [0.66, -s * 1.476]
    ]);
    ellipse(knee, graphite, 0, -409, 0, 33, 41, 1);
    hinge(foot, 0, 0, 0, 27, 49);
    loft(foot, rubber, [
      [-105, 1, 1, 51],
      [-105, 49, 114, 51],
      [-98, 53, 118, 51],
      [-86, 53, 118, 51],
      [-84, 49, 109, 51]
    ]);
    const boot = loft(foot, shell, [
      [-89, 50, 112, 51],
      [-76, 53, 116, 51],
      [-61, 51, 110, 49],
      [-45, 42, 81, 26],
      [-19, 35, 60, 6],
      [0, 34, 47, 0],
      [16, 27, 33, 0],
      [19, 16, 22, 0]
    ]);
    ellipse(foot, graphite, 0, -76, 51, 53, 116, 0.85);
    seam(foot, boot, [
      [0.41, -1.37],
      [0.368, -0.85],
      [0.309, 0],
      [0.368, 0.85],
      [0.41, 1.37]
    ]);
  }
  const amber = mat(0xff7108, 0.57, 0.103, 2.4, { emissive: 0xff5600, emissiveIntensity: 0.2 });
  const ball = orb(arms[0].palm, amber, 86, -98, 0, 64, 64, 64, 48);
  ball.name = 'amber';
  head.name = 'head';
  hips.name = 'hips';
  torso.name = 'torso';

  // Batch each rigid assembly per material, preserving articulated pivots.
  function merge(node) {
    const batches = new Map();
    for (const o of node.children) {
      if (!o.isMesh || o === ball) continue;
      const m = o.material;
      if (!batches.has(m)) batches.set(m, []);
      batches.get(m).push(o);
    }
    for (let [m, items] of batches) {
      if (items.length < 2) continue;
      const pos = [],
        norm = [],
        idx = [];
      for (const item of items) {
        item.updateMatrix();
        const g = item.geometry.applyMatrix4(item.matrix),
          offset = pos.length / 3;
        pos.push(...g.attributes.position.array);
        norm.push(...g.attributes.normal.array);
        for (const i of g.index.array) idx.push(offset + i);
        node.remove(item);
        g.dispose();
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      g.setIndex(idx);
      mesh(node, g, m);
    }
  }
  for (const a of arms) {
    // Flatten only the fixed finger chains.
    a.palm.updateWorldMatrix(true, true);
    const parts = [];
    a.palm.traverse(o => {
      if (o.isMesh && o.parent !== a.palm) parts.push(o);
    });
    for (const o of parts) a.palm.attach(o);
  }
  for (const g of joints) merge(g);
  root.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });
  function pose({
    time = 0,
    head: h = 0,
    tilt = 0,
    wave = 0,
    waveL = 0,
    wavePhase = 0,
    raiseL = 0,
    raiseR = 0,
    nod = 0,
    shake = 0,
    bow = 0,
    hold = 0,
    talk = 0,
    breath = 0,
    walk = 0,
    walkPhase = 0
  } = {}) {
    const gait = TAU * walkPhase * 0.87,
      swing = sin(gait) * walk;
    spine.rotation.set(0.588 * bow, -0.08 * swing + 0.064 * hold, 0.015 * breath);
    hips.position.y = 910 + 2 * breath - 7 * walk * (1 - cos(2 * gait));
    hips.rotation.set(0, 0.055 * swing, 0.021 * swing);
    head.rotation.set(
      0.275 * nod + 0.13 * bow - tilt + 0.025 * talk * sin(time * 11) + 0.122 * hold,
      h + 0.25 * shake - 0.115 * hold,
      0.026 * breath,
      'YXZ'
    );
    pulse.emissiveIntensity = 0.41 + talk * (0.88 + 0.3 * sin(time * 17));
    for (const { s, arm, elbow, palm } of arms) {
      const w = s < 0 ? wave : waveL,
        r = s < 0 ? raiseR : raiseL,
        b = s < 0 ? hold : 0;
      const theta = sin(TAU * wavePhase * 1.12);
      arm.rotation.set(
        0.081 - 0.09 * w - 0.3 * b - 0.08 * r + 0.21 * s * swing - 0.52 * bow,
        0,
        s * (0.116 + w * 1.26 + r * 2.18 - b * 0.05),
        'ZXY'
      );
      elbow.rotation.set(
        -0.16 - 0.14 * w - 0.1 * r - 1.39 * b + 0.073 * s * swing,
        0,
        s * (-0.088 + w * (1.82 + theta * 0.263) + r * 0.57),
        'ZXY'
      );
      palm.rotation.set(
        0.015 + 0.19 * b,
        s * (0.17 + 1.389 * w + 1.38 * r + 1.39 * b),
        s * (w * 0.18 * theta - 0.12 * r),
        'ZXY'
      );
    }
    for (const { s, leg, knee, foot } of legs) {
      const bend = max(0, -s * cos(gait)) * walk;
      leg.rotation.set(-s * swing * 0.27 - bend * 0.28, 0, s * 0.033);
      knee.rotation.set(0.018 + 0.626 * bend, 0, 0);
      foot.rotation.set(s * swing * 0.21 - 0.212 * bend - 0.018, s * 0.08, -s * 0.033);
    }
    ball.visible = hold > 0.3;
    ball.scale.setScalar(64 * min(1, max(0, (hold - 0.3) / 0.69)));
  }
  pose();
  return { root, pose };
};
