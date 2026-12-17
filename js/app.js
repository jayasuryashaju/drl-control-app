'use strict';
(() => {
const SVC = '6e0f0001-3c1b-4d2a-9b8e-2f5d1a7c4b00', U = n => `6e0f000${n}-3c1b-4d2a-9b8e-2f5d1a7c4b00`;
// firmware releases are published by the firmware repo's build (ui/firmware/)
const FW_BASE = 'https://raw.githubusercontent.com/jayasuryashaju/bike-drl-controller/main/ui/firmware/';
const enc = new TextEncoder(), dec = new TextDecoder();
const $ = id => document.getElementById(id);
const app = $('app');

const MODES = [
  ['Solid', 'Colour 1', 'var(--a)'], ['Gradient', 'Colour 1 to 2', 'linear-gradient(90deg,var(--a),var(--b),var(--a))'],
  ['Breathe', 'Colour 1, slow fade', 'linear-gradient(90deg,#000,var(--a),#000,var(--a),#000)'], ['Colour cycle', 'Colours 1, 2, 3 in turn', 'linear-gradient(90deg,var(--a),var(--b),var(--c),var(--a))'],
  ['Hue cycle', 'Whole rainbow, one colour at a time', 'linear-gradient(90deg,red,lime,blue,red)'], ['Rainbow', 'Size sets the band width', 'linear-gradient(90deg,red,orange,yellow,lime,cyan,blue,violet,red)'],
  ['Wipe', 'Colours 1 and 2 take turns', 'linear-gradient(90deg,var(--a) 25%,var(--b) 25% 50%,var(--a) 50% 75%,var(--b) 75%)'], ['Comet', 'Colour 1 head, colour 2 glow', 'linear-gradient(90deg,#000,var(--a) 45%,#000 50%,var(--a) 95%,#000)'],
  ['Scanner', 'Bouncing eye, size sets width', 'linear-gradient(90deg,#000 15%,var(--a) 25%,#000 35%,#000 65%,var(--a) 75%,#000 85%)'], ['Chase', 'Colour 1 stripes on colour 2', 'repeating-linear-gradient(90deg,var(--a) 0 8px,var(--b) 8px 16px)'],
  ['Twinkle', 'Colour 1 sparks on colour 2', 'radial-gradient(circle,var(--a) 2px,transparent 3px) 0 0/13px 9px,var(--b)'], ['Fire', 'Flames rise from the bottom', 'linear-gradient(90deg,#300,#f20,#fa0,#ffd,#fa0,#f20,#300)'],
  ['Wave', 'Colour 1 waves', 'repeating-linear-gradient(90deg,#000,var(--a) 14px,#000 28px)'], ['Dual wave', 'Waves of colour 1 and 2', 'repeating-linear-gradient(90deg,var(--a),var(--b) 14px,var(--a) 28px)'],
  ['Pulse', 'Pulses run upward, size sets the gap', 'repeating-linear-gradient(90deg,#000 0 14px,var(--a) 18px,#000 22px)'], ['Meteor', 'Rising meteors, crackling trail', 'linear-gradient(90deg,#000,var(--a) 42%,#fff 48%,#000 50%,var(--a) 92%,#fff 98%,#000)'],
  ['Aurora', 'Colours 1, 2, 3 drifting', 'linear-gradient(90deg,var(--a),var(--b),var(--c),var(--b),var(--a))'], ['Plasma', 'Shifting rainbow clouds', 'linear-gradient(90deg,#f0a,#80f,#0cf,#0f8,#fd0,#f0a)'],
  ['Heartbeat', 'Colour 1 lub-dub', 'linear-gradient(90deg,#000 10%,var(--a) 15%,#000 20%,var(--a) 27%,#000 32%,#000 60%,var(--a) 65%,#000 70%,var(--a) 77%,#000 82%)'], ['Bounce', 'Colour 1 and 2 balls bounce', 'radial-gradient(circle at 25% 50%,var(--a) 4px,transparent 5px),radial-gradient(circle at 70% 50%,var(--b) 4px,transparent 5px),#000'],
  ['Glitter', 'Colour 1 with white glints', 'radial-gradient(circle,#fff 1.5px,transparent 2.5px) 0 0/14px 9px,var(--a)'], ['Candle', 'Soft flicker, size sets depth', 'linear-gradient(90deg,var(--a),color-mix(in srgb,var(--a) 55%,#000),var(--a),color-mix(in srgb,var(--a) 75%,#000),var(--a))'],
  ['Stacker', 'Colour 2 blocks stack in colour 1', 'linear-gradient(90deg,var(--a) 30%,#000 30% 38%,var(--b) 38% 46%,#000 46% 80%,var(--a) 80%)'], ['Colour flow', 'Colours 1, 2, 3 flowing', 'linear-gradient(90deg,var(--a),var(--b),var(--c),var(--a))'],
  // split effects (firmware 1.3+): left side colour 1, right side colour 2
  ['Split', 'Left and right in their own colour, size softens the join', 'linear-gradient(90deg,var(--a) 50%,var(--b) 50%)'], ['Split breathe', 'Each side breathes in turn', 'linear-gradient(90deg,#000,var(--a) 25%,#000 50%,var(--b) 75%,#000)'],
  ['Alternate flash', 'Double flash left, then right', 'linear-gradient(90deg,var(--a) 0 10%,#000 10% 14%,var(--a) 14% 24%,#000 24% 50%,var(--b) 50% 60%,#000 60% 64%,var(--b) 64% 74%,#000 74%)'], ['Split comet', 'A comet climbs each side, size sets the tail', 'linear-gradient(90deg,#000,var(--a) 45%,#000 50%,var(--b) 55%,#000)'],
  ['Split wave', 'Waves run up each side', 'repeating-linear-gradient(90deg,#000,var(--a) 7px,#000 14px),linear-gradient(90deg,transparent 50%,var(--b) 50%)'], ['Colour swap', 'The sides trade colours back and forth', 'linear-gradient(90deg,var(--a),var(--b) 50%,var(--a))']];
const SPLIT = 24;  // modes from here on give each side its own colour
const STARTS = [['None', 'Fade straight in'], ['Rise', 'Fills bottom-up, then a flash'], ['Descend', 'Fills top-down, then a flash'], ['Comet fill', 'Two comets, then fill'], ['Rainbow fill', 'Rainbow sweep into colour'], ['Scanner', 'Bouncing eye, then open'], ['Heartbeat', 'Two beats, then on'], ['Sparkle', 'Pixels light at random'], ['Sequential', 'Stepped fill, twice'], ['Ignite', 'Neon-tube flicker on'],
  ['Power charge', 'Three surges, then a flash'], ['Converge', 'Ends and top meet halfway'], ['Deep breath', 'Two slow breaths, then on'], ['Sweep', 'Left to right across, glint back'], ['Glitch', 'Digital noise locks in'], ['Hyperspace', 'Streaks speed up, white-out'], ['Stack', 'Six blocks drop and stack'], ['Laser', 'Beam etches up, down, up'], ['Shockwave', 'Rings burst from the top']];
const PRESETS = [
  ['DRL white', { mode: 0, c1: '#ffffff' }], ['Ice blue', { mode: 0, c1: '#8fdcff' }], ['Amber', { mode: 0, c1: '#ff9a1f' }],
  ['Blue breathe', { mode: 2, c1: '#1f6bff', speed: 60 }], ['Rainbow flow', { mode: 5, mirror: true, speed: 90, int: 110 }],
  ['Ember', { mode: 11, speed: 120, int: 150 }], ['Starlight', { mode: 10, c1: '#ffffff', c2: '#0a3cff', int: 110 }], ['Red scanner', { mode: 8, c1: '#ff0000', c2: '#000000', speed: 120, int: 70 }],
  ['Northern lights', { mode: 16, c1: '#00ff8c', c2: '#1f6bff', c3: '#a03cff', speed: 70, int: 90 }, 16], ['Diamond', { mode: 20, c1: '#ffffff', speed: 120, int: 90 }, 20], ['Candlelight', { mode: 21, c1: '#ff8a1f', speed: 90, int: 110 }, 21],
  ['Ice and fire', { mode: 24, c1: '#00a0ff', c2: '#ff2a00', int: 60 }, 24], ['Police', { mode: 26, c1: '#ff0000', c2: '#0040ff', speed: 140, int: 40 }, 26], ['Twin comets', { mode: 27, c1: '#00ff6a', c2: '#ff2fa0', speed: 110, int: 90 }, 27]];
const SW = ['#ffffff', '#fff1d6', '#ffd9a0', '#8fdcff', '#00c8ff', '#1f6bff', '#3a2bff', '#7a3cff', '#c03cff', '#ff2fa0', '#ff0040', '#ff0000', '#ff5a00', '#ff9a1f', '#ffd400', '#b6ff00', '#00ff6a', '#00ffc8', '#000000'];
const PINS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 20, 21];
const SCREENS = ['home', 'effects', 'colours', 'startup', 'device'];

let S = { mode: 0, startup: 1, bri: 200, speed: 110, int: 128, ss: 128, c1: '#ffffff', c2: '#00a0ff', c3: '#ff2a00', sc: '#ffffff', mirror: true, rev: false, gc: true, maxmA: 2500, no: 35, ni: 30, po: 4, pi: 4, of: true, ro: true, ri: false, co: 0, name: 'DRL-Headlight', v: '' };
let dev = null, ch = {}, connected = false, authed = false, slot = 'c1', latest = null;
let otaBusy = false, otaCancel = false, otaFail = null, reconnecting = false, built = '', presetsFor = -1, gotFrame = false;

// ---------- toast ----------
let tt;
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600) }

