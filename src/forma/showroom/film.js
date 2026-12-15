// Original ambient score. No sound is requested until the visitor enables it.
let audio,
  mixer,
  bed,
  beatTimer,
  beat = 0,
  ambient = false,
  soundtrack = false;
const soundButton = $('#sound');
function startAudio() {
  if (!audio) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    audio = new Audio();
    mixer = audio.createGain();
    mixer.gain.value = 0.46;
    mixer.connect(audio.destination);
    bed = audio.createGain();
    bed.gain.value = 0;
    bed.connect(mixer);
    const pad = audio.createBiquadFilter();
    pad.type = 'lowpass';
    pad.frequency.value = 730;
    pad.Q.value = 0.6;
    pad.connect(bed);
    for (const [i, hz] of [55, 110, 164.81, 220.33, 277.18, 329.63, 493.88].entries()) {
      const osc = audio.createOscillator(),
        g = audio.createGain(),
        lfo = audio.createOscillator(),
        depth = audio.createGain();
      osc.type = i % 3 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = hz;
      g.gain.value = 0.13 / (i + 1);
      depth.gain.value = 0.075 / (i + 1);
      lfo.frequency.value = 0.035 + i * 0.014;
      lfo.connect(depth);
      depth.connect(g.gain);
      osc.connect(g);
      g.connect(pad);
      osc.start();
      lfo.start();
    }
  }
  if (audio.state !== 'running') audio.resume().catch(() => {});
  return true;
}
function note(hz, level, duration, when = 0, output = mixer, attack = 0.015) {
  const t = audio.currentTime + when,
    o = audio.createOscillator(),
    v = audio.createGain();
  o.frequency.value = hz;
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(level, t + attack);
  v.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(v);
  v.connect(output);
  o.start(t);
  o.stop(t + duration + 0.1);
}
function ping(n) {
  if (!audio || !ambient || film.open) return;
  const hz = [440, 554.37, 659.25, 830.61][n];
  note(hz, 0.072, 0.49);
  note(hz * 2, 0.017, 0.25, 0.045);
}
function musicBeat() {
  if (!audio || document.hidden) return;
  const theme = [
    440, 0, 659.25, 0, 830.61, 739.99, 554.37, 0, 329.63, 440, 0, 554.37, 493.88, 0, 369.99, 0
  ];
  const n = beat++ % 16,
    hz = theme[n];
  if (hz) {
    note(hz, 0.087, 3.8, 0, bed, 0.13);
    note(hz * 1.5, 0.023, 2.9, 0.25, bed, 0.15);
  }
  if (n % 4 === 0) note([55, 41.2, 49, 55][n / 4], 0.25, 2.9, 0, bed, 0.16);
}
function syncAudio() {
  const active = !document.hidden && (film.open ? soundtrack && playing : ambient);
  clearInterval(beatTimer);
  if (active && startAudio()) {
    bed.gain.setTargetAtTime(film.open ? 1 : 0.69, audio.currentTime, 0.19);
    if (film.open) beat = Math.floor(playTime / 0.75);
    musicBeat();
    beatTimer = setInterval(musicBeat, film.open ? 750 : 1500);
  } else if (audio) {
    bed.gain.setTargetAtTime(0, audio.currentTime, 0.056);
  }
  soundButton.setAttribute('aria-pressed', ambient);
  soundButton.title = ambient ? '关闭环境声' : '开启环境声';
  changeIcon($('#filmSound'), soundtrack ? 'vol' : 'mute', soundtrack ? '关闭配乐' : '开启配乐');
}
on('#sound', () => {
  ambient = !ambient;
  syncAudio();
  if (ambient) ping(0);
});

// 24-second title sequence. Each cut has a separate framing and a position on the score.
const reel = [
  [0, 5, 1.5, 1.03, 50, 32, PRODUCT.brand + ' ROBOTICS', ''],
  [3, 1, 1.47, 1.17, 61, 30, '01   /   PERCEPTION', '辨别声音的方向'],
  [6.75, 1, 2.65, 2.77, 67, 34, '', ''],
  [7.5, 2, 1.31, 1.04, 68, 44, '02   /   MOTION', '转向声源'],
  [11.25, 2, 2.23, 2.04, 59, 60, '', ''],
  [12, 3, 1.02, 1.22, 49, 33, '03   /   TOUCH', '托住一颗玻璃球'],
  [16.5, 0, 1.28, 1, 60, 30, PRODUCT.model + '   /   ' + PRODUCT.categoryEn, PRODUCT.category],
  [20.25, 5, 1.04, 1, 50, 50, PRODUCT.brand + '   ROBOTICS', PRODUCT.model]
];
const art = $('#filmArt'),
  titles = $('#subtitles'),
  scrub = $('#scrub');
