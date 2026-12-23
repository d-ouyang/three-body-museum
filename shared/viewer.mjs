import { createScene } from './scene.mjs';
import { markers } from './markers.mjs';

const $ = id => document.getElementById(id);
const all = query => Array.from(document.querySelectorAll(query));
const portrait = matchMedia('(max-aspect-ratio: 6/5), (max-width:690px) and (min-height:520px)');
const canvas = $('stage');
const icon = (id, name) => $(id).querySelector('use').setAttribute('href', `#i-${name}`);
const pressed = (id, on) => $(id).setAttribute('aria-pressed', String(on));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const views = ['whole', 'cut', 'apart'];
let mode = 'whole', selected = -1, solo = false, labels = true, hover = -1;
let messageTimer;

function notify(text) {
  clearTimeout(messageTimer);
  $('message').textContent = text;
  $('message').classList.add('present');
  messageTimer = setTimeout(() => $('message').classList.remove('present'), 2800);
}

let sound, volume, recipe;
const DEFAULT_SOUND = { tones: [[48, .54], [72, .26], [96.2, .14], [144.3, .07], [192.5, .04]], chime: [293.66, 392, 440, 493.88, 587.33, 659.25] };

// Opt-in, locally synthesized sound bed: drones plus optional filtered wind.
async function audio() {
  try {
    if (!sound) {
      sound = new AudioContext();
      volume = sound.createGain();
      volume.gain.value = 0;
      volume.connect(sound.destination);
      for (const [hz, amp] of recipe.tones) {
        const wave = sound.createOscillator();
        wave.frequency.value = hz;
        const gain = sound.createGain();
        gain.gain.value = amp;
        wave.connect(gain).connect(volume);
        wave.start();
      }
      if (recipe.wind) {
        const noise = sound.createBuffer(1, sound.sampleRate * 4, sound.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0, last = 0; i < data.length; i++) data[i] = last = last * .985 + (Math.random() * 2 - 1) * .06;
        const wind = sound.createBufferSource();
        wind.buffer = noise;
        wind.loop = true;
        const band = sound.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = recipe.wind.freq ?? 420;
        band.Q.value = recipe.wind.q ?? .6;
        const gust = sound.createGain();
        gust.gain.value = recipe.wind.gain ?? .9;
        const sway = sound.createOscillator(), depth = sound.createGain();
        sway.frequency.value = .11;
        depth.gain.value = (recipe.wind.gain ?? .9) * .55;
        sway.connect(depth).connect(gust.gain);
        wind.connect(band).connect(gust).connect(volume);
        wind.start();
        sway.start();
      }
    }
    const on = $('sound').getAttribute('aria-pressed') === 'false';
    if (on) await sound.resume();
    volume.gain.setTargetAtTime(on ? .105 : 0, sound.currentTime, .14);
    pressed('sound', on);
    icon('sound', on ? 'audio' : 'silent');
    $('sound').dataset.tip = on ? '关闭环境音' : '开启环境音';
  } catch { notify('当前浏览器无法开启环境音'); }
}

function chime(index) {
  if (!sound || $('sound').getAttribute('aria-pressed') !== 'true') return;
  const osc = sound.createOscillator(), gain = sound.createGain();
  const now = sound.currentTime;
  osc.frequency.value = recipe.chime[index % recipe.chime.length];
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(.18, now + .021);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .72);
  osc.connect(gain).connect(volume);
  osc.start(now);
  osc.stop(now + .73);
}