// ---------- navigation (hash based, so the phone's back button works) ----------
function go(name, push = true) {
  if (!SCREENS.includes(name)) name = 'home';
  if (app.dataset.screen === name && push) return;
  app.dataset.screen = name;
  for (const b of document.querySelectorAll('[data-s]')) b.dataset.s === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  for (const s of document.querySelectorAll('.screen')) {
    const on = s.dataset.screen === name;
    s.classList.toggle('on', on);
    if (on) [...s.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10)));
  }
  $('screens').scrollTop = 0; stageFit();
  if (push) history.pushState({ s: name }, '', name === 'home' ? location.pathname : '#' + name);
}
addEventListener('popstate', () => go(location.hash.slice(1) || 'home', false));

// ---------- GATT plumbing: one operation at a time ----------
let gq = Promise.resolve();
function gatt(fn) { const p = gq.then(fn); gq = p.catch(() => { }); return p }
const waiters = [];
function waitEvt(pred, ms = 2500) {
  return new Promise((res, rej) => {
    const w = { pred, res }; waiters.push(w);
    setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); rej(new Error('No reply from the controller')) } }, ms);
  });
}
function send(o) { return gatt(() => ch.cmd.writeValueWithResponse(enc.encode(JSON.stringify(o)))) }
async function request(o, pred, ms) {
  const w = waitEvt(pred, ms); await send(o);
  try { return await w } catch (err) {  // notification lost? the reply is still readable
    const v = await gatt(() => ch.evt.readValue()); let j; try { j = JSON.parse(dec.decode(v)) } catch { }
    if (j && pred(j)) { if (j.r === 'ota' && !j.ok) otaFail = j.m || 'Update failed'; return j }
    throw err;
  }
}
function onEvt(e) {
  let j; try { j = JSON.parse(dec.decode(e.target.value)) } catch { return }
  for (const w of [...waiters]) if (w.pred(j)) { waiters.splice(waiters.indexOf(w), 1); w.res(j) }
  if (j.r === 'ota' && !j.ok) otaFail = j.m || 'Update failed';
  if (j.r === 'set' && j.m) toast(j.m);
  if (j.r === 'auth' && !j.ok && j.m) showPin(j.m);
}
function onFrame(e) {
  const v = e.target.value;
  gotFrame = true; setTag();
  Lamp.frame(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), S.bri / 255);
}
async function readState() {
  const v = await gatt(() => ch.state.readValue());
  try { Object.assign(S, JSON.parse(dec.decode(v))) } catch { }
  authed = !!S.auth; syncUI();
}

