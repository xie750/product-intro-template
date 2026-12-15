window.liveStage = (() => {
  const mount = $('#visual'),
    theatre = $('#theatre'),
    floor = $('#orbitFloor');
  const zero = {
    head: 0,
    tilt: 0,
    wave: 0,
    waveL: 0,
    raiseL: 0,
    raiseR: 0,
    nod: 0,
    shake: 0,
    bow: 0,
    hold: 0,
    walk: 0,
    talk: 0
  };
  const startAngle = -0.49;
  const base = { ...zero, angle: startAngle, elevation: 0, far: 0 };
  const cur = { ...base, time: 0, walkPhase: 0, wavePhase: 0 },
    goal = { ...base };
  let robot,
    render,
    camera,
    world,
    fallback,
    raf = 0,
    active = false,
    last = 0,
    born = 0,
    grab = null,
    spin = null,
    cmd = '',
    clock = 0,
    rate = 1,
    preferred = 0,
    speaking = false,
    settle = 0,
    frameCost = 0;
  const ease = t => t * t * (3 - 2 * t),
    PI = Math.PI,
    limit = (a, l, h) => Math.max(l, Math.min(h, a));
  function resize() {
    if (!active || !mount.clientHeight) return;
    const w = mount.clientWidth,
      h = mount.clientHeight;
    if (render) {
      render.setPixelRatio(Math.min(devicePixelRatio, 1.8, Math.sqrt(2100000 / (w * h))));
      render.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (fallback) fallback.resize(w, h);
    wake();
  }
  function build() {
    const T = window.THREE;
    try {
      const c = document.createElement('canvas');
      const gl =
        c.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' }) ||
        c.getContext('webgl', { alpha: true, antialias: true });
      if (!gl) throw Error('No WebGL');
      render = new T.WebGLRenderer({ alpha: true, antialias: true, canvas: c, context: gl });
      render.outputColorSpace = T.SRGBColorSpace;
      world = new T.Scene();
      camera = new T.PerspectiveCamera(29, 1, 0.08, 14);
      world.add(new T.HemisphereLight(0xffffff, 0xb2aba7, 1));
      const key = new T.DirectionalLight(0xfff9f4, 1.48);
      key.position.set(-2, 4, 3);
      world.add(key);
      const rim = new T.DirectionalLight(0xeaf1ff, 1.27);
      rim.position.set(2, 3, -3);
      world.add(rim);
      robot = createF01(T);
      world.add(robot.root);
      mount.append(c);
      c.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        useFlat();
      });
    } catch (e) {
      useFlat();
    }
  }
  function useFlat() {
    render = null;
    mount.replaceChildren();
    fallback = window.flatF01(mount);
    $('#engineStatus').textContent = '简化视图';
    resize();
  }
  function wake() {
    if (active && !raf && !document.hidden) raf = requestAnimationFrame(update);
  }
  function update(now) {
    raf = 0;
    if (!active || document.hidden) return;
    const dt = last ? limit((now - last) / 1000, 0, 0.11) : 0;
    if (dt < (fallback ? 0.035 : 0.012) && last) {
      wake();
      return;
    }
    const elapsed = clock ? ((now - clock) * rate) / 1000 : 0;
    if (spin) {
      const u = limit((now - spin.start) / spin.duration, 0, 1);
      goal.angle = spin.from + (spin.to - spin.from) * ease(u);
      if (u === 1) spin = null;
    }
    const gesture = limit(elapsed, 0, 2.25);
    goal.nod = cmd === 'nod' ? Math.sin(PI * limit(gesture / 1.14, 0, 1)) ** 2 : 0;
    goal.shake =
      cmd === 'shake' ? Math.sin(gesture * PI * 2.2) * Math.sin(PI * limit(gesture / 1.78, 0, 1)) : 0;
    goal.bow = cmd === 'bow' ? Math.sin(PI * limit(gesture / 2.25, 0, 1)) ** 1.35 : 0;
    if (cmd === 'wave' && elapsed > 1.98) goal.wave = goal.waveL = 0;
    if (cmd === 'walk' && elapsed > 2.95) goal.walk = 0;
    goal.talk = speaking ? 1 : 0;
    let moving = !!spin || !!grab || speaking;
    for (const k in goal) {
      const v = goal[k] - cur[k],
        fast = k === 'angle' && grab;
      if (Math.abs(v) > 0.0006) moving = true;
      cur[k] +=
        v *
        (Math.abs(v) < 0.0006
          ? 1
          : 1 -
            Math.exp(
              -dt *
                (fast
                  ? 33
                  : k === 'angle'
                    ? spin
                      ? 21
                      : 9
                    : k === 'far'
                      ? 6.6
                      : k === 'shake'
                        ? 20
                        : 9)
            ));
    }
    const animate = !!cmd || moving || now < settle;
    if (!animate && last && (reduce.matches || now - last < 80)) {
      if (!reduce.matches) wake();
      return;
    }
    last = now;
    cur.time = now * 0.001;
    cur.breath = reduce.matches ? 0 : Math.sin(cur.time * 1.8) * 0.6;
    cur.wavePhase = cur.walkPhase = gesture === 2.25 ? elapsed : gesture;
    if (render) {
      const far = cur.far,
        compact = mount.clientHeight < 550;
      const hand = Math.min(1, cur.wave + cur.waveL);
      const closeSpan = Math.max(
        (compact ? 1.1 : 0.89) + 0.22 * hand,
        (0.82 + 0.49 * hand) / camera.aspect
      );
      const span = closeSpan + ((compact ? 2.57 : 2.31) - closeSpan) * far;
      const targetY =
        (1.72 - closeSpan * (compact ? 0.286 : 0.337)) * (1 - far) + far * (compact ? 1.0 : 0.91);
      const dist = span / (2 * Math.tan((camera.fov * PI) / 360));
      const theta = cur.elevation;
      camera.position.set(0, targetY + Math.sin(theta) * dist, Math.cos(theta) * dist);
      camera.lookAt(0, targetY, 0);
      robot.root.rotation.y = cur.angle;
      robot.pose(cur);
      render.render(world, camera);
    } else if (fallback) fallback.paint(cur);
    if (!reduce.matches || animate) wake();
  }
  function finish() {
    if (spin) {
      spin = null;
      goal.angle = cur.angle;
    }
    cmd = '';
    clock = 0;
    for (let k of ['wave', 'waveL', 'nod', 'shake', 'bow', 'walk']) goal[k] = 0;
    settle = performance.now() + 650;
    wake();
  }
  function zoom(far, persist = true) {
    goal.far = +!!far;
    if (persist) preferred = goal.far;
    theatre.classList.toggle('fullview', !!far);
    $('#bodyMode').setAttribute('aria-pressed', !!far);
    $('#portraitMode').setAttribute('aria-pressed', !far);
    wake();
  }
  function halt() {
    finish();
    spin = null;
    goal.angle = cur.angle;
    goal.tilt = goal.head = 0;
    goal.hold = goal.raiseR = goal.raiseL = 0;
  }
  function reset() {
    halt();
    Object.assign(goal, base);
    cur.angle = ((cur.angle + PI) % (2 * PI)) - PI;
    if (cur.angle < -PI) cur.angle += 2 * PI;
    zoom(false);
    hideInfo();
    wake();
  }
  function hideInfo() {
    $('#stageInfo').hidden = true;
  }
  function info(key) {
    const n = { vision: 1, motion: 2, hand: 3, spec: 4 }[key] || 0,
      p = $('#stageInfo');
    $('img', p).src = files[n];
    $('img', p).alt = names[n];
    $('p', p).textContent = n === 0 ? PRODUCT.model : PRODUCT.captions[n - 1];
    p.hidden = false;
  }
  function act(step, speed) {
    const { cmd: c, side, value } = step;
    const left = side === 'left',
      dir = left ? 1 : -1;
    finish();
    hideInfo();
    clock = performance.now();
    rate = speed || 1;
    cmd = c;
    let sec = 1.25;
    const homeAngle = () => {
      cur.angle -= Math.round(cur.angle / (2 * PI)) * 2 * PI;
      goal.angle = 0;
      spin = null;
    };
    if (['wave', 'bow', 'hold', 'walk', 'raise'].includes(c)) {
      homeAngle();
      goal.tilt = goal.head = goal.elevation = 0;
    }
    switch (c) {
      case 'look':
        if (side === 'up' || side === 'down')
          goal.tilt = ((side === 'up' ? 1 : -1) * Math.min(28, +value || 18) * PI) / 180;
        else {
          goal.tilt = 0;
          goal.head = side === 'front' ? 0 : (dir * Math.min(75, +value || 30) * PI) / 180;
        }
        sec = 1.12;
        break;
      case 'turn': {
        const deg = side === 'front' ? 0 : Math.min(360, +value || 45);
        cur.angle -= Math.round(cur.angle / (PI * 2)) * 2 * PI;
        const to = (deg === 360 ? cur.angle : 0) + (dir * deg * PI) / 180;
        sec = 1 + Math.abs(to - cur.angle) * 0.42;
        spin = { from: cur.angle, to, start: clock, duration: ((sec - 0.2) * 1000) / rate };
        break;
      }
      case 'nod':
      case 'shake':
        goal.head = goal.tilt = 0;
        sec = c === 'nod' ? 1.48 : 2.04;
        break;
      case 'wave':
        if (!left) {
          goal.hold = 0;
          goal.raiseR = 0;
          goal.wave = 1;
        } else {
          goal.raiseL = 0;
          goal.waveL = 1;
        }
        sec = 2.57;
        break;
      case 'bow':
        goal.hold = goal.raiseL = goal.raiseR = 0;
        zoom(true, false);
        sec = 2.58;
        break;
      case 'walk':
        goal.raiseL = goal.raiseR = goal.hold = 0;
        goal.walk = 1;
        zoom(true, false);
        sec = 3.44;
        break;
      case 'hold':
        goal.raiseR = 0;
        goal.hold = 1;
        goal.angle = 0.34;
        zoom(false);
        sec = 1.62;
        break;
      case 'release':
        goal.hold = 0;
        break;
      case 'raise':
      case 'lower': {
        const v = c === 'raise' ? 1 : 0;
        if (side !== 'right') goal.raiseL = v;
        if (side !== 'left') {
          goal.raiseR = v;
          goal.hold = 0;
        }
        if (v) zoom(true, false);
        else if (!goal.raiseL && !goal.raiseR) zoom(preferred, false);
        sec = 1.23;
        break;
      }
      case 'zoom':
        zoom(value !== 'near');
        break;
      case 'view':
        info(value);
        zoom(value === 'spec');
        sec = 2;
        break;
      case 'reset':
        reset();
        break;
      case 'stop':
        halt();
        hideInfo();
        break;
      case 'say':
      case 'speed':
        sec = 0.58;
        break;
    }
    wake();
    return (sec * 1000) / rate;
  }
  function activate() {
    if (active) return;
    active = true;
    if (!render && !fallback) build();
    resize();
    last = 0;
    if (!born) {
      born = performance.now();
      if (!reduce.matches && !fallback) {
        cur.angle = -0.89;
        cur.far = 0.18;
      }
    }
    wake();
  }
  function pause() {
    active = false;
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }
  mount.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    mount.setPointerCapture(e.pointerId);
    grab = [e.clientX, e.clientY, cur.angle, cur.elevation];
    wake();
  });
  mount.addEventListener('pointermove', e => {
    if (!grab || !e.isPrimary) return;
    let dx = e.clientX - grab[0],
      dy = e.clientY - grab[1];
    if (Math.hypot(dx, dy) < 3) return;
    spin = null;
    goal.angle = grab[2] + (dx / mount.clientWidth) * 5;
    goal.elevation = limit(grab[3] + (dy / mount.clientHeight) * 0.9, -0.22, 0.29);
    wake();
  });
  mount.onlostpointercapture = () => (grab = null);
  mount.ondblclick = () => {
    spin = null;
    goal.elevation = 0;
    goal.angle = Math.round(cur.angle / (2 * PI)) * 2 * PI + startAngle;
    wake();
  };
  mount.onkeydown = e => {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      spin = null;
      goal.angle += e.key === 'ArrowLeft' ? -0.3 : e.key === 'ArrowRight' ? 0.3 : 0;
      goal.elevation = limit(
        goal.elevation + (e.key === 'ArrowUp' ? 0.07 : e.key === 'ArrowDown' ? -0.07 : 0),
        -0.22,
        0.29
      );
      wake();
    }
    if (e.key === 'Home') mount.ondblclick();
  };
  new ResizeObserver(resize).observe(mount);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      last = 0;
      wake();
    }
  });
  on('#portraitMode', () => zoom(false));
  on('#bodyMode', () => zoom(true));
  on('#hideInfo', hideInfo);
  return {
    activate,
    pause,
    act,
    halt,
    reset,
    finish,
    hideInfo,
    speaking: v => {
      speaking = v;
      wake();
    },
    get state() {
      return cur;
    }
  };
})();
