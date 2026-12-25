// رسم الغرفة: كل شيء مستطيلات على شبكة بكسل منخفضة الدقة
const Room = (() => {
  const cv = document.getElementById('room'), out = cv.getContext('2d');
  const spr = document.createElement('canvas'); spr.width = 80; spr.height = 100;
  const sil = document.createElement('canvas'); sil.width = 80; sil.height = 100;
  const sc = spr.getContext('2d'), oc = sil.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#231a2e';
  let g = out, W = 0, H = 0, cx = 0, oy = 0, S = 2;
  let confetti = [];

  const LOOKS = [
    { style: 'long',  hair: '#4a2a35', hi: '#7c4650', skin: '#f0b98d', top: '#d6456b', topD: '#a52c52' },
    { style: 'hijab', hair: '#7fb7a6', hi: '#a9d6c4', skin: '#eab184', top: '#d6456b', topD: '#a52c52' },
    { style: 'short', hair: '#a4502c', hi: '#d07a3f', skin: '#f6c9a2', top: '#e8a637', topD: '#b87722' },
    { style: 'hijab', hair: '#e58fa2', hi: '#f6b9c2', skin: '#c98a5e', top: '#46639c', topD: '#30467a' },
    { style: 'long',  hair: '#231f33', hi: '#454064', skin: '#b87750', top: '#e8a637', topD: '#b87722' },
  ];
  // خانات الساعة على نمط الشرائح السبع: أعلى، يمين أعلى، يمين أسفل، أسفل، يسار أسفل، يسار أعلى، وسط
  const SEG = ['1111110','0110000','1101101','1111001','0110011','1011011','1011111','1110000','1111111','1111011'];

  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { a = hex(a); b = hex(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const ramp = (stops, t) => { const n = stops.length - 1, i = Math.min(n - 1, Math.floor(t * n)); return mix(stops[i], stops[i + 1], t * n - i); };

  function resize() {
    const p = document.getElementById('panel').getBoundingClientRect();
    const side = p.height > innerHeight * .8 || (innerWidth > innerHeight && innerHeight <= 520);
    const aw = side ? innerWidth - p.right : innerWidth, ah = side ? innerHeight : p.top;
    const d = devicePixelRatio || 1;
    S = Math.max(1, Math.floor(Math.min(aw / 176, ah / 226) * d)) / d;
    W = Math.ceil(innerWidth / S); H = Math.ceil(innerHeight / S);
    cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
    cx = Math.round((side ? p.right + aw / 2 : innerWidth / 2) / S);
    oy = Math.max(0, Math.round((ah / S - 226) / 2));
  }

  function clock(text) {
    const x = cx - 59, y = oy + 8;
    r(cx - 40, y - 4, 2, 4, INK); r(cx + 38, y - 4, 2, 4, INK);
    r(x, y, 118, 40, INK); r(x + 2, y + 2, 114, 36, '#b5713f'); r(x + 2, y + 2, 114, 2, '#d9975c');
    r(x + 5, y + 5, 108, 30, '#1b1526');
    let dx = x + 11;
    for (const ch of text) {
      if (ch === ':') { r(dx + 1, y + 14, 4, 4, '#ffd977'); r(dx + 1, y + 23, 4, 4, '#ffd977'); dx += 9; continue; }
      const s = SEG[ch], q = (i, a, b, w, h) => r(dx + a, y + 8 + b, w, h, s[i] === '1' ? '#ffd977' : '#2b2238');
      q(5, 0, 1, 4, 10); q(1, 15, 1, 4, 10); q(4, 0, 13, 4, 10); q(2, 15, 13, 4, 10);
      q(0, 2, 0, 15, 4); q(6, 3, 10, 13, 4); q(3, 2, 20, 15, 4);
      dx += 22;
    }
  }

  function windowView(p, f) {
    const x = cx - 48, y = oy + 56, w = 96, h = 76;
    r(x - 5, y - 5, w + 10, h + 10, INK); r(x - 3, y - 3, w + 6, h + 6, '#e9cfa0');
    const top = ramp(['#141a42', '#2c2a66', '#5a4a92', '#63a8cf'], p), low = ramp(['#26316b', '#7a4684', '#ee8a6d', '#ffe2a1'], p);
    for (let i = 0; i < h; i += 2) {
      const t = i / h * 9, b = Math.floor(t);
      r(x, y + i, w, 2, mix(top, low, b / 9));
      if (t - b > .6) { g.fillStyle = mix(top, low, (b + 1) / 9); for (let k = (i / 2 % 2) * 2; k < w; k += 4) g.fillRect(x + k, y + i, 2, 2); }
    }
    // النجوم تختفي واحدة تلو الأخرى مع اقتراب الفجر
    for (let i = 0; i < 26; i++) if (i / 26 > p * 1.35) {
      const tw = !calm.matches && (f + i * 7) % 60 < 5;
      r(x + (i * 37 + 9) % (w - 4), y + 3 + (i * 23) % 44, 1, 1, tw ? '#8f93c9' : '#fff0cf');
    }
    if (p < .75) { const my = y + 10 + Math.round(p * 46); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      r(x + 73, my, 8, 12, '#fff0cf'); r(x + 71, my + 2, 12, 8, '#fff0cf'); r(x + 71, my, 7, 7, mix(top, low, .1)); g.restore(); }
    if (p > .7) { const sy = Math.round(y + h - 12 - (p - .7) / .3 * 40), sx = x + 20; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      r(sx - 7, sy - 9, 14, 18, '#fff0a8'); r(sx - 9, sy - 7, 18, 14, '#fff0a8'); r(sx - 5, sy - 7, 10, 14, '#fffbe0'); g.restore(); }
    const far = ramp(['#1b2450', '#3b2e63', '#6d6a8f'], p), near = ramp(['#10172f', '#2a2345', '#4c7a63'], p);
    [16, 22, 14, 26, 18, 24, 15, 20].forEach((b, i) => r(x + i * 12, y + h - b, 12, b, far));
    [9, 13, 8, 15, 10, 14].forEach((b, i) => { r(x + i * 16, y + h - b, 16, b, near);
      if (i / 6 > p * 1.2) { r(x + i * 16 + 4, y + h - b + 3, 2, 2, '#ffd977'); if (i % 2) r(x + i * 16 + 10, y + h - b + 6, 2, 2, '#ffd977'); } });
    r(cx - 1, y, 3, h, '#e9cfa0'); r(x, y + 34, w, 3, '#e9cfa0');
    // الستائر
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const c = i % 2 ? '#b8405f' : '#d6596f', cxx = s < 0 ? x - 8 + i * 3 : x + w + 5 - i * 3;
      r(cxx, y - 6, 3, h + 8 - i * 4, mix(mix(c, INK, .3), c, p));
    }
    r(x - 14, y - 9, w + 28, 3, INK); r(x - 14, y - 8, w + 28, 1, '#d9975c');
    r(x - 8, y + h + 3, w + 16, 4, INK); r(x - 7, y + h + 3, w + 14, 2, '#e9cfa0');
  }

  const SPINES = ['#d6456b', '#ffd977', '#7fb7a6', '#e8a637', '#8fa3e0', '#fff0cf'];
  function shelf(x, y, n, from) { // كل جلسة مكتملة تضيف كتابًا
    r(x - 1, y, 30, 5, INK); r(x, y + 1, 28, 2, '#b5713f'); r(x + 3, y + 5, 2, 4, INK); r(x + 23, y + 5, 2, 4, INK);
    for (let i = 0; i < Math.min(5, n - from); i++) { const h = 14 + (i * 5 + from) % 6, c = SPINES[(i + from) % 6];
      r(x + 1 + i * 5, y - h, 5, h, INK); r(x + 2 + i * 5, y - h + 1, 3, h - 1, c); r(x + 2 + i * 5, y - h + 4, 3, 2, mix(c, INK, .35)); }
  }

  function background(st, f) {
    const p = st.p, wall = mix('#28505a', '#6fa79c', p), wallD = mix('#224650', '#639a90', p);
    const base = oy + 168;
    r(0, 0, W, base, wall);
    for (let y = base - 12; y > -12; y -= 16) for (let x = (cx % 16) - 16 + ((base - y) / 16 & 1) * 8; x < W; x += 16) { r(x, y, 2, 2, wallD); }
    const wd = mix('#1f3b45', '#4e857c', p);
    r(0, base - 30, W, 30, wd); r(0, base - 31, W, 2, mix('#3b6a70', '#9cc7b8', p));
    for (let x = cx % 14 - 14; x < W; x += 14) r(x, base - 28, 1, 26, mix('#18303a', '#3f7169', p));
    r(0, base - 3, W, 3, INK);
    const fl = mix('#54303a', '#a8623f', p), fd = mix('#492a35', '#95553a', p);
    r(0, base, W, H - base, fl);
    for (let y = base + 10, i = 0; y < H; y += 12, i++) { r(0, y, W, 1, fd); for (let x = (cx + i * 41) % 97 - 97; x < W; x += 97) r(x, y - 11, 1, 11, fd); }
    shelf(cx - 88, oy + 92, st.books, 0); shelf(cx - 88, oy + 126, st.books, 5);
    // نبتة معلّقة ولوحة
    const hx = cx + 73;
    r(hx, oy + 54, 1, 14, INK); r(hx - 5, oy + 68, 11, 1, INK); r(hx - 7, oy + 69, 1, 8, INK); r(hx + 7, oy + 69, 1, 8, INK);
    r(hx - 8, oy + 77, 17, 12, INK); r(hx - 7, oy + 78, 15, 10, '#e08a5a'); r(hx - 7, oy + 78, 15, 2, '#f3ab7c');
    r(hx - 5, oy + 72, 11, 5, '#3f8a62'); r(hx - 3, oy + 70, 6, 4, '#5cae74'); r(hx + 2, oy + 73, 4, 3, '#7ccb85');
    [[-10, 18], [-6, 7], [5, 10], [8, 22]].forEach(([a, l], i) => { r(hx + a, oy + 75, 3, l, i % 2 ? '#5cae74' : '#3f8a62'); for (let k = 4; k < l; k += 5) r(hx + a + (k % 2 ? -1 : 2), oy + 75 + k, 2, 2, '#7ccb85'); });
    r(cx + 62, oy + 108, 22, 22, INK); r(cx + 64, oy + 110, 18, 18, '#fff0cf'); r(cx + 67, oy + 114, 5, 4, '#d6456b'); r(cx + 74, oy + 114, 5, 4, '#d6456b'); r(cx + 67, oy + 117, 12, 3, '#d6456b'); r(cx + 69, oy + 120, 8, 2, '#d6456b'); r(cx + 71, oy + 122, 4, 2, '#d6456b');
    windowView(p, f); rewardsWall(st, f);
    if (W > 330) { // أثاث إضافي للشاشات العريضة
      const b = cx - 156; r(b, base - 92, 50, 98, INK); r(b + 2, base - 90, 46, 94, '#8a4f37');
      for (let k = 0; k < 4; k++) { r(b + 4, base - 88 + k * 23, 42, 20, '#54303a'); for (let i = 0; i < 7; i++) { const h = 11 + (i * 7 + k * 3) % 7; r(b + 5 + i * 6, base - 68 + k * 23 - h, 5, h, mix(SPINES[(i + k * 2) % 6], '#54303a', .25)); } }
      const q = cx + 128; for (let i = -3; i < 4; i++) { r(q + i * 6 - 2, base - 56 + Math.abs(i) * 7, 6, 40 - Math.abs(i) * 5, i % 2 ? '#3f8a62' : '#5cae74'); }
      r(q - 13, base - 18, 27, 24, INK); r(q - 11, base - 16, 23, 20, '#fff0cf'); r(q - 11, base - 10, 23, 4, '#d6456b');
    }
    // سجادة
    for (const [a, h, c] of [[70, 30, INK], [68, 28, '#7fb7a6'], [62, 22, '#fff0cf'], [59, 19, '#7fb7a6']]) { const yy = oy + 202 - h / 2; r(cx - a, yy + 3, a * 2, h - 6, c); r(cx - a + 4, yy, a * 2 - 8, h, c); }
  }

  function girl(st, f) {
    const L = LOOKS[st.look % LOOKS.length], m = st.mode, still = calm.matches;
    const party = m === 'done', cup = m === 'break' || m === 'paused';
    const breathe = still ? 0 : (f % 34 < 17 ? 0 : 1), pet = petting(f), nod = m === 'focus' && !st.alert && !pet ? 2 : 0;
    const jump = party && !still && st.party ? Math.round(Math.abs(Math.sin(f * .42)) * 10) : 0;
    const real = g; g = sc; sc.clearRect(0, 0, 80, 100);
    const X = 40, Y = 18 - jump + (party ? 4 : 0) + breathe, hy = Y + nod;
    const h = L.hair, wave = m === 'idle' && f % 80 < 26;
    if (L.style === 'long') { r(X - 14, hy + 7, 28, 24, h); r(X - 15, hy + 14, 30, 13, h); }
    r(X - 3, Y + 21, 6, 5, mix(L.skin, '#8c3a3a', .25));
    r(X - 10, Y + 24, 20, 30, L.top); r(X - 12, Y + 27, 24, 27, L.top); r(X - 12, Y + 40, 24, 14, L.topD);
    r(X - 4, Y + 24, 8, 2, '#fff0cf');
    // الأذرع
    const arm = (s, up) => { const k = (a, w) => s < 0 ? X - a - w : X + a;
      if (up) { const o = still ? 0 : f % 6 < 3 ? 1 : 0; r(k(11, 6), Y + 22, 6, 9, L.top); r(k(15 + o, 5), Y + 8, 5, 18, L.top); r(k(15 + o, 5), Y + 3, 5, 5, L.skin); }
      else { r(k(11, 5), Y + 28, 5, 14, L.top); r(k(11, 1), Y + 31, 1, 11, L.topD); } };
    if (!cup && !pet) arm(1, party); arm(-1, party || wave);
    if (cup && !pet) r(X + 11, Y + 28, 5, 12, L.top);
    if (pet) { const o = f >> 2 & 1; r(X + 10, Y + 27, 7, 6, L.top); r(X + 15, Y + 25 - o, 11, 5, L.top); r(X + 26, Y + 25 - o, 5, 4, L.skin); }
    // الرأس
    r(X - 9, hy - 1, 18, 2, h); r(X - 12, hy + 1, 24, 3, h); r(X - 13, hy + 4, 26, 13, h);
    if (L.style === 'hijab') {
      r(X - 13, hy + 10, 26, 11, h); r(X - 12, hy + 21, 24, 5, h); r(X - 10, hy + 26, 20, 4, h); r(X - 5, hy + 30, 11, 3, h);
      r(X - 8, hy + 8, 16, 12, L.skin); r(X - 6, hy + 6, 12, 16, L.skin); r(X - 6, hy + 25, 12, 1, mix(h, INK, .3)); r(X - 2, hy + 28, 9, 1, mix(h, INK, .3)); r(X - 7, hy + 5, 14, 1, L.hi);
    } else {
      r(X - 13, hy + 10, 3, 10, h); r(X + 10, hy + 10, 3, 10, h);
      r(X - 10, hy + 8, 20, 11, L.skin); r(X - 9, hy + 19, 18, 2, L.skin); r(X - 6, hy + 21, 12, 1, L.skin);
      r(X - 10, hy + 7, 20, 3, h); r(X - 10, hy + 10, 7, 2, h); r(X + 6, hy + 10, 4, 2, h); r(X - 8, hy + 3, 9, 2, L.hi);
      if (L.style === 'long') { r(X + 7, hy + 1, 5, 5, '#ffd977'); r(X + 9, hy + 3, 1, 1, '#d6456b'); }
    }
    const blink = !still && f % 46 < 2, e = L.style === 'hijab' ? 6 : 7;
    for (const x of [X - e, X + e - 3]) {
      if (party || pet || m === 'break') { r(x, hy + 14, 1, 2, INK); r(x + 1, hy + 13, 1, 1, INK); r(x + 2, hy + 14, 1, 2, INK); }
      else if ((m === 'focus' && !st.alert) || blink) { r(x, hy + 15, 3, 1, INK); if (!blink) r(x, hy + 16, 2, 1, INK); }
      else { r(x, hy + 12, 3, 4, INK); r(x, hy + 12, 1, 1, '#fff'); }
    }
    r(X - e - 1, hy + 17, 3, 2, '#e8806f'); r(X + e - 2, hy + 17, 3, 2, '#e8806f');
    if (party) { r(X - 2, hy + 17, 4, 3, '#8c1f45'); r(X - 1, hy + 19, 2, 1, '#ff9aa8'); } else r(X - 1, hy + 18, 2, 1, '#8c3a3a');
    if (cup) { const s = !still && f % 60 < 24 ? 0 : 8; r(X + 3, hy + 23 + s, 9, 8, INK); r(X + 4, hy + 24 + s, 7, 6, '#fff0cf'); r(X + 4, hy + 26 + s, 7, 1, '#d6456b'); r(X + 10, hy + 26 + s, 4, 4, L.skin); }
    g = real;
    // حدّ داكن حول الشخصية
    oc.globalCompositeOperation = 'source-over'; oc.clearRect(0, 0, 80, 100); oc.drawImage(spr, 0, 0);
    oc.globalCompositeOperation = 'source-in'; oc.fillStyle = INK; oc.fillRect(0, 0, 80, 100);
    const bx = cx - 40, by = oy + 92;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(sil, bx + a, by + b);
    g.drawImage(spr, bx, by);
    return L;
  }

  function desk(st, f, L) {
    const y = oy + 150, x = cx - 62, m = st.mode, p = st.p;
    r(x + 4, y + 6, 116, 40, INK); r(x + 6, y + 7, 112, 14, '#8a4f37'); r(x + 6, y + 7, 112, 2, '#6d3b30');
    r(x + 10, y + 21, 104, 25, mix('#2d1d2c', '#5a3433', p));
    r(x + 6, y + 21, 7, 25, '#8a4f37'); r(x + 111, y + 21, 7, 25, '#8a4f37');
    r(cx - 14, y + 10, 28, 8, '#a8623f'); r(cx - 3, y + 13, 6, 2, '#ffd977');
    r(x - 1, y - 1, 126, 8, INK); r(x, y, 124, 5, '#c98450'); r(x, y, 124, 1, '#e8ab72'); r(x, y + 5, 124, 1, '#a8623f');
    // المصباح
    const lit = p < .8, lx = x + 11; r(lx - 6, y - 4, 14, 4, INK); r(lx - 5, y - 3, 12, 2, '#7fb7a6'); r(lx, y - 21, 2, 17, INK);
    r(lx - 9, y - 33, 20, 13, INK); r(lx - 5, y - 32, 12, 4, lit ? '#ffe9a6' : '#e8a637'); r(lx - 8, y - 28, 18, 7, lit ? '#ffd977' : '#d99b3d');
    // كومة كتب وكوب
    const k = x + 88; [['#8fa3e0', 26], ['#d6456b', 22]].forEach(([c, w], i) => { r(k + i * 2, y - 6 - i * 5, w, 6, INK); r(k + 1 + i * 2, y - 5 - i * 5, w - 2, 4, c); r(k + w - 5 + i * 2, y - 4 - i * 5, 4, 2, '#fff0cf'); });
    if (st.hours >= 2) monitor(st, f);
    if (m !== 'break' && m !== 'paused' && !(act && act.k === 'visit')) { r(k + 5, y - 19, 11, 9, INK); r(k + 15, y - 17, 4, 5, INK); r(k + 6, y - 18, 9, 7, '#fff0cf'); r(k + 6, y - 15, 9, 1, '#d6456b');
      const s = calm.matches ? 0 : f >> 3 & 1; g.globalAlpha = .6; r(k + 8 + s, y - 24, 1, 3, '#fff'); r(k + 11 - s, y - 27, 1, 4, '#fff'); g.globalAlpha = 1; }
    // الدفتر المفتوح واليد التي تكتب
    r(cx - 17, y - 5, 34, 8, INK); r(cx - 16, y - 4, 32, 6, '#fff6e0'); r(cx, y - 4, 1, 6, '#d3b48c');
    for (let i = 0; i < 2; i++) { r(cx - 13, y - 3 + i * 2, 10, 1, '#c9b7a6'); r(cx + 3, y - 3 + i * 2, m === 'focus' && !petting(f) ? 3 + ((f >> 3) + i * 4) % 9 : 9, 1, '#c9b7a6'); }
    if (m === 'focus' || m === 'idle') {
      const mv = m === 'focus' && !calm.matches ? (f >> 1) % 6 : 0, wave = m === 'idle' && f % 80 < 26;
      const hx = cx + 7 + (mv < 3 ? mv : 6 - mv); if (!petting(f)) { r(hx - 1, y - 8, 8, 6, INK); r(hx, y - 7, 6, 4, L.skin); r(hx + 5, y - 7, 4, 4, L.top); r(hx - 1, y - 9, 2, 7, '#e8a637'); }
      if (!wave) { r(cx - 17, y - 7, 9, 6, INK); r(cx - 16, y - 6, 4, 4, L.top); r(cx - 13, y - 6, 4, 4, L.skin); }
    }
    if (lit) { g.globalCompositeOperation = 'lighter'; for (const R of [16, 27, 40]) { g.fillStyle = `rgba(255,190,90,${(.09 * (1 - p)).toFixed(3)})`; for (let i = -R; i < R; i += 2) { const w = Math.round(Math.sqrt(R * R - i * i) / 2) * 2; g.fillRect(lx + 1 - w, y - 24 + i, w * 2, 2); } } g.globalCompositeOperation = 'source-over'; }
  }

  /* القطة: تنام غالبًا، ومن حين لآخر تزور المكتب أو تتمشى أو تلعب */
  const CAT = '#e8a05a', CATD = '#c4713c';
  let act = null, nextAct = 150, lastF = 0;
  const ACTS = { visit: 150, walk: 130, play: 90 };
  function startAct(F, k) { if (!act && !calm.matches) act = { k: k || ['visit', 'visit', 'walk', 'play'][Math.random() * 4 | 0], at: F }; }
  function catTime(st, F) {
    if (st.mode === 'done') { act = null; nextAct = F + 200; return; }
    if (act && F - act.at >= ACTS[act.k]) { act = null; nextAct = F + (st.mode === 'focus' ? 600 + Math.random() * 500 : 120 + Math.random() * 120); }
    if (!act && F >= nextAct) startAct(F);
  }
  const petting = F => !!act && act.k === 'visit' && F - act.at > 32 && F - act.at < 116;

  function catHead(hx, hy, awake, hat) {
    r(hx, hy, 20, 13, INK); r(hx + 1, hy - 4, 6, 6, INK); r(hx + 13, hy - 4, 6, 6, INK); r(hx + 1, hy + 1, 18, 11, CAT); r(hx + 2, hy - 3, 4, 5, CAT); r(hx + 14, hy - 3, 4, 5, CAT); r(hx + 3, hy - 1, 2, 2, '#e8806f'); r(hx + 15, hy - 1, 2, 2, '#e8806f');
    r(hx + 8, hy + 1, 1, 3, CATD); r(hx + 11, hy + 1, 1, 3, CATD);
    if (awake) { r(hx + 4, hy + 5, 2, 3, INK); r(hx + 14, hy + 5, 2, 3, INK); } else { r(hx + 4, hy + 6, 3, 1, INK); r(hx + 13, hy + 6, 3, 1, INK); }
    r(hx + 7, hy + 7, 6, 4, '#fff0cf'); r(hx + 9, hy + 7, 2, 1, '#8c3a3a');
    if (hat) { r(hx + 5, hy - 6, 10, 8, INK); r(hx + 2, hy, 16, 3, INK); r(hx + 6, hy - 5, 8, 6, '#ffd23f'); r(hx + 9, hy - 5, 2, 6, '#fff0a8'); r(hx + 3, hy + 1, 14, 1, '#e8a637'); }
  }
  function catSit(x, y, t, hat, eyes = true) {
    r(x + 3, y - 15, 16, 16, INK); r(x + 4, y - 14, 14, 14, CAT); r(x + 7, y - 6, 8, 6, '#fff0cf');
    r(x + 19, y - 12 - t, 4, 12, INK); r(x + 20, y - 11 - t, 2, 11, CATD); catHead(x + 1, y - 27, eyes, hat);
  }
  function catLie(x, y, b, t, hat) {
    r(x + 6, y - 11 - b, 24, 12 + b, INK); r(x + 4, y - 8, 28, 9, INK); r(x + 7, y - 10 - b, 22, 10 + b, CAT); r(x + 5, y - 7, 26, 7, CAT);
    for (const i of [15, 20, 25]) r(x + i, y - 10 - b, 2, 5, CATD);
    r(x + 12, y - 3 + t, 21, 4, INK); r(x + 13, y - 2 + t, 19, 2, CATD); catHead(x - 4, y - 12, false, hat);
  }
  function catWalk(x, y, dir, f, hat) {
    const s = f >> 1 & 1;
    for (const [i, a] of [[5, s], [10, 1 - s], [19, s], [24, 1 - s]]) { r(x + i - 1, y - 6, 5, 7 - a, INK); r(x + i, y - 6, 3, 6 - a, CATD); }
    r(x + 2, y - 15, 28, 11, INK); r(x + 3, y - 14, 26, 9, CAT); for (const i of [12, 17, 22]) r(x + i, y - 14, 2, 4, CATD);
    const tx = dir < 0 ? x + 28 : x; r(tx, y - 25 + s, 4, 13, INK); r(tx + 1, y - 24 + s, 2, 12, CATD);
    catHead(dir < 0 ? x - 8 : x + 20, y - 22, true, hat);
  }
  function heart(x, y, c) { r(x, y, 3, 3, c); r(x + 4, y, 3, 3, c); r(x, y + 2, 7, 2, c); r(x + 1, y + 4, 5, 1, c); r(x + 2, y + 5, 3, 1, c); r(x + 3, y + 6, 1, 1, c); }

  function cat(st, f) {
    const X = cx + 14, Y = oy + 208, hat = st.hours >= 20, t = f >> 4 & 1;
    if (st.mode === 'done') return catSit(X, Y - (st.party && !calm.matches ? Math.round(Math.abs(Math.sin(f * .42 + 1)) * 5) : 0), t, hat);
    if (!act) return catLie(X, Y, calm.matches || f % 40 < 20 ? 0 : 1, calm.matches ? 0 : t, hat);
    const a = f - act.at, w = f >> 2 & 1;
    if (act.k === 'visit') {
      const dx = cx + 29, dy = oy + 139, hop = q => [X + (dx - X) * q, Y + (dy - Y) * q - Math.sin(q * Math.PI) * 26];
      if (a < 20) return catSit(X, Y, w, hat);
      if (a < 28) { const [x, y] = hop((a - 20) / 8); return catSit(Math.round(x), Math.round(y), 2, hat); }
      if (a < 122) { catSit(dx, dy, w, hat, !petting(f));
        if (petting(f)) for (let i = 0; i < 2; i++) { const k = (a + i * 14) % 28; heart(dx + 4 + i * 9 + (k >> 3 & 1), dy - 36 - k / 2, i ? '#ff9aa8' : '#d6456b'); } return; }
      if (a < 130) { const [x, y] = hop(1 - (a - 122) / 8); return catSit(Math.round(x), Math.round(y), 2, hat); }
      return catSit(X, Y, w, hat);
    }
    if (act.k === 'walk') {
      const L = cx - 58;
      if (a < 10) return catSit(X, Y, w, hat);
      if (a < 55) return catWalk(Math.round(X + (L - X) * (a - 10) / 45), Y, -1, f, hat);
      if (a < 85) return catSit(L, Y, w, hat, a % 20 > 2);
      return catWalk(Math.round(L + (X - L) * (a - 85) / 45), Y, 1, f, hat);
    }
    const bx = cx - 8 + Math.round(Math.sin(a / 7) * 14); // كرة الصوف
    r(bx, Y - 8, 9, 9, INK); r(bx + 1, Y - 7, 7, 7, '#d6456b'); r(bx + 2 + (a >> 2) % 4, Y - 6, 1, 5, '#ff9aa8');
    catSit(X, Y, w, hat); const reach = bx > cx - 6 ? 7 : 3; r(X + 4 - reach, Y - 9, reach + 3, 5, INK); r(X + 5 - reach, Y - 8, reach + 3, 3, CAT);
  }

  // أشياء تظهر في الغرفة مع تراكم ساعات الدراسة (الأرقام نفسها في ROOM داخل app.js)
  function rewardsWall(st, f) {
    const h = st.hours, p = st.p;
    if (h >= 5) { const x = cx - 89, y = oy + 42; r(x, y, 29, 27, INK); r(x + 1, y + 1, 27, 25, '#2f62a8'); // مخطط هندسي لجسر
      for (let i = 5; i < 27; i += 5) { r(x + i, y + 1, 1, 25, '#3b72bb'); r(x + 1, y + i, 27, 1, '#3b72bb'); }
      r(x + 3, y + 18, 23, 1, '#dcecff'); r(x + 8, y + 7, 1, 15, '#dcecff'); r(x + 20, y + 7, 1, 15, '#dcecff');
      [[4, 14], [5, 12], [6, 10], [7, 8], [9, 8], [10, 10], [11, 12], [12, 14], [14, 15], [16, 14], [17, 12], [18, 10], [19, 8], [21, 8], [22, 10], [23, 12], [24, 14]].forEach(([a, b]) => r(x + a, y + b, 1, 2, '#dcecff')); }
    if (h >= 9) for (let i = 0; i <= 12; i++) { const x = cx - 48 + i * 8, y = oy + 58 + Math.round(Math.sin((i % 6) / 6 * Math.PI) * 7); // أضواء معلّقة
      if (i < 12) for (let k = 0; k < 8; k += 2) r(x + k, oy + 58 + Math.round(Math.sin((i % 6 + k / 8) / 6 * Math.PI) * 7), 2, 1, INK);
      const on = calm.matches || (f + i * 9) % 36 > 7; r(x - 1, y + 1, 3, 4, on ? SPINES[[1, 0, 2, 3][i % 4]] : '#6d5a66'); }
  }
  function rewardsFloor(st, f) {
    const h = st.hours, w = f >> 3 & 1;
    if (h >= 14) { const x = cx - 88, y = oy + 172; // روبوت صغير
      r(x + 9, y - 6, 1, 5, INK); r(x + 8, y - 8, 3, 3, w ? '#d6456b' : '#ff9aa8');
      r(x + 1, y - 2, 17, 13, INK); r(x + 2, y - 1, 15, 11, '#c5d3dc'); r(x + 4, y + 2, 11, 5, '#1b2450'); const bl = f % 50 < 3 ? 1 : 3; r(x + 6, y + 3, 2, bl, '#7df0d2'); r(x + 11, y + 3, 2, bl, '#7df0d2');
      r(x + 3, y + 11, 13, 12, INK); r(x + 4, y + 11, 11, 11, '#8ea3b3'); r(x + 7, y + 14, 5, 4, '#ffd977');
      r(x, y + 12 - w, 3, 8, INK); r(x + 16, y + 11 + w, 3, 8, INK); r(x + 3, y + 23, 5, 4, INK); r(x + 11, y + 23, 5, 4, INK); }
    if (h >= 30) { const x = cx + 63, y = oy + 146; // تلسكوب
      for (let i = 0; i < 26; i += 2) { r(x + 12 - i * .35, y + 16 + i, 3, 2, INK); r(x + 13 + i * .35, y + 16 + i, 3, 2, INK); } r(x + 13, y + 16, 2, 26, INK);
      for (let i = 0; i < 9; i++) { const k = i > 5 ? 1 : 0; r(x + i * 3, y + 14 - i * 2 - k, 4, 8 + k * 2, INK); } for (let i = 0; i < 9; i++) { const k = i > 5 ? 1 : 0; r(x + i * 3 + 1, y + 15 - i * 2 - k, 3, 6 + k * 2, i > 5 ? '#e8a637' : '#8fa3e0'); } }
  }
  function monitor(st, f) { // الحاسوب
    const x = cx - 39, y = oy + 150; r(x + 8, y - 5, 5, 5, INK); r(x + 4, y - 2, 13, 2, INK);
    r(x, y - 20, 21, 16, INK); r(x + 1, y - 19, 19, 13, '#c5d3dc'); r(x + 2, y - 18, 17, 11, '#1b2450');
    const n = st.mode === 'focus' ? (f >> 3) % 24 : 24;
    [[0, 7, '#7df0d2'], [2, 9, '#ffd977'], [2, 6, '#ff9aa8'], [0, 11, '#8fa3e0']].forEach(([a, w, c], i) => { const l = Math.min(w, n - i * 5); if (l > 0) r(x + 4 + a, y - 16 + i * 2, l, 1, c); });
  }

  function party(st) {
    if (!st.party) { confetti = []; return; }
    if (!confetti.length) for (let i = 0; i < 70; i++) confetti.push({ x: cx + (Math.random() - .5) * Math.min(W, 260), y: calm.matches ? Math.random() * oy + Math.random() * 190 : -Math.random() * 160, v: 1.2 + Math.random() * 1.6, c: SPINES[i % 6], k: Math.random() * 9 | 0 });
    for (const c of confetti) {
      if (!calm.matches) { c.y += c.v; c.x += Math.sin((c.y + c.k * 9) / 12) * .7; if (c.y > oy + 224 && st.party > 3) c.y = -6; if (c.y > oy + 224) continue; }
      const flat = (c.y / 5 + c.k & 1); r(c.x, c.y, flat ? 4 : 2, flat ? 2 : 4, c.c);
    }
  }

  // st: { mode, p, text, look, books, hours, alert, party }  حيث party ثوانٍ متبقية للاحتفال
  function draw(st, f) {
    if (calm.matches) { f = 40; act = null; } else catTime(st, f);
    lastF = f; background(st, f); rewardsFloor(st, f); clock(st.text);
    const L = girl(st, f); desk(st, f, L); cat(st, f); party(st);
  }
  const hitGirl = (px, py) => Math.abs(px / S - cx) < 26 && py / S > oy + 104 && py / S < oy + 152;
  const hitCat = (px, py) => { const x = px / S - cx, y = py / S - oy; return act && act.k === 'visit' ? x > 26 && x < 56 && y > 106 && y < 146 : x > (act ? -66 : 6) && x < 56 && y > 180 && y < 216; };
  return { draw, resize, hitGirl, hitCat, wakeCat: k => startAct(lastF, k), looks: LOOKS.length };
})();