// ---------- connection ----------
async function connect() {
  if (!navigator.bluetooth) { $('noBt').hidden = false; toast("This browser can't use Bluetooth"); return }
  if (connected) { dev.gatt.disconnect(); return }
  try {
    if (!dev) {
      dev = await navigator.bluetooth.requestDevice({ filters: [{ services: [SVC] }], optionalServices: [SVC] });
      dev.addEventListener('gattserverdisconnected', onDisc);
    }
    await linkUp();
  } catch (err) { if (err.name !== 'NotFoundError') toast(err.message); setConn() }
}
async function linkUp() {
  setConn('busy', 'Connecting…');
  const srv = await dev.gatt.connect();
  const svc = await srv.getPrimaryService(SVC);
  for (const [k, n] of [['state', 2], ['cmd', 3], ['evt', 4], ['ota', 5], ['frame', 6]]) ch[k] = await svc.getCharacteristic(U(n));
  ch.evt.addEventListener('characteristicvaluechanged', onEvt);
  ch.frame.addEventListener('characteristicvaluechanged', onFrame);
  await ch.evt.startNotifications();
  await ch.frame.startNotifications();
  connected = true;
  await readState();
  await unlock(localStorage.getItem('drl-pin') || '1234', true);
}
function onDisc() {
  connected = false; authed = false; gotFrame = false; syncUI();
  Lamp.idle(S.sc, S.c1, S.bri / 255);
  if (!otaBusy && !reconnecting) toast('Disconnected');
}
async function unlock(pin, silent) {
  const r = await request({ auth: pin }, j => j.r === 'auth');
  if (r.ok) { authed = true; try { localStorage.setItem('drl-pin', pin) } catch { } $('pinModal').hidden = true; await readState(); toast('Connected to ' + S.name) }
  else if (silent) showPin(); else $('pinErr').textContent = 'Wrong PIN. Try again.';
  setConn();
}
function showPin(m) { $('pinErr').textContent = m && m !== 'PIN required' ? m : ''; $('pinModal').hidden = false; $('pinIn').value = ''; setTimeout(() => $('pinIn').focus(), 50) }
function setConn(cls, txt) {
  const live = connected && authed;
  const b = $('connect');
  b.className = 'conn ' + (cls || (connected ? (authed ? 'on' : 'busy') : 'off'));
  $('connTxt').textContent = txt || (connected ? (authed ? 'Connected' : 'Locked') : 'Connect');
  b.setAttribute('aria-label', connected ? 'Disconnect' : 'Connect to the headlight');
  $('ctl').disabled = !live;
  app.classList.toggle('connected', live);
  $('abName').textContent = connected ? S.name : 'DRL Control';
  $('abSub').textContent = txt || (connected ? (authed ? `v${S.v} · ${S.no + S.ni} LEDs` : 'Enter PIN to unlock') : 'Not connected');
  $('dcName').textContent = connected ? S.name : 'Not connected';
  $('dcSub').textContent = connected ? `Firmware v${S.v} · ${S.no} + ${S.ni} LEDs` : 'ESP32-C3 · Bluetooth LE';
  setTag();
}
function setTag() {
  const live = connected && gotFrame;
  $('tag').classList.toggle('live', live);
  $('tag').lastElementChild.textContent = live ? 'Live from the bike' : connected ? 'Connected' : 'Preview';
}

