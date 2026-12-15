const $ = (q, p = document) => p.querySelector(q);
const $$ = (q, p = document) => [...p.querySelectorAll(q)];
const on = (s, f) => $(s).addEventListener('click', f);
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const changeIcon = (b, id, desc) => {
  b.querySelector('use').setAttribute('href', '#' + id);
  b.setAttribute('aria-label', desc);
  b.title = desc;
};
const pad = n => String(n).padStart(2, '0');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const app = $('#app'),
  root = document.documentElement;
const imgs = $$('.photo img'),
  files = [...imgs.map(e => e.src), $('.figure img').src, 'assets/night.webp'];
const { gallery: names, chapters, specs } = PRODUCT;
// Only the markup assembled below needs entity encoding. Plain text uses textContent.
const htmlText = value =>
  String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
let index = 0,
  lastPart = 1,
  galleryIndex = 0;
const strip = $('.strip'),
  grid = $('#grid');
files.forEach((file, i) => {
  if (i < 4) {
    let b = document.createElement('button');
    b.dataset.go = i;
    b.setAttribute('aria-label', i ? names[i] : '产品概览');
    b.title = i ? names[i] : '产品概览';
    b.innerHTML = '<img draggable="false" alt="">';
    b.firstChild.src = file;
    strip.append(b);
    if (i) {
      const { label: en, title, description: desc, metrics: measure } = chapters[i - 1];
      const stats = measure
        .map(
          ([v, unit, key]) =>
            '<div><dd>' +
            htmlText(v) +
            (unit === '°' ? '°' : unit ? '<small>' + htmlText(unit) + '</small>' : '') +
            '</dd><dt>' +
            htmlText(key) +
            '</dt></div>'
        )
        .join('');
      $('#copy').insertAdjacentHTML(
        'beforeend',
        '<div class="story feature" data-chapter="' +
          i +
          '" hidden><p class="eyebrow">' +
          pad(i) +
          ' &nbsp;/&nbsp; ' +
          htmlText(en) +
          '</p><h2>' +
          htmlText(title) +
          '</h2><p class="summary">' +
          htmlText(desc) +
          '</p><dl class="metrics">' +
          stats +
          '</dl></div>'
      );
    }
  }
  const b = document.createElement('button');
  b.className = 'shot';
  b.dataset.img = i;
  b.innerHTML =
    '<img alt="" loading="lazy" draggable="false"><span><span class="number">' +
    pad(i + 1) +
    '</span>' +
    htmlText(names[i]) +
    icon('diagonal') +
    '</span>';
  b.firstChild.src = file;
  grid.append(b);
});
function closeMenu() {
  $('#menu').setAttribute('aria-expanded', 'false');
  $('#menu').setAttribute('aria-label', '打开菜单');
  app.classList.remove('menuOpen');
}
function changeScreen(id) {
  closeMenu();
  const scene = ['parts', 'home'].includes(id) ? 'showroom' : id;
  const past = app.dataset.screen;
  app.dataset.screen = id;
  $$('.screen').forEach(e => {
    e.hidden = e.id !== scene;
    if (e.hidden) e.scrollTop = 0;
  });
  $$('#nav button').forEach(b => {
    if (b.dataset.nav === id) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  if (past !== id) window.dispatchEvent(new CustomEvent('forma:route', { detail: id }));
}
function show(n, quiet = false) {
  index = (n + 4) % 4;
  if (index) lastPart = index;
  const wasPin = document.activeElement?.classList.contains('pin');
  app.dataset.slide = index;
  changeScreen(index ? 'parts' : 'home');
  $$('.photo').forEach((e, i) => {
    e.classList.toggle('current', i === index);
    e.inert = i !== index;
    e.setAttribute('aria-hidden', i !== index);
  });
  $$('.story').forEach((e, i) => (e.hidden = i !== index));
  $$('.strip button').forEach((e, i) => e.setAttribute('aria-pressed', i === index));
  if (wasPin) $('.strip button[aria-pressed=true]').focus({ preventScroll: true });
  if (!quiet) {
    $('#status').textContent = index ? chapters[index - 1].title : '产品概览';
    ping(index);
  }
}
function sheet(n) {
  $('#specRows').innerHTML = specs[n]
    .map(([k, v]) => '<div><dt>' + htmlText(k) + '</dt><dd>' + htmlText(v) + '</dd></div>')
    .join('');
  $$('[data-spec]').forEach((b, i) => b.setAttribute('aria-pressed', i === n));
}
sheet(0);
show(0, true);
$$('[data-go]').forEach(b => (b.onclick = () => show(Number(b.dataset.go))));
$$('[data-nav]').forEach(
  b =>
    (b.onclick = () => {
      const id = b.dataset.nav;
      if (id === 'home') show(0);
      else if (id === 'parts') show(lastPart);
      else {
        changeScreen(id);
        ping(2);
      }
    })
);
$$('[data-spec]').forEach(b => (b.onclick = () => sheet(+b.dataset.spec)));
on('#prev', () => show(index - 1));
on('#next', () => show(index + 1));
on('#menu', () => {
  if (app.classList.contains('menuOpen')) return closeMenu();
  app.classList.add('menuOpen');
  $('#menu').setAttribute('aria-expanded', 'true');
  $('#menu').setAttribute('aria-label', '关闭菜单');
});
document.addEventListener('click', e => {
  if (!e.target.closest('#top')) closeMenu();
});
window.addEventListener('resize', () => {
  if (innerWidth > 810) closeMenu();
});
function syncFS() {
  const f = !!(document.fullscreenElement || document.webkitFullscreenElement),
    b = $('#fullscreen');
  $('span', b).textContent = f ? '退出全屏' : '全屏体验';
  changeIcon(b, f ? 'exitfull' : 'full', $('span', b).textContent);
}
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $('#fullscreen').hidden = true;
on('#fullscreen', async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    syncFS();
  } catch {
    $('#fullscreen').hidden = true;
  }
});
document.addEventListener('fullscreenchange', syncFS);
document.addEventListener('webkitfullscreenchange', syncFS);
function swipe(el, callback) {
  let start = null;
  el.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0 && !e.target.closest('button,a,input')) {
      start = [e.clientX, e.clientY];
      el.setPointerCapture(e.pointerId);
    }
  });
  el.addEventListener('pointercancel', () => (start = null));
  el.addEventListener('pointerup', e => {
    if (!start || !e.isPrimary) return;
    const x = e.clientX - start[0],
      y = e.clientY - start[1];
    start = null;
    if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.4) callback(x < 0 ? 1 : -1);
  });
}
swipe($('#stage'), d => show(index + d));
const viewer = $('#viewer'),
  film = $('#film'),
  cloud = $('#cloud');