let playTime = 0,
  playing = false,
  filmFrame = 0,
  prevCut = -1,
  lastTick = 0;
const cuts = files.map(src => {
  const picture = new Image();
  picture.src = src;
  picture.alt = '';
  picture.hidden = true;
  art.append(picture);
  return picture;
});
function drawFrame() {
  const t = playTime;
  let k = reel.length - 1;
  while (k > 0 && t < reel[k][0]) k--;
  const [start, id, z0, z1, x, y, label, headingText] = reel[k],
    end = reel[k + 1]?.[0] || 24;
  const u = clamp((t - start) / (end - start), 0, 1),
    image = cuts[id],
    last = k === reel.length - 1;
  if (k !== prevCut) {
    cuts.forEach(pic => (pic.hidden = pic !== image));
    titles.classList.toggle('center', last);
    titles.classList.toggle('intro', !k);
    $('span', titles).textContent = label;
    $('strong', titles).textContent = headingText;
    image.style.objectPosition = x + '% ' + y + '%';
    image.style.transformOrigin = x + '% ' + y + '%';
    film.dataset.cut = k;
    prevCut = k;
  }
  const zoom = reduce.matches ? 1 : z0 + (z1 - z0) * (0.5 * u + 0.5 * (1 - (1 - u) ** 2));
  image.style.transform = 'scale(' + zoom + ')';
  image.style.opacity = last
    ? Math.max(0.16, 0.65 - 1.45 * u)
    : k === 0
      ? clamp(0.16 + t * 0.65, 0.16, 1)
      : '1';
  const a = reduce.matches ? 1 : clamp((t - start - 0.16) * 2.2, 0, 1);
  const fade = last || reduce.matches ? 1 : clamp((end - t) * 3.5, 0, 1);
  titles.style.opacity = a * fade;
  titles.style.translate = '0 ' + (1 - a) * 17 + 'px';
  scrub.value = t;
  scrub.style.setProperty('--played', (t / 24) * 100 + '%');
  $('#elapsed').textContent = '00:' + pad(Math.floor(t));
}
function updatePlayback() {
  changeIcon(
    $('#filmToggle'),
    playing ? 'pause' : playTime >= 24 ? 'again' : 'play',
    playing ? '暂停' : playTime >= 24 ? '重播' : '播放'
  );
}
function advance(t) {
  if (!playing) return;
  playTime = Math.min(24, playTime + Math.max(0, t - lastTick) / 1000);
  lastTick = t;
  drawFrame();
  if (playTime >= 24) {
    playing = false;
    updatePlayback();
    syncAudio();
    return;
  }
  filmFrame = requestAnimationFrame(advance);
}
function toggleFilm() {
  playing = !playing;
  if (playing && playTime >= 24) playTime = 0;
  cancelAnimationFrame(filmFrame);
  lastTick = performance.now();
  drawFrame();
  updatePlayback();
  syncAudio();
  if (playing) filmFrame = requestAnimationFrame(advance);
}
function seekFilm(t) {
  playTime = clamp(t, 0, 24);
  lastTick = performance.now();
  drawFrame();
  updatePlayback();
  if (soundtrack) beat = Math.floor(playTime / 0.75);
}
$$('[data-film]').forEach(
  b =>
    (b.onclick = () => {
      film.showModal();
      playTime = 0;
      prevCut = -1;
      playing = false;
      soundtrack = ambient;
      toggleFilm();
      $('#filmToggle').focus({ preventScroll: true });
    })
);
scrub.addEventListener('input', () => seekFilm(Number(scrub.value)));
on('#filmToggle', toggleFilm);
on('#filmArt', toggleFilm);
on('#filmSound', () => {
  soundtrack = !soundtrack;
  syncAudio();
});
film.addEventListener('close', () => {
  cancelAnimationFrame(filmFrame);
  playing = false;
  syncAudio();
});
document.addEventListener('visibilitychange', () => {
  if (playing && document.hidden) toggleFilm();
  else syncAudio();
});