// ---------- settings writes (coalesced while dragging) ----------
let pend = {}, timer = null;
function set(k, v) { S[k] = v; pend[k] = v; if (!timer) timer = setTimeout(flush, 70); syncUI(); if (!connected) Lamp.idle(S.sc, S.c1, S.bri / 255) }
function setMany(o) { for (const k in o) set(k, o[k]) }
async function flush() { timer = null; const o = pend; pend = {}; if (!connected || !authed) return; try { await send({ set: o }) } catch (e) { toast(e.message) } }
async function cmd(o, label) {
  if (!connected || !authed) return toast('Connect first');
  try { const r = await request(o, j => j.r === o.cmd || j.r === 'err'); toast(r.ok ? label : (r.m || 'That didn’t work')) } catch (e) { toast(e.message) }
}

// ---------- building the UI ----------
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e }
function tile(label, sub, sw, on, click) {
  const b = el('button', 'tile'); b.type = 'button'; b.setAttribute('aria-pressed', on);
  b.append(el('b', null, '')); b.firstChild.textContent = label;
  const s = el('small'); s.textContent = sub; b.append(s);
  if (sw) { const w = el('span', 'sw'); w.style.background = sw; w.style.backgroundSize = '200% 100%'; b.append(w) }
  b.onclick = click; return b;
}
function buildStatic() {
  // phone tab bar mirrors the desktop sidebar
  for (const b of $('nav').children) { const c = b.cloneNode(true); c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); $('tabbar').append(c) }
  for (const b of document.querySelectorAll('[data-s]')) b.onclick = () => go(b.dataset.s);
  for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => go(b.dataset.go);
  for (const id of ['po', 'pi']) $(id).innerHTML = PINS.map(p => `<option value="${p}">GPIO ${p}${p === 8 ? ' (on-board LED)' : ''}</option>`).join('');
  const pal = $('swatches');
  for (const c of SW) { const b = el('button'); b.type = 'button'; b.style.background = c; b.dataset.c = c; b.setAttribute('aria-label', 'Colour ' + c); pal.append(b) }
  const cu = el('button', 'custom', '<input type="color" aria-label="Custom colour">'); cu.type = 'button'; pal.append(cu);
  cu.querySelector('input').oninput = e => set(slot, e.target.value);
  pal.onclick = e => { const c = e.target.dataset.c; if (c) set(slot, c) };
}
function buildLists(nm, ns) {
  const m = $('modes'), ms = $('modesSplit'); m.innerHTML = ''; ms.innerHTML = '';
  MODES.slice(0, nm).forEach(([n, h, sw], i) => (i >= SPLIT ? ms : m).append(tile(n, h, sw, S.mode === i, () => set('mode', i))));
  $('splitBox').hidden = nm <= SPLIT;
  const s = $('startups'); s.innerHTML = '';
  STARTS.slice(0, ns).forEach(([n, h], i) => s.append(tile(n, h, null, S.startup === i, () => set('startup', i))));
  const p = $('presets'); p.innerHTML = '';
  PRESETS.filter(x => (x[2] || 0) < nm).forEach(([n, o]) => {
    const b = el('button', 'look'); b.type = 'button';
    const v = el('span', 'lv');
    const look = { ...S, ...o };
    v.style.cssText = `--a:${look.c1};--b:${look.c2};--c:${look.c3};background:${MODES[o.mode][2]};background-size:200% 100%`;
    b.append(v, el('b')); b.lastChild.textContent = n;
    b.onclick = () => { if (!authed) return toast('Connect first'); setMany(o); toast(n) };
    p.append(b);
  });
}
function syncUI() {
  const st = document.documentElement.style;
  st.setProperty('--a', S.c1); st.setProperty('--b', S.c2); st.setProperty('--c', S.c3); st.setProperty('--sc', S.sc);
  // only offer what the connected firmware has (older controllers report fewer)
  const nm = Math.min(MODES.length, S.nm || MODES.length), ns = Math.min(STARTS.length, S.ns || STARTS.length);
  const key = nm + '/' + ns;
  if (built !== key) { built = key; buildLists(nm, ns) }
  [...$('modes').children, ...$('modesSplit').children].forEach((b, i) => b.setAttribute('aria-pressed', S.mode === i));
  $('leftCol').value = S.c1; $('rightCol').value = S.c2;
  [...$('startups').children].forEach((b, i) => b.setAttribute('aria-pressed', S.startup === i));
  const fx = MODES[S.mode] || MODES[0], stt = STARTS[S.startup] || STARTS[0];
  $('nowFx').textContent = fx[0]; $('nowFxSw').style.background = fx[2]; $('nowSt').textContent = stt[0];
  $('nbName').textContent = fx[0]; $('modeHint').textContent = fx[0] + ': ' + fx[1] + '.';

  const slots = $('slots');
  if (!slots.children.length) {
    for (const k of ['c1', 'c2', 'c3']) {
      const d = el('button', 'slot', '<span class="big"></span><b></b><small></small>'); d.type = 'button'; d.dataset.k = k;
      d.onclick = () => { slot = k; syncUI() }; slots.append(d);
    }
  }
  const split = S.mode >= SPLIT, names = { c1: split ? 'Left side' : 'Colour 1', c2: split ? 'Right side' : 'Colour 2', c3: 'Colour 3' };
  for (const d of slots.children) {
    const k = d.dataset.k; d.setAttribute('aria-pressed', slot === k); d.querySelector('b').textContent = names[k];
    d.querySelector('.big').style.background = S[k]; d.querySelector('.big').style.setProperty('--glow', S[k] + '88');
    d.querySelector('small').textContent = S[k];
  }
  for (const b of $('swatches').querySelectorAll('[data-c]')) b.setAttribute('aria-pressed', b.dataset.c.toLowerCase() === String(S[slot]).toLowerCase());

  for (const k of ['bri', 'speed', 'int', 'ss']) { const e = $(k); if (document.activeElement !== e) e.value = S[k]; e.style.setProperty('--p', (S[k] / e.max * 100) + '%') }
  $('briO').value = Math.round(S.bri / 255 * 100) + '%'; $('speedO').value = S.speed; $('intO').value = S.int; $('ssO').value = S.ss;
  $('sc').value = S.sc;
  for (const k of ['mirror', 'rev', 'of', 'ro', 'ri', 'gc']) $(k).checked = !!S[k];
  for (const k of ['no', 'ni', 'maxmA', 'po', 'pi', 'co', 'name']) if (document.activeElement !== $(k)) $(k).value = S[k];
  $('devSub').textContent = `${S.no} outer and ${S.ni} inner LEDs on GPIO ${S.po}${S.pi !== S.po ? ' and ' + S.pi : ''}, synced as one.`;
  $('fwDev').textContent = S.v ? 'v' + S.v : '–';
  if (lastLayout !== S.no + '/' + S.ni) { lastLayout = S.no + '/' + S.ni; Lamp.layout(S.no, S.ni) }
  Lamp.brightness(S.bri / 255);
  setConn(); checkUpdate();
}
let lastLayout = '';