function view(i) {
  galleryIndex = (i + files.length) % files.length;
  const pic = $('#imageCanvas img'),
    n = galleryIndex;
  pic.src = files[n];
  pic.alt = names[n];
  $('#save').href = files[n];
  $('#save').download = PRODUCT.brand + '-' + PRODUCT.model + '-' + pad(n + 1) + '.webp';
  $('#caption').innerHTML = '<b>' + pad(n + 1) + ' / 06</b>' + htmlText(names[n]);
  if (!viewer.open) viewer.showModal();
  if (!reduce.matches)
    pic.animate(
      [
        { opacity: 0.4, transform: 'scale(.99)' },
        { opacity: 1, transform: 'scale(1)' }
      ],
      { duration: 300 }
    );
}
$$('[data-img]').forEach(b => (b.onclick = () => view(+b.dataset.img)));
on('#previousImage', () => view(galleryIndex - 1));
on('#nextImage', () => view(galleryIndex + 1));
swipe($('#imageCanvas'), d => view(galleryIndex + d));
$$('[data-exit]').forEach(b => (b.onclick = () => b.closest('dialog').close()));
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && app.classList.contains('menuOpen')) {
    closeMenu();
    $('#menu').focus();
    return;
  }
  if (e.target.matches('input')) return;
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (cloud.open) {
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      turnCloud(d, e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
    }
    return;
  }
  if (film.open) {
    if (d) {
      e.preventDefault();
      seekFilm(playTime + d * 3);
    }
    if (e.code === 'Space' && !e.target.closest('button')) {
      e.preventDefault();
      toggleFilm();
    }
    return;
  }
  if (!d || app.classList.contains('menuOpen') || app.dataset.screen === 'live') return;
  if (viewer.open) view(galleryIndex + d);
  else if (!$('#showroom').hidden) show(index + d);
  else if (!$('#spec').hidden) {
    const n = (+$('.tabs [aria-pressed=true]').dataset.spec + d + 3) % 3;
    sheet(n);
    $$('[data-spec]')[n].focus();
  }
});
