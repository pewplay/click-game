/* Click Game — PewPlay original. Pop colourful symbols: animals, objects, letters, numbers or a mix.
   Calm is endless with a checkpoint every 50 points; Sprint is a 60-second dash.
   All artwork is drawn in code (SVG shapes), all sounds are WebAudio. No network, classic script. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var field = $('field'), hint = $('hint'), live = $('live');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- storage (prefixed) ---------- */
  function load(key, fallback) {
    try { var v = localStorage.getItem('click-game:' + key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function save(key, value) { try { localStorage.setItem('click-game:' + key, JSON.stringify(value)); } catch (e) {} }

  /* ---------- seeded rng (deterministic screenshots/tests) ---------- */
  var rngState = (Math.random() * 4294967296) >>> 0;
  function rng() {
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    var t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(arr) { return arr[Math.floor(rng() * arr.length)]; }

  /* ---------- original symbols, drawn in code ----------
     Each animal/object is a tiny SVG built from plain shapes; letters and numbers
     are text in the system font. `ink` is the glyph colour on the coloured disc. */
  function svg(inner) { return '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>'; }
  var ANIMALS = [
    { name: 'cat', art: function (c) { return svg('<path d="M18 24l-4-13 12 7M46 24l4-13-12 7" fill="' + c + '"/><circle cx="32" cy="36" r="19" fill="' + c + '"/><circle cx="25" cy="34" r="2.6" fill="#43302b"/><circle cx="39" cy="34" r="2.6" fill="#43302b"/><path d="M29.5 41h5L32 44.4z" fill="#e5486c"/><path d="M14 40h8M15 46l7-2M50 40h-8M49 46l-7-2" stroke="#43302b" stroke-width="2" stroke-linecap="round"/>'); } },
    { name: 'fish', art: function (c) { return svg('<path d="M8 32c8-11 20-16 30-16 9 0 15 6 18 16-3 10-9 16-18 16-10 0-22-5-30-16z" fill="' + c + '"/><path d="M10 32L2 20v24z" fill="' + c + '" opacity=".75"/><circle cx="45" cy="28" r="3" fill="#43302b"/><path d="M24 20c4 7 4 17 0 24M33 18c4 8 4 20 0 28" stroke="#ffffff" stroke-width="2.4" fill="none" opacity=".65" stroke-linecap="round"/>'); } },
    { name: 'bird', art: function (c) { return svg('<ellipse cx="31" cy="38" rx="19" ry="15" fill="' + c + '"/><circle cx="45" cy="25" r="10" fill="' + c + '"/><path d="M54 25l9 3-9 4z" fill="#ffb35c"/><circle cx="47" cy="23" r="2.4" fill="#43302b"/><path d="M20 34c7-3 15 1 18 8-7 3-15-1-18-8z" fill="#ffffff" opacity=".55"/><path d="M14 40L3 48l13 2M28 53v6M38 53v6" stroke="' + c + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>'); } },
    { name: 'rabbit', art: function (c) { return svg('<ellipse cx="23" cy="15" rx="6" ry="14" fill="' + c + '" transform="rotate(-9 23 15)"/><ellipse cx="41" cy="15" rx="6" ry="14" fill="' + c + '" transform="rotate(9 41 15)"/><ellipse cx="23" cy="16" rx="2.8" ry="9" fill="#ff8fa3" transform="rotate(-9 23 16)"/><ellipse cx="41" cy="16" rx="2.8" ry="9" fill="#ff8fa3" transform="rotate(9 41 16)"/><circle cx="32" cy="42" r="17" fill="' + c + '"/><circle cx="26" cy="40" r="2.5" fill="#43302b"/><circle cx="38" cy="40" r="2.5" fill="#43302b"/><path d="M30 46h4l-2 2.6z" fill="#e5486c"/><rect x="29.5" y="50" width="5" height="6" rx="1.4" fill="#ffffff"/>'); } },
    { name: 'turtle', art: function (c) { return svg('<circle cx="52" cy="30" r="8" fill="' + c + '"/><circle cx="54" cy="28" r="1.9" fill="#43302b"/><path d="M8 44a24 17 0 0 1 44-6 24 17 0 0 1-6 10H14a8 8 0 0 1-6-4z" fill="' + c + '"/><path d="M16 44a16 12 0 0 1 30-4" stroke="#ffffff" stroke-width="2.6" fill="none" opacity=".6"/><circle cx="27" cy="36" r="4.4" fill="#ffffff" opacity=".55"/><circle cx="39" cy="42" r="3.4" fill="#ffffff" opacity=".55"/><path d="M16 52l-4 6M44 52l4 6" stroke="' + c + '" stroke-width="4.4" stroke-linecap="round"/>'); } },
    { name: 'butterfly', art: function (c) { return svg('<ellipse cx="19" cy="24" rx="14" ry="10" fill="' + c + '" transform="rotate(-28 19 24)"/><ellipse cx="45" cy="24" rx="14" ry="10" fill="' + c + '" transform="rotate(28 45 24)"/><ellipse cx="21" cy="44" rx="11" ry="8" fill="' + c + '" opacity=".75" transform="rotate(24 21 44)"/><ellipse cx="43" cy="44" rx="11" ry="8" fill="' + c + '" opacity=".75" transform="rotate(-24 43 44)"/><circle cx="18" cy="23" r="3.4" fill="#ffffff" opacity=".8"/><circle cx="46" cy="23" r="3.4" fill="#ffffff" opacity=".8"/><rect x="29" y="16" width="6" height="36" rx="3" fill="#43302b"/><path d="M30 16c-3-6-8-9-12-10M34 16c3-6 8-9 12-10" stroke="#43302b" stroke-width="2.4" fill="none" stroke-linecap="round"/>'); } },
    { name: 'frog', art: function (c) { return svg('<circle cx="20" cy="20" r="9" fill="' + c + '"/><circle cx="44" cy="20" r="9" fill="' + c + '"/><circle cx="20" cy="20" r="5" fill="#ffffff"/><circle cx="44" cy="20" r="5" fill="#ffffff"/><circle cx="20" cy="21" r="2.6" fill="#43302b"/><circle cx="44" cy="21" r="2.6" fill="#43302b"/><ellipse cx="32" cy="42" rx="22" ry="16" fill="' + c + '"/><path d="M20 42c4 6 20 6 24 0" stroke="#43302b" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="16" cy="46" r="4" fill="#ff8fa3" opacity=".8"/><circle cx="48" cy="46" r="4" fill="#ff8fa3" opacity=".8"/>'); } },
    { name: 'owl', art: function (c) { return svg('<path d="M16 14l6 6M48 14l-6 6" stroke="' + c + '" stroke-width="5" stroke-linecap="round"/><ellipse cx="32" cy="36" rx="20" ry="23" fill="' + c + '"/><circle cx="24" cy="30" r="8" fill="#ffffff"/><circle cx="40" cy="30" r="8" fill="#ffffff"/><circle cx="24" cy="31" r="3.6" fill="#43302b"/><circle cx="40" cy="31" r="3.6" fill="#43302b"/><path d="M29 39h6l-3 4.4z" fill="#ffb35c"/><path d="M22 50c3 3 7 3 10 0 3 3 7 3 10 0" stroke="#ffffff" stroke-width="2.4" fill="none" opacity=".65" stroke-linecap="round"/>'); } }
  ];
  var OBJECTS = [
    { name: 'star', art: function (c) { return svg('<path d="M32 5l8 17.4L59 25l-14 13 3.8 18.6L32 47.4 15.2 56.6 19 38 5 25l19-2.6z" fill="' + c + '"/>'); } },
    { name: 'heart', art: function (c) { return svg('<path d="M32 56C14 42 6 31 6 20.5 6 11 13 5 20.5 5c5 0 9.4 2.8 11.5 7 2.1-4.2 6.5-7 11.5-7C51 5 58 11 58 20.5 58 31 50 42 32 56z" fill="' + c + '"/><ellipse cx="20" cy="18" rx="5" ry="3.4" fill="#ffffff" opacity=".55" transform="rotate(-24 20 18)"/>'); } },
    { name: 'balloon', art: function (c) { return svg('<ellipse cx="32" cy="24" rx="19" ry="22" fill="' + c + '"/><ellipse cx="24" cy="15" rx="5.4" ry="8" fill="#ffffff" opacity=".5" transform="rotate(-18 24 15)"/><path d="M28 45h8l-4 6z" fill="' + c + '"/><path d="M32 51c-4 4 4 5 0 10" stroke="#43302b" stroke-width="2.2" fill="none" stroke-linecap="round"/>'); } },
    { name: 'kite', art: function (c) { return svg('<path d="M32 3l19 24-19 22L13 27z" fill="' + c + '"/><path d="M32 3v46M13 27h38" stroke="#ffffff" stroke-width="2.4" opacity=".65"/><path d="M32 49c-2 5 4 6 2 12" stroke="#43302b" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M30 55l-6-2 2 6M35 60l-6-2 2 6" fill="#ffb35c"/>'); } },
    { name: 'umbrella', art: function (c) { return svg('<path d="M32 6a26 22 0 0 1 26 24c-4.4-4-9-4-13 0-4.4-4-9-4-13 0-4.4-4-9-4-13 0-4.4-4-9-4-13 0A26 22 0 0 1 32 6z" fill="' + c + '"/><path d="M32 6v38a7 7 0 0 0 14 0" stroke="#43302b" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M32 6c-7 6-11 14-12 24M32 6c7 6 11 14 12 24" stroke="#ffffff" stroke-width="2.2" fill="none" opacity=".55"/>'); } },
    { name: 'flower', art: function (c) { return svg('<g fill="' + c + '"><ellipse cx="32" cy="14" rx="8.6" ry="11"/><ellipse cx="49" cy="26" rx="8.6" ry="11" transform="rotate(72 49 26)"/><ellipse cx="42" cy="45" rx="8.6" ry="11" transform="rotate(144 42 45)"/><ellipse cx="22" cy="45" rx="8.6" ry="11" transform="rotate(-144 22 45)"/><ellipse cx="15" cy="26" rx="8.6" ry="11" transform="rotate(-72 15 26)"/></g><circle cx="32" cy="31" r="9" fill="#ffd166"/><circle cx="29" cy="29" r="1.7" fill="#b97e10"/><circle cx="35" cy="33" r="1.7" fill="#b97e10"/><circle cx="32" cy="35" r="1.4" fill="#b97e10"/>'); } },
    { name: 'sun', art: function (c) { return svg('<g stroke="' + c + '" stroke-width="5" stroke-linecap="round"><path d="M32 3v8M32 53v8M3 32h8M53 32h8M11 11l6 6M47 47l6 6M53 11l-6 6M17 47l-6 6"/></g><circle cx="32" cy="32" r="15" fill="' + c + '"/><circle cx="27" cy="30" r="2.2" fill="#43302b"/><circle cx="37" cy="30" r="2.2" fill="#43302b"/><path d="M26 36c2 3 10 3 12 0" stroke="#43302b" stroke-width="2.4" fill="none" stroke-linecap="round"/>'); } },
    { name: 'rocket', art: function (c) { return svg('<path d="M32 3c9 8 13 19 13 32l-13 8-13-8c0-13 4-24 13-32z" fill="' + c + '"/><circle cx="32" cy="24" r="7" fill="#bfe9ff"/><circle cx="32" cy="24" r="7" fill="none" stroke="#ffffff" stroke-width="2.4"/><path d="M19 35c-6 3-9 9-9 16l10-5M45 35c6 3 9 9 9 16l-10-5" fill="#ffb35c"/><path d="M27 47c1 6 3 10 5 14 2-4 4-8 5-14z" fill="#ffd166"/>'); } },
    { name: 'key', art: function (c) { return svg('<circle cx="21" cy="21" r="13" fill="none" stroke="' + c + '" stroke-width="8"/><path d="M30 30L55 55M45 45l9-3M38 38l8-3" stroke="' + c + '" stroke-width="8" stroke-linecap="round"/>'); } },
    { name: 'moon', art: function (c) { return svg('<path d="M44 6a26 26 0 1 0 14 40A30 30 0 0 1 44 6z" fill="' + c + '"/><path d="M50 10l1.8 4.6L56.4 16l-4.6 1.8L50 22.4l-1.8-4.6L43.6 16l4.6-1.4z" fill="#ffd166"/>'); } }
  ];
  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var NUMBERS = ['0','1','2','3','4','5','6','7','8','9','10','11','12','15','20'];
  var DISCS = ['#ff8fa3','#ffd166','#4cc9c0','#ff7a59','#6ab8ff','#95d66b','#ffb35c','#f28fd0'];
  var INKS = ['#a11c3f','#8a5a00','#0b5f59','#8f2d12','#124f86','#2f6116','#8a4a00','#7c1d5e'];

  /* ---------- state ---------- */
  var category = load('category', 'animals');
  var mode = load('mode', 'calm');
  var muted = load('muted', false);
  if (['animals','objects','letters','numbers','mix'].indexOf(category) < 0) category = 'animals';
  if (['calm','sprint'].indexOf(mode) < 0) mode = 'calm';

  var state = 'menu';            // menu | playing | paused | checkpoint | results
  var score = 0, pops = 0, streak = 0, bestStreak = 0, goldenPopped = 0;
  var elapsed = 0, startedAt = 0, lastPopAt = 0, nextCheckpoint = 50, spawnCount = 0;
  var symbols = [];              // {el,x,y,size,golden,born}
  var timerId = null, lastTickSecond = -1;

  function best() { return load('best-' + mode, 0); }

  /* ---------- sound (WebAudio, from code) ---------- */
  var audioCtx = null;
  function tone(freq, dur, type, vol, delay) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime + (delay || 0);
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function popSound(golden) {
    if (golden) { [880, 1174, 1568].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, i * 0.07); }); return; }
    tone(520 + Math.min(streak, 24) * 22, 0.14, 'triangle', 0.13);
  }

  /* ---------- HUD / start screen ---------- */
  function fmtTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
  }
  function elapsedNow() {
    return elapsed + (state === 'playing' ? (performance.now() - startedAt) / 1000 : 0);
  }
  function updateHud() {
    $('stat-score').textContent = score;
    $('stat-streak').textContent = '×' + streak;
    $('stat-streak').classList.toggle('hot', streak >= 10);
    $('stat-best').textContent = Math.max(best(), score);
    var t = mode === 'sprint' ? 60 - elapsedNow() : elapsedNow();
    $('stat-time').textContent = fmtTime(t);
    $('stat-time').classList.toggle('urgent', mode === 'sprint' && t <= 10.5 && state === 'playing');
    $('stat-time-label').textContent = mode === 'sprint' ? 'Left' : 'Time';
    var catName = { animals: 'Animals', objects: 'Objects', letters: 'Letters', numbers: 'Numbers', mix: 'Mix' }[category];
    $('hud-mode-name').textContent = catName + ' · ' + (mode === 'sprint' ? 'Sprint' : 'Calm');
    $('hud-mode-sub').textContent = mode === 'sprint' ? '60 seconds · pop as many as you can' : 'Endless · checkpoint every 50';
  }
  function updateStart() {
    document.querySelectorAll('[data-cat]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.cat === category ? 'true' : 'false');
    });
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
    });
    var bc = load('best-calm', 0), bs = load('best-sprint', 0);
    $('record').textContent = (bc || bs)
      ? 'Best — Calm: ' + bc + ' · Sprint: ' + bs
      : 'Golden symbols are worth 5. Every streak of 10 earns a +5 bonus.';
    var sb = $('btn-sound');
    sb.setAttribute('aria-pressed', muted ? 'false' : 'true');
    sb.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
  }
  function say(text, celebrate) {
    hint.textContent = text;
    hint.classList.toggle('celebrate', !!celebrate);
  }
  function announce(text) { live.textContent = text; }

  /* ---------- symbols ---------- */
  function cap() {
    var area = field.clientWidth * field.clientHeight;
    return Math.max(7, Math.min(18, Math.round(area / 22000)));
  }
  function symbolSize() {
    var m = Math.min(field.clientWidth, field.clientHeight);
    var base = Math.max(52, Math.min(96, m / 5.4));
    return Math.round(base * (0.82 + rng() * 0.42));
  }
  function makeSymbol() {
    var cat = category === 'mix' ? pick(['animals','objects','letters','numbers']) : category;
    var ci = Math.floor(rng() * DISCS.length);
    var label, inner;
    if (cat === 'animals' || cat === 'objects') {
      var item = pick(cat === 'animals' ? ANIMALS : OBJECTS);
      label = item.name;
      inner = item.art(cat === 'animals' ? '#ffffff' : INKS[ci]);
    } else {
      var glyph = pick(cat === 'letters' ? LETTERS : NUMBERS);
      label = (cat === 'letters' ? 'letter ' : 'number ') + glyph;
      inner = '<span class="glyph" aria-hidden="true">' + glyph + '</span>';
    }
    spawnCount++;
    var golden = spawnCount % 20 === 0;
    var size = symbolSize() * (golden ? 0.92 : 1);
    var W = field.clientWidth, H = field.clientHeight, x = 0, y = 0, okPos = false;
    var padTop = W < 640 ? 148 : 122, padBottom = 58;
    for (var attempt = 0; attempt < 40 && !okPos; attempt++) {
      x = 10 + rng() * Math.max(1, W - size - 20);
      y = padTop + rng() * Math.max(1, H - padTop - padBottom - size);
      okPos = symbols.every(function (s) {
        var dx = (x + size / 2) - (s.x + s.size / 2), dy = (y + size / 2) - (s.y + s.size / 2);
        return Math.hypot(dx, dy) > (size + s.size) * 0.44;
      });
    }
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'symbol' + (golden ? ' golden' : '');
    el.style.width = el.style.height = size + 'px';
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.style.background = golden ? 'radial-gradient(circle at 35% 30%, #fff3c4, #ffd166 62%, #e8a91c)' : DISCS[ci];
    el.style.color = golden ? '#8a5a00' : INKS[ci];
    el.style.transform = 'rotate(' + Math.round(rng() * 24 - 12) + 'deg)';
    el.innerHTML = inner;
    var glyphEl = el.querySelector('.glyph');
    if (glyphEl) glyphEl.style.fontSize = Math.round(size * 0.52) + 'px';
    el.setAttribute('aria-label', 'Pop the ' + (golden ? 'golden ' : '') + label + (golden ? ', worth 5 points' : ''));
    var sym = { el: el, x: x, y: y, size: size, golden: golden, label: label, born: performance.now(), dead: false };
    el.addEventListener('pointerdown', function (ev) { ev.preventDefault(); pop(sym, false); });
    el.addEventListener('click', function (ev) { if (ev.detail === 0) pop(sym, true); });
    field.appendChild(el);
    symbols.push(sym);
    return sym;
  }
  function fillField() {
    var target = cap();
    while (symbols.length < target) makeSymbol();
  }
  function burst(sym, points) {
    if (reduced) return;
    var cx = sym.x + sym.size / 2, cy = sym.y + sym.size / 2;
    for (var i = 0; i < 8; i++) {
      var dot = document.createElement('span');
      dot.className = 'burst-dot';
      dot.style.background = sym.golden ? '#ffd166' : sym.el.style.background;
      dot.style.left = (cx - 4) + 'px'; dot.style.top = (cy - 4) + 'px';
      field.appendChild(dot);
      var ang = (i / 8) * Math.PI * 2 + rng() * 0.5, dist = 42 + rng() * 34;
      dot.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + Math.cos(ang) * dist + 'px,' + Math.sin(ang) * dist + 'px) scale(.3)', opacity: 0 }
      ], { duration: 420, easing: 'ease-out' }).onfinish = (function (d) { return function () { d.remove(); }; })(dot);
    }
    var tag = document.createElement('span');
    tag.className = 'float-score' + (sym.golden ? ' golden' : '');
    tag.textContent = '+' + points;
    tag.style.left = cx + 'px'; tag.style.top = cy + 'px';
    field.appendChild(tag);
    tag.animate([
      { transform: 'translate(-50%,-50%)', opacity: 1 },
      { transform: 'translate(-50%,-190%)', opacity: 0 }
    ], { duration: 650, easing: 'ease-out' }).onfinish = function () { tag.remove(); };
  }

  function pop(sym, viaKeyboard) {
    if (state !== 'playing' || sym.dead) return;
    sym.dead = true;
    var now = performance.now();
    streak = (now - lastPopAt <= 1500) ? streak + 1 : 1;
    lastPopAt = now;
    bestStreak = Math.max(bestStreak, streak);
    pops++;
    var points = sym.golden ? 5 : 1;
    if (sym.golden) goldenPopped++;
    score += points;
    var bonus = 0;
    if (streak % 10 === 0) { bonus = 5; score += bonus; }
    burst(sym, points + bonus);
    popSound(sym.golden);
    if (bonus) { say('Streak ×' + streak + ' — bonus +5!', true); announce('Streak ' + streak + ', bonus 5 points. Score ' + score + '.'); tone(1046, 0.25, 'triangle', 0.13, 0.05); }
    else if (sym.golden) { say('Golden symbol — +5!', true); announce('Golden symbol popped. Score ' + score + '.'); }
    else if (streak === 5) say('Nice rhythm — keep the streak going!');
    symbols = symbols.filter(function (s) { return s !== sym; });
    sym.el.classList.add('popping'); sym.el.tabIndex = -1; sym.el.setAttribute('aria-hidden', 'true');
    setTimeout(function () { sym.el.remove(); }, reduced ? 0 : 190);
    // the field refills: one replacement now, and the wave grows back to the cap
    makeSymbol();
    if (symbols.length < cap() && rng() < 0.55) setTimeout(function () { if (state === 'playing') fillField(); }, 260);
    updateHud();
    if (viaKeyboard && symbols.length) symbols[0].el.focus();
    if (mode === 'calm' && score >= nextCheckpoint) {
      nextCheckpoint += 50;
      checkpoint();
    }
  }

  /* ---------- flow ---------- */
  function showOverlay(eyebrow, title, text, primary, secondary, tertiary) {
    $('ov-title').textContent = eyebrow;
    $('ov-name').textContent = title;
    $('ov-text').textContent = text;
    var p = $('ov-primary'), s = $('ov-secondary'), t = $('ov-tertiary');
    p.textContent = primary[0]; p.onclick = primary[1];
    if (secondary) { s.textContent = secondary[0]; s.onclick = secondary[1]; s.classList.remove('hidden'); }
    else s.classList.add('hidden');
    if (tertiary) { t.textContent = tertiary[0]; t.onclick = tertiary[1]; t.classList.remove('hidden'); }
    else t.classList.add('hidden');
    $('overlay').classList.remove('hidden');
    p.focus();
  }
  function hideOverlay() { $('overlay').classList.add('hidden'); }

  function start(cat, md, seed) {
    if (cat) category = cat;
    if (md) mode = md;
    if (typeof seed === 'number') rngState = seed >>> 0;
    save('category', category); save('mode', mode);
    score = 0; pops = 0; streak = 0; bestStreak = 0; goldenPopped = 0;
    elapsed = 0; lastPopAt = 0; nextCheckpoint = 50; spawnCount = 0; lastTickSecond = -1;
    symbols.forEach(function (s) { s.el.remove(); }); symbols = [];
    field.querySelectorAll('.burst-dot,.float-score').forEach(function (n) { n.remove(); });
    $('start').classList.add('hidden');
    $('play').classList.remove('hidden');
    document.body.classList.add('playing');
    hideOverlay();
    state = 'playing';
    startedAt = performance.now();
    fillField();
    say(mode === 'sprint' ? '60 seconds — pop as many as you can!' : 'Pop the symbols! Golden ones are worth 5.');
    announce('Game started. ' + (mode === 'sprint' ? 'Sixty seconds.' : 'Endless calm mode.'));
    updateHud(); updateStart();
    clearInterval(timerId);
    timerId = setInterval(tick, 100);
  }
  function freezeClock() {
    if (state === 'playing') elapsed = elapsedNow();
  }
  function tick() {
    if (state !== 'playing') return;
    // golden symbols fade away if ignored, so they stay exciting
    var now = performance.now();
    symbols.slice().forEach(function (s) {
      if (s.golden && now - s.born > 7000 && !s.dead) {
        s.dead = true;
        symbols = symbols.filter(function (x) { return x !== s; });
        s.el.classList.add('popping');
        setTimeout(function () { s.el.remove(); }, reduced ? 0 : 190);
        makeSymbol();
      }
    });
    if (symbols.length < cap()) fillField();
    if (mode === 'sprint') {
      var left = 60 - elapsedNow();
      var sec = Math.ceil(left);
      if (sec <= 5 && sec > 0 && sec !== lastTickSecond) { lastTickSecond = sec; tone(660, 0.12, 'sine', 0.1); }
      if (left <= 0) { finish(); return; }
    }
    updateHud();
  }
  function pause() {
    if (state !== 'playing') return;
    freezeClock(); state = 'paused'; updateHud();
    showOverlay('Paused', 'Take a breath',
      'Score ' + score + ' · ' + pops + ' popped · best streak ×' + bestStreak + '.',
      ['Resume', resume],
      ['Restart', function () { start(); }],
      ['Main menu', toMenu]);
  }
  function resume() {
    if (state !== 'paused' && state !== 'checkpoint') return;
    hideOverlay(); state = 'playing'; startedAt = performance.now(); lastPopAt = performance.now();
    updateHud();
  }
  function checkpoint() {
    freezeClock(); state = 'checkpoint'; updateHud();
    tone(784, 0.25, 'triangle', 0.13); tone(1046, 0.35, 'triangle', 0.13, 0.12);
    showOverlay('Checkpoint', score + ' points!',
      'Calm mode never ends on its own. Keep popping, or stop here and see your results?',
      ['Keep going', resume],
      ['Stop here', finish],
      null);
    announce('Checkpoint: ' + score + ' points. Keep going or stop?');
  }
  function finish() {
    if (state === 'results' || state === 'menu') return;
    freezeClock(); state = 'results';
    clearInterval(timerId);
    var isBest = score > best();
    if (isBest) save('best-' + mode, score);
    save('games', load('games', 0) + 1);
    updateHud(); updateStart();
    tone(659, 0.25, 'triangle', 0.13); tone(880, 0.4, 'triangle', 0.13, 0.14);
    showOverlay(mode === 'sprint' ? 'Time up' : 'Round over',
      isBest && score > 0 ? 'New best!' : 'Well clicked!',
      'Score ' + score + (isBest && score > 0 ? ' — your best yet!' : ' · Best ' + best()) +
      '\n' + pops + ' symbols popped in ' + fmtTime(elapsed) +
      ' · best streak ×' + bestStreak + ' · golden ×' + goldenPopped + '.',
      ['Play again', function () { start(); }],
      ['Main menu', toMenu],
      null);
    announce('Round over. Score ' + score + '.');
  }
  function toMenu() {
    state = 'menu';
    clearInterval(timerId);
    hideOverlay();
    $('play').classList.add('hidden');
    document.body.classList.remove('playing');
    $('start').classList.remove('hidden');
    updateStart();
    $('btn-play').focus();
  }

  /* ---------- wiring ---------- */
  document.querySelectorAll('[data-cat]').forEach(function (b) {
    b.addEventListener('click', function () { category = b.dataset.cat; save('category', category); updateStart(); tone(700, 0.08, 'sine', 0.06); });
  });
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () { mode = b.dataset.mode; save('mode', mode); updateStart(); tone(700, 0.08, 'sine', 0.06); });
  });
  $('btn-play').addEventListener('click', function () { start(); });
  $('btn-pause').addEventListener('click', pause);
  $('btn-end').addEventListener('click', function () { if (state === 'playing' || state === 'paused') finish(); });
  $('btn-sound').addEventListener('click', function () {
    muted = !muted; save('muted', muted); updateStart();
    if (!muted) tone(880, 0.12, 'sine', 0.1);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && fsElement()) return; // Esc exits fullscreen, no pause
    if (ev.key === 'Escape' || ev.key.toLowerCase() === 'p') {
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
    } else if (ev.key.toLowerCase() === 'm' && state !== 'menu') {
      muted = !muted; save('muted', muted); updateStart();
    }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'playing') pause();
  });
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (state !== 'playing' && state !== 'paused') return;
      var W = field.clientWidth, H = field.clientHeight;
      symbols.forEach(function (s) {
        s.x = Math.min(s.x, Math.max(8, W - s.size - 8));
        s.y = Math.max(W < 640 ? 148 : 122, Math.min(s.y, Math.max(8, H - s.size - 58)));
        s.el.style.left = s.x + 'px'; s.el.style.top = s.y + 'px';
      });
      if (state === 'playing') fillField();
    }, 180);
  });

  /* fullscreen: red button inside the game, also in the menu.
     iPhone Safari has no element fullscreen: button hidden.
     If the request is refused (iframe without allowfullscreen) it hides. */
  var btnFs = $('btn-fullscreen');
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function fsSupported() {
    var el = document.documentElement;
    return !!((document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
              (el.requestFullscreen || el.webkitRequestFullscreen));
  }
  function syncFs() { btnFs.setAttribute('aria-label', fsElement() ? 'Exit fullscreen' : 'Enter fullscreen'); }
  if (!fsSupported()) btnFs.classList.add('hidden');
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('webkitfullscreenchange', syncFs);
  btnFs.addEventListener('click', function () {
    btnFs.blur();
    try {
      var pr;
      if (fsElement()) pr = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      else {
        var el = document.documentElement;
        pr = el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen();
      }
      if (pr && pr.catch) pr.catch(function () { btnFs.classList.add('hidden'); });
    } catch (err) { btnFs.classList.add('hidden'); }
  });

  updateStart();

  /* Small public API for screenshots and headless tests. */
  window.ClickGame = {
    start: start,
    pause: pause,
    resume: resume,
    finish: finish,
    popFirst: function () { if (symbols.length) pop(symbols[0], false); },
    popGolden: function () { var g = symbols.filter(function (s) { return s.golden; })[0]; if (g) pop(g, false); return !!g; },
    forceGolden: function () { spawnCount = 19; makeSymbol(); },
    state: function () {
      return {
        state: state, category: category, mode: mode, score: score, pops: pops,
        streak: streak, bestStreak: bestStreak, goldenPopped: goldenPopped,
        symbols: symbols.length, goldenOnField: symbols.filter(function (s) { return s.golden; }).length,
        labels: symbols.map(function (s) { return s.label; }),
        elapsed: Math.round(elapsedNow() * 10) / 10, best: best()
      };
    }
  };
})();