function bindInputs() {
  for (const k of ['bri', 'speed', 'int', 'ss']) $(k).oninput = e => set(k, +e.target.value);
  $('sc').oninput = e => set('sc', e.target.value);
  $('leftCol').oninput = e => set('c1', e.target.value);
  $('rightCol').oninput = e => set('c2', e.target.value);
  $('swapSides').onclick = () => setMany({ c1: S.c2, c2: S.c1 });
  for (const k of ['mirror', 'rev', 'of', 'ro', 'ri', 'gc']) $(k).onchange = e => set(k, e.target.checked);
  for (const k of ['po', 'pi', 'co']) $(k).onchange = e => set(k, +e.target.value);
  for (const k of ['no', 'ni', 'maxmA']) $(k).onchange = e => { const v = +e.target.value; if (v >= (k === 'maxmA' ? 0 : 1)) set(k, v); else syncUI() };
  $('connect').onclick = $('offConnect').onclick = connect;
  $('playBtn').onclick = $('play2').onclick = () => { if (!connected) { Lamp.idle(S.sc, S.c1, S.bri / 255, true); return toast('Preview only. Connect to play it on the bike') } cmd({ cmd: 'play' }, 'Playing the power-on sequence') };
  $('saveBtn').onclick = () => cmd({ cmd: 'save' }, 'Saved as the default');
  $('testBtn').onclick = () => cmd({ cmd: 'test', on: true }, 'Wiring test running for 30 s');
  $('testOff').onclick = () => cmd({ cmd: 'test', on: false }, 'Test stopped');
  $('reboot').onclick = () => cmd({ cmd: 'reboot' }, 'Restarting the controller');
  let armed = 0;
  $('factory').onclick = () => {
    if (Date.now() - armed > 4000) { armed = Date.now(); $('factory').textContent = 'Tap again to reset'; setTimeout(() => $('factory').textContent = 'Factory reset', 4000); return }
    cmd({ cmd: 'factory' }, 'Reset to defaults, restarting');
  };
  $('saveDev').onclick = async () => {
    const o = {}, nm = $('name').value.trim(), np = $('newpin').value.trim();
    if (nm && nm !== S.name) o.name = nm;
    if (np) { if (!/^\d{4,8}$/.test(np)) return toast('The PIN must be 4 to 8 digits'); o.newpin = np }
    if (!Object.keys(o).length) return toast('Nothing to change');
    try {
      await send({ set: o, ack: true });
      if (o.newpin) { localStorage.setItem('drl-pin', o.newpin); $('newpin').value = '' }
      toast(o.name ? 'Saved. Restart the controller to use the new name' : 'PIN changed');
    } catch (e) { toast(e.message) }
  };
  $('pinForm').onsubmit = e => { e.preventDefault(); unlock($('pinIn').value.trim(), false).catch(err => $('pinErr').textContent = err.message) };
  $('pinCancel').onclick = () => { $('pinModal').hidden = true };
  $('pinModal').onclick = e => { if (e.target === $('pinModal')) $('pinModal').hidden = true };
  $('otaFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) runOta(await f.arrayBuffer(), f.name) };
  $('otaLatest').onclick = $('upGo').onclick = () => installLatest();
  $('otaCancel').onclick = () => { otaCancel = true };
}

// ---------- firmware updates ----------
const cmpVer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d } return 0 };
async function loadManifest() {
  try {
    const r = await fetch(FW_BASE + 'manifest.json', { cache: 'no-store' });
    if (r.ok) { latest = await r.json(); $('fwNew').textContent = 'v' + latest.version }
  } catch { latest = null; $('fwNew').textContent = 'Offline' }
  checkUpdate();
}
function checkUpdate() {
  const avail = !!(latest && S.v && connected && authed && cmpVer(latest.version, S.v) > 0);
  $('otaLatest').disabled = !(latest && connected && authed) || otaBusy;
  $('upBanner').hidden = !avail || otaBusy;
  for (const b of document.querySelectorAll('#navBadge,.tabbar .badge')) b.hidden = !avail;
  if (avail) $('upTxt').textContent = `Firmware v${latest.version} is ready (the controller has v${S.v}).`;
}
async function installLatest() {
  if (!latest) return;
  go('device');
  try {
    log('Downloading v' + latest.version + '…');
    const buf = await (await fetch(FW_BASE + latest.file, { cache: 'no-store' })).arrayBuffer();
    if (latest.sha256 && crypto.subtle) {
      const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (h !== latest.sha256) throw new Error('The download is corrupted (checksum mismatch). Try again.');
    }
    await runOta(buf, 'v' + latest.version);
  } catch (e) { log(e.message, 'err') }
}
function log(m, cls) { const l = $('otaLog'); l.textContent = m; l.className = 'log' + (cls ? ' ' + cls : '') }
function bar(f) { $('otaBar').style.width = (f * 100).toFixed(1) + '%' }
async function runOta(buf, label) {
  if (!connected || !authed) return log('Connect first.', 'err');
  const u8 = new Uint8Array(buf);
  if (u8[0] !== 0xE9) return log('That file is not an ESP32 firmware image (.bin).', 'err');
  go('device');
  otaBusy = true; otaCancel = false; otaFail = null; checkUpdate();
  // a phone that dims its screen or backgrounds the tab drops the Bluetooth link mid-update
  let wake = null; try { wake = await navigator.wakeLock?.request('screen') } catch { }
  $('otaCancel').hidden = false; $('barWrap').hidden = false; bar(0);
  const t0 = performance.now();
  try {
    await ch.frame.stopNotifications().catch(() => { });
    const r = await request({ ota: 'begin', size: u8.length }, j => j.r === 'ota', 8000);
    if (!r.ok) throw new Error(r.m || 'The controller refused the update');
    log('Keep this screen open until it finishes.');
    const chunk = r.chunk || 180;
    for (let off = 0; off < u8.length; off += chunk) {
      if (otaCancel) { await send({ ota: 'abort' }); throw new Error('Cancelled. The old firmware is still running.') }
      if (otaFail) throw new Error(otaFail);
      if (!connected) throw new Error('The Bluetooth link dropped. Keep the screen on and the app in front, then try again. The old firmware is still running.');
      await gatt(() => ch.ota.writeValueWithResponse(u8.subarray(off, Math.min(off + chunk, u8.length))));
      if ((off / chunk) % 8 === 0) {
        const f = off / u8.length, s = (performance.now() - t0) / 1000;
        bar(f); log(`Sending ${label}: ${Math.round(f * 100)}% · ${(off / 1024 / Math.max(s, .1)).toFixed(1)} KB/s`);
      }
    }
    bar(1); log('Verifying…');
    const e = await request({ ota: 'end' }, j => j.r === 'ota', 20000);
    if (!e.ok) throw new Error(e.m || 'Verification failed');
    log('Installed. The controller is restarting…');
    reconnecting = true;
    await new Promise(r => setTimeout(r, 4500));
    for (let i = 0; i < 6 && !connected; i++) { try { await linkUp() } catch { await new Promise(r => setTimeout(r, 2000)) } }
    reconnecting = false;
    log(connected ? `Done. The controller now runs v${S.v}.` : 'Done. Reconnect to check the new version.', 'ok');
  } catch (err) {
    log(err.message, 'err');
    if (connected) await ch.frame.startNotifications().catch(() => { });
  } finally { otaBusy = false; $('otaCancel').hidden = true; checkUpdate(); wake?.release().catch(() => { }) }
}

