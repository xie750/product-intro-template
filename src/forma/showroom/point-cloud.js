// A relief of the product portrait. These points are generated locally for the exhibit.
const particleCanvas = $('#cloudCanvas');
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
let drawCloud,
  cloudRAF = 0,
  cloudStart = 0,
  heading = 0,
  pitch = 0,
  yawTarget = 0,
  pitchTarget = 0,
  grab,
  oldFrame = 0;
const silhouette =
  'M600 372 C599 247 686 140 841 136 C971 130 1076 196 1075 312 Q1076 378 1014 446 L987 463 C985 491 1023 542 1006 568 L984 582 992 622 Q1015 630 1042 630 Q1108 648 1176 662 Q1320 683 1334 819 L1345 943 1394 1086 345 1086 L387 957 Q403 911 397 867 Q389 768 479 717 Q526 716 563 707 L650 686 678 682 717 662 762 636 766 547 684 583 Q659 579 649 551 Q599 467 600 372Z';
function generate() {
  const map = document.createElement('canvas');
  map.width = 1448;
  map.height = 1086;
  const ctx = map.getContext('2d', { willReadFrequently: true });
  ctx.clip(new Path2D(silhouette));
  ctx.drawImage($('#cover'), 0, 0);
  const px = ctx.getImageData(0, 0, 1448, 1086).data;
  const pts = [];
  let seed = 7352;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const sq = v => v * v;
  for (let j = 136; j < 1085; j += 2.22) {
    for (let i = 340; i < 1393; i += 2.22) {
      const x = i + (rand() - 0.5) * 0.84,
        y = j + (rand() - 0.5) * 0.86,
        k = (Math.round(y) * 1448 + Math.round(x)) * 4;
      if (px[k + 3] < 164) continue;
      const r = px[k],
        g = px[k + 1],
        b = px[k + 2];
      const lum = (r * 0.25 + g * 0.68 + b * 0.07) / 255;
      const orange = r > 96 && r - b > 60 && g < r * 0.8 ? 1 : 0;
      const edge =
        clamp(
          (Math.abs(g - px[k + 9]) +
            Math.abs(g - px[k - 7]) +
            Math.abs(g - px[k + 11585]) +
            Math.abs(g - px[k - 11583])) /
            190,
          0,
          1
        ) || 0;
      const shade = clamp(0.049 + 0.83 * lum ** 1.52 + 0.37 * edge + rand() * 0.08, 0, 1);
      const skull = 240 * Math.sqrt(Math.max(0, 1 - sq((x - 840) / 255) - sq((y - 355) / 253)));
      const neck = 110 * Math.sqrt(Math.max(0, 1 - sq((x - 882) / 129)));
      const chest =
        285 * Math.sqrt(Math.max(0, 1 - sq((x - 865) / 533) - sq(Math.min(0, y - 1042) / 410)));
      let z =
        Math.max(y < 583 ? skull : 0, y > 421 && y < 700 ? neck : 0, y > 630 ? chest : 0) +
        lum * 11 +
        (rand() - 0.5) * 6;
      if (sq((x - 878) / 83) + sq((y - 355) / 83) < 1) z += 10;
      pts.push(x - 846, 590 - y, z - 131, shade, orange, rand());
      if (rand() > 0.977)
        pts.push(
          x - 846 + (rand() - 0.5) * 166,
          590 - y + (rand() - 0.5) * 170,
          z - 131 + rand() * 146,
          shade * 0.53,
          orange,
          rand()
        );
    }
  }
  const n = pts.length / 6;
  $('#pointCount').textContent = n.toLocaleString('en-US') + ' PTS';
  return new Float32Array(pts);
}
const vert = `
attribute vec3 coord;
attribute vec3 tint;
uniform vec2 viewport;
uniform vec2 offset;
uniform float zoom;
uniform float angle;
uniform float elevation;
uniform float phase;
uniform float grain;
varying vec3 rgb;
void main(){
 vec3 p=coord;
 float r=tint.z;
 float h=(470.-p.y)/980.;
 float front=(phase-h);
 float displacement=1.-smoothstep(-.14,.10,front);
 float falloff=smoothstep(326.,554.,-p.y);
 float visibility=smoothstep(-.35,.06,front)*(1.-falloff);
 p.y-=falloff*r*r*104.;
 p.x+=falloff*sin(r*17.)*57.;
 p.x+=displacement*(sin(r*81.)*52.+30.);
 p.y+=displacement*(r-.6)*89.;
 p.z+=displacement*(r-.45)*400.;
 float x=cos(angle)*p.x+sin(angle)*p.z;
 float z=cos(angle)*p.z-sin(angle)*p.x;
 float y=cos(elevation)*p.y+sin(elevation)*z;
 float size=zoom*(1.+.00014*z);
 vec2 xy=(vec2(x,y)*size+offset)*2./viewport;
 gl_Position=vec4(xy,0.,1.);
 float line=1.-smoothstep(.0,.068,abs(front-.025));
 float band=.58+.42*smoothstep(.02,.58,sin(coord.y*.65+coord.z*.086));
 vec3 silver=vec3(.85,.907,1.)*tint.x*(.71+r*.85)*band;
 vec3 amber=vec3(1.,.30,.048);
 rgb=(mix(silver,amber*(.76+r*.57),tint.y)+line*amber*.96)*visibility;
 gl_PointSize=max(1.,grain*(1.15+r*.65+line*.54));
}`;
const frag = `
precision mediump float;
varying vec3 rgb;
void main(){
 vec2 p=gl_PointCoord-vec2(.5);
 float a=1.-smoothstep(.08,.55,length(p));
 gl_FragColor=vec4(rgb*a,a*min(1.,rgb.r+rgb.b));
}`;
function startGPU(gl, pts) {
  const program = gl.createProgram();
  function attach(type, code) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, code);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program, sh);
    gl.deleteShader(sh);
  }
  attach(gl.VERTEX_SHADER, vert);
  attach(gl.FRAGMENT_SHADER, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
  for (const [i, name] of ['coord', 'tint'].entries()) {
    const attr = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 3, gl.FLOAT, false, 24, i * 12);
  }
  const u = {};
  for (const k of ['viewport', 'offset', 'zoom', 'angle', 'elevation', 'phase', 'grain'])
    u[k] = gl.getUniformLocation(program, k);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);
  return (w, h, x, y, s, a, b, t, dpr) => {
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.viewport, w, h);
    gl.uniform2f(u.offset, x - w / 2, h / 2 - y);
    gl.uniform1f(u.zoom, s);
    gl.uniform1f(u.angle, a);
    gl.uniform1f(u.elevation, b);
    gl.uniform1f(u.phase, t);
    gl.uniform1f(u.grain, Math.max(0.78 * dpr, 1.56 * s));
    gl.drawArrays(gl.POINTS, 0, pts.length / 6);
  };
}
function start2D(pts, canvas) {
  const ctx = canvas.getContext('2d');
  const colors = Array.from({ length: 32 }, (_, i) => 'rgba(223,235,255,' + (i + 1) / 33 + ')');
  return (w, h, x, y, s, a, b, t, dpr) => {
    ctx.clearRect(0, 0, w, h);
    const ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b),
      r = Math.max(1.25 * dpr, 2.8 * s);
    for (let i = 0; i < pts.length; i += 12) {
      const k = t - (470 - pts[i + 1]) / 980;
      if (k < -0.06) continue;
      const dx = pts[i] * ca + pts[i + 2] * sa,
        dy = pts[i + 1] * cb + (pts[i + 2] * ca - pts[i] * sa) * sb;
      ctx.fillStyle =
        pts[i + 4] || k < 0.07 ? '#fc7528' : colors[Math.min(31, Math.floor(pts[i + 3] * 32))];
      ctx.fillRect(x + s * dx, y - s * dy, r, r);
    }
  };
}
let activeCanvas = particleCanvas;
function initCloud() {
  const points = generate(),
    gl = particleCanvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true
    });
  if (gl)
    try {
      return startGPU(gl, points);
    } catch {
      activeCanvas = particleCanvas.cloneNode();
      particleCanvas.replaceWith(activeCanvas);
      bindTurn(activeCanvas);
    }
  return start2D(points, activeCanvas);
}
function requestCloud() {
  if (!cloudRAF && cloud.open) cloudRAF = requestAnimationFrame(paint);
}
function paint(now) {
  cloudRAF = 0;
  if (!cloud.open || !drawCloud) return;
  const dpr = Math.min(devicePixelRatio, 2),
    w = Math.round(cloud.clientWidth * dpr),
    h = Math.round(cloud.clientHeight * dpr);
  if (activeCanvas.width !== w || activeCanvas.height !== h) {
    activeCanvas.width = w;
    activeCanvas.height = h;
  }
  const phone = w <= h,
    cy = phone ? h * 0.565 : h * 0.51,
    cx = phone ? w * 0.5 : w * 0.64;
  const s = phone ? Math.min(w / 980, (h * 0.69) / 972) : Math.min((w * 0.7) / 1044, (h * 0.977) / 972);
  const ease = reduce.matches ? 1 : 1 - Math.exp(-Math.max(8, now - oldFrame) / 76);
  oldFrame = now;
  heading += (yawTarget - heading) * ease;
  pitch += (pitchTarget - pitch) * ease;
  const phase = reduce.matches ? 1.4 : Math.min(1.4, (now - cloudStart) / 1650);
  drawCloud(w, h, cx, cy, s, heading, pitch, phase, dpr);
  if (phase < 1.4 || Math.abs(yawTarget - heading) + Math.abs(pitchTarget - pitch) > 0.0005)
    requestCloud();
}
function turnCloud(x, y) {
  yawTarget = clamp(yawTarget + x * 0.105, -0.49, 0.49);
  pitchTarget = clamp(pitchTarget - y * 0.085, -0.285, 0.285);
  requestCloud();
}
function bindTurn(canvas) {
  canvas.onpointerdown = e => {
    if (e.isPrimary) {
      grab = [e.clientX, e.clientY, yawTarget, pitchTarget];
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = e => {
    if (!e.isPrimary || !grab) return;
    yawTarget = clamp(grab[2] + (e.clientX - grab[0]) / (0.51 * innerWidth), -0.49, 0.49);
    pitchTarget = clamp(grab[3] - (e.clientY - grab[1]) / (0.72 * innerHeight), -0.285, 0.285);
    requestCloud();
  };
  canvas.onlostpointercapture = () => (grab = null);
}
bindTurn(particleCanvas);
function scan() {
  cloudStart = performance.now();
  oldFrame = cloudStart;
  requestCloud();
  ping(3);
}
on('#pointBtn', () => {
  cloud.showModal();
  heading = pitch = yawTarget = pitchTarget = 0;
  drawCloud ??= initCloud();
  scan();
});
on('#reset', () => {
  yawTarget = pitchTarget = 0;
  requestCloud();
});
on('#rescan', scan);
cloud.addEventListener('close', () => {
  cancelAnimationFrame(cloudRAF);
  cloudRAF = 0;
  grab = null;
});
window.addEventListener('resize', requestCloud);