function run(exhibit) {
  const { catalog, text } = exhibit;
  const words = text.hint;
  const hud = markers(exhibit, choose, highlight, () => ({ mode, labels, solo, selected, hover, effect: state.effect, dragging: state.dragging }));
  const world = createScene(canvas, exhibit, hud, () => { $('failure').hidden = false; });
  const state = world.state;
  const buttons = all('.modes button');

  function layout(reset = false) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const tall = portrait.matches;
    const dossier = $('dossier').getBoundingClientRect();
    const tools = document.querySelector('.tools').getBoundingClientRect();
    const bar = document.querySelector('.bar').getBoundingClientRect();
    const bottomControl = $('depth').hidden ? document.querySelector('footer') : $('depth');
    const bottom = bottomControl.getBoundingClientRect().top;
    const edge = Math.min(w, h) * .027;
    let box;
    if (tall) {
      box = {
        left: w * .045, right: w * .955,
        top: solo ? bar.bottom + 10 : dossier.bottom + 11,
        bottom: solo ? dossier.top - 14 : Math.min(bottom, tools.top) - 13
      };
    } else {
      const infoWidth = mode === 'whole' ? Math.max(document.querySelector('.facts').offsetWidth, 240) : dossier.width;
      box = {
        left: Math.max(dossier.left + infoWidth + edge, w * .27),
        right: tools.left - edge,
        top: bar.bottom + (mode === 'whole' ? h * .064 : edge),
        bottom: bottom - (mode === 'whole' ? h * .032 : edge * .6)
      };
    }
    world.layout(box, mode, tall, solo ? selected : -1, reset);
    zoom(state.zoom);
  }

  function highlight(id) {
    if (hover === id) return;
    hover = id;
    state.hover = mode === 'whole' || solo ? -1 : id;
    all('.row').forEach(row => row.classList.toggle('active', Number(row.dataset.part) === id));
    world.request();
  }
  function updateRange() {
    const value = Math.round(100 * (mode === 'cut' ? state.slice : state.spread));
    $('range').value = value;
    $('amount').value = value + '%';
    $('range').style.setProperty('--value', value + '%');
  }

  function display(reset = false) {
    const detail = selected !== -1;
    state.selected = selected;
    highlight(-1);
    $('app').dataset.view = mode;
    $('app').classList.toggle('has-detail', detail);
    $('app').classList.toggle('single', solo);
    $('overview').hidden = mode !== 'whole';
    $('directory').hidden = detail || mode === 'whole';
    $('detail').hidden = !detail;
    $('depth').hidden = solo || mode === 'whole';
    $('depth').querySelector('label').textContent = mode === 'cut' ? '剖切深度' : '拆解间距';
    $('mode-name').textContent = mode === 'cut' ? '四维剖视' : '结构拆解';
    $('hint-action').textContent = mode === 'whole' ? words.whole : solo ? '点击返回结构' : words.inside;
    $('labels').disabled = solo;
    $('hud').classList.toggle('quiet', !labels || solo);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(mode === button.dataset.view)));
    if (detail) {
      const part = catalog[selected];
      $('part-id').textContent = `${part.digit} / ${String(catalog.length).padStart(2, '0')}`;
      $('source').textContent = part.tag;
      $('part-title').textContent = part.title;
      $('description').textContent = part.detail;
      $('note').textContent = part.note;
      $('solo').querySelector('span').textContent = solo ? '查看整体' : '单独查看';
      icon('solo', solo ? 'layers' : 'focus');
      $('back').querySelector('span').textContent = solo && !portrait.matches ? '返回结构' : '返回目录';
    }
    canvas.setAttribute('aria-label', mode === 'whole' ? text.canvas.whole :
      solo ? `${catalog[selected].title}，拖动旋转，点击返回` : text.canvas.inside);
    updateRange();
    layout(reset);
  }

  function spin(on) {
    state.auto = on;
    pressed('rotate', on);
    $('rotate').dataset.tip = on ? '停止旋转' : '自动旋转';
    world.request();
  }
  function change(view, part = -1) {
    mode = view;
    selected = part;
    solo = selected >= 0 && portrait.matches;
    state.spread = view === 'apart' ? 1 : 0;
    state.slice = view === 'cut' ? .5 : 0;
    spin(false);
    chime(views.indexOf(view));
    display(true);
  }
  function choose(id) {
    if (mode === 'whole') { change('cut', id); return; }
    const wasSolo = solo;
    solo = portrait.matches || selected === id || solo;
    selected = id;
    if (mode === 'apart' && state.spread < .35) state.spread = 1;
    if (mode === 'cut' && state.slice < .3 && id !== 0) state.slice = .5;
    if (mode === 'cut' && id === 0 && state.slice > .8) state.slice = .5;
    spin(false);
    chime(id);
    display(solo || wasSolo);
  }
  function back() {
    const wasSolo = solo;
    if (!solo || portrait.matches) selected = -1;
    solo = false;
    spin(false);
    display(wasSolo);
  }
  function activate(id) {
    if (solo) { back(); return; }
    if (id < 0) { if (selected !== -1) back(); return; }
    if (mode === 'whole') change('apart');
    else choose(id);
  }
  function zoom(value) {
    state.zoom = clamp(value, .45, 4.6);
    $('closer').disabled = state.zoom >= 4.6;
    $('farther').disabled = state.zoom <= .45;
    world.request();
  }
  function restore() { spin(false); layout(true); }

  for (const list of [$('part-list'), $('compact-list')]) {
    for (const [id, part] of catalog.entries()) {
      const button = document.createElement('button');
      button.className = 'row';
      button.dataset.part = id;
      button.innerHTML = `<span class="number">${part.digit}</span>${part.title}<svg class="icon"><use href="#i-next"/></svg>`;
      button.addEventListener('pointerenter', () => highlight(id));
      button.addEventListener('pointerleave', () => highlight(-1));
      button.addEventListener('click', () => { $('list-sheet').close(); choose(id); });
      list.append(button);
    }
  }
  buttons.forEach(btn => btn.addEventListener('click', () => change(btn.dataset.view)));
  $('range').addEventListener('input', e => {
    const fraction = Number(e.target.value) / 100;
    if (mode === 'cut') state.slice = fraction;
    if (mode === 'apart') state.spread = fraction;
    updateRange();
    world.request();
  });
  $('back').onclick = back;
  $('solo').onclick = () => { solo = !solo; spin(false); display(true); };
  $('prev').onclick = () => choose((selected + catalog.length - 1) % catalog.length);
  $('next').onclick = () => choose((selected + 1) % catalog.length);
  $('rotate').onclick = () => spin(!state.auto);
  $('reset').onclick = restore;
  $('closer').onclick = () => zoom(state.zoom * 1.2);
  $('farther').onclick = () => zoom(state.zoom / 1.2);
  $('labels').onclick = () => {
    labels = !labels;
    pressed('labels', labels);
    $('labels').dataset.tip = labels ? '隐藏标注' : '显示标注';
    world.request();
  };
  $('field').onclick = () => {
    const active = state.effect = !state.effect;
    const fx = text.effect;
    $('field').setAttribute('aria-checked', String(active));
    $('field').dataset.tip = active ? fx.tipOn : fx.tipOff;
    const status = $('effect-state');
    if (status) {
      status.replaceChildren(Object.assign(document.createElement('span'), { textContent: active ? fx.stateOn : fx.stateOff }));
      if (active) status.firstChild.style.color = 'var(--signal)';
    }
    notify(active ? fx.notifyOn : fx.notifyOff);
    chime(active ? 5 : 0);
    world.request();
  };
  all('[data-axis]').forEach(btn => {
    btn.onclick = () => { spin(false); world.face(btn.dataset.axis); zoom(1); };
  });
  $('sound').onclick = audio;
  $('open-list').onclick = () => $('list-sheet').showModal();
  $('help').onclick = () => $('about').showModal();
  all('dialog').forEach(modal => {
    modal.querySelector('.dismiss').onclick = () => modal.close();
    modal.addEventListener('click', e => {
      if (e.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
    });
  });
  $('fullscreen').hidden = !document.fullscreenEnabled;
  $('fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { notify('当前窗口不支持全屏'); }
  };
  document.addEventListener('fullscreenchange', () => {
    icon('fullscreen', document.fullscreenElement ? 'shrink' : 'full');
    $('fullscreen').dataset.tip = document.fullscreenElement ? '退出全屏' : '全屏';
    $('fullscreen').setAttribute('aria-label', $('fullscreen').dataset.tip);
  });
  if (matchMedia('(pointer:coarse)').matches) document.querySelector('.scroll-hint').textContent = '双指缩放';

  const pointers = new Map();
  let origin, multi = false, lastHover = 0;
  function distance() {
    const [a, b] = pointers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) { multi = false; origin = { x: e.clientX, y: e.clientY }; }
    else { multi = state.dragging = true; spin(false); }
  });
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType !== 'mouse' || e.timeStamp - lastHover < 60 || state.dragging) return;
      lastHover = e.timeStamp;
      const id = world.pick(e.clientX, e.clientY);
      canvas.classList.toggle('on-object', id >= 0);
      highlight(id);
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    const previous = pointers.size === 2 ? distance() : 0;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) { zoom(state.zoom * distance() / previous); return; }
    if (!state.dragging && Math.hypot(p.x - origin.x, p.y - origin.y) < 5) return;
    if (!state.dragging) { state.dragging = true; canvas.classList.add('dragging'); spin(false); highlight(-1); }
    const speed = Math.PI / Math.min(525, canvas.clientWidth * .81);
    world.rotate(dx * speed, dy * speed);
  });
  function finish(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (pointers.size) return;
    const tap = e.type === 'pointerup' && !multi && !state.dragging && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 5;
    state.dragging = false;
    canvas.classList.remove('dragging');
    if (tap) activate(world.pick(e.clientX, e.clientY));
    world.request();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, finish);
  canvas.addEventListener('pointerleave', () => highlight(-1));
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(state.zoom * Math.exp(-e.deltaY * (e.deltaMode ? .055 : e.ctrlKey ? .01 : .0015)));
  }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (e.target === $('range') && e.key.startsWith('Arrow')) return;
    if (e.key === 'Escape') {
      if (selected !== -1) back();
      else if (mode !== 'whole') change('whole');
      else restore();
    } else if (['1', '2', '3'].includes(e.key)) change(views[+e.key - 1]);
    else if (e.key.toLowerCase() === 'r') restore();
    else if (e.key === ' ' && !e.target.closest('button:focus-visible')) spin(!state.auto);
    else if (e.key === '=' || e.key === '+') zoom(state.zoom * 1.2);
    else if (e.key === '-') zoom(state.zoom / 1.2);
    else if (e.key === 'Enter' && e.target === canvas) {
      if (mode === 'whole') change('apart');
      else activate(selected >= 0 ? selected : exhibit.enterPart ?? 2);
    } else if (e.key.startsWith('Arrow')) {
      spin(false);
      world.rotate(e.key === 'ArrowRight' ? .17 : e.key === 'ArrowLeft' ? -.17 : 0,
        e.key === 'ArrowDown' ? .17 : e.key === 'ArrowUp' ? -.17 : 0);
    } else return;
    e.preventDefault();
  });

  let previousPortrait = portrait.matches;
  const resize = new ResizeObserver(() => {
    const switched = previousPortrait !== portrait.matches;
    previousPortrait = portrait.matches;
    if (switched && portrait.matches && selected >= 0) solo = true;
    if (switched) display(true);
    else layout(false);
  });
  resize.observe($('app'));
  display(true);
}

export function start(exhibit) {
  recipe = { ...DEFAULT_SOUND, ...exhibit.sound };
  $('retry').onclick = () => location.reload();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('failure').hidden = false; });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  try { run(exhibit); }
  catch (error) {
    console.error(error);
    $('failure').hidden = false;
  }
}