// ---------- install as an app ----------
let deferred = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (!standalone) $('installCard').hidden = $('installSide').hidden = false });
addEventListener('appinstalled', () => { $('installCard').hidden = $('installSide').hidden = true; toast('Installed') });
async function install() { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('installCard').hidden = $('installSide').hidden = true }
$('installBtn').onclick = $('installSide').onclick = install;
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });

// ---------- phone: the headlight shrinks as the controls scroll up ----------
const stage = $('stage'), lampCv = $('lamp'), phone = matchMedia('(max-width: 979px)');
function stageFit(scrolling) {
  if (!phone.matches) { stage.style.height = stage.style.transition = lampCv.style.height = lampCv.style.transform = ''; return }
  const full = Math.max(230, Math.min(420, innerHeight * 0.4)), h = Math.max(full * 0.5, full - $('screens').scrollTop * 0.8);
  stage.style.transition = scrolling ? 'none' : '';
  stage.style.height = h + 'px';
  lampCv.style.height = (full - 16) + 'px';
  lampCv.style.transform = `scale(${((h - 16) / (full - 16)).toFixed(4)})`;
}
$('screens').addEventListener('scroll', () => stageFit(true), { passive: true });
addEventListener('resize', () => stageFit());
phone.addEventListener('change', () => stageFit());

// ---------- boot ----------
buildStatic(); bindInputs();
Lamp.init($('lamp'));
syncUI();
go(location.hash.slice(1) || 'home', false);
stageFit();
Lamp.idle(S.sc, S.c1, S.bri / 255);
loadManifest();
if (!navigator.bluetooth) $('noBt').hidden = false;
})();
