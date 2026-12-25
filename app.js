const $ = id => document.getElementById(id);
const KEY = 'pixel-focus-v1', MIN = 60000;
const LINES = {
  idle: ["Hi! Set the time and I'll study with you to the end.", "Grab your book and some water. I'm ready when you are.", 'Future engineer, your desk is waiting.', "What are we learning today? I've sharpened my pencil.", "One session now is a gift to tomorrow's you."],
  focus: [
    [0, "Here we go! Put your phone down, I'll be right here."], [.1, 'Starting is the hardest part, and you did it.'],
    [.25, 'A quarter done. Keep that calm pace.'], [.5, 'Halfway there! Look, the sky is changing.'],
    [.75, 'Last quarter. Dawn is getting close.'], [.9, 'So close! The sun is about to rise.']],
  // تتبدّل كل خمس دقائق بين المحطات أعلاه
  more: ["I'm writing, you're writing. Great team!", 'Every problem you solve is engineering practice.', 'Stuck? Break it into smaller parts. Engineers do.', "You're doing great. One more page together.", 'Bridges are built one beam at a time. So is this.', 'Breathe in, shoulders down, next line.',
    'Engineering school is a little closer than an hour ago.', "Don't rush. Understanding beats speed.", 'Mistakes are just data. Try again.', "Deep focus looks good on you.", 'Future engineer at work. Do not disturb!', 'Say it in your own words. Does it still make sense?'],
  phone: ['Hey, leave the phone! Back to your book, deep focus.', "Nothing here is more important than your page.", "Phone face down, please. I'll watch the clock for you.", 'Your goal is in the book, not on this screen.', "I've got the timer. You've got the studying.", 'Engineers finish what they start. Put me down!'],
  away: ['Welcome back. Other apps can wait, your goal is here.', 'You left for a bit. Phone down, and we go deep again.', 'There you are! Let the notifications wait.'],
  tap: ["You're stronger than you think.", 'One line at a time.', "I'm proud of you.", 'I like studying with you.', 'Can you picture it? You, in your engineering class.', "Hi! Shall we get something done?"],
  cat: ['Prrr... she says you may continue.', 'She likes you. She likes snacks more.', 'Meow! That means "keep studying".', 'She wants to be an engineer too. Mostly of naps.'],
  paused: ["Short pause. I'll sip my tea and wait for you.", 'Take a breath. Your page will still be there.', "Paused. Don't let the phone steal your break!"],
  break: ['Well done. Stretch, drink water, rest your eyes.', 'Break time! Walk around a little.', 'Look out of a window, far away. Your eyes will thank you.'],
  breakOver: "Break's over. Ready for another session?",
  // [من كم ساعة، العبارات]
  goal: [
    [0, ['Your first steps toward engineering school!', 'Your engineering goal just got a little closer.']],
    [5, ['Engineering school is getting closer. I can feel it.', "This is how engineering students are made."]],
    [14, ["Look how far you've come. Engineering is within reach!", 'You already think like an engineer.']],
    [30, ['So many hours! Engineering student, that has your name on it.', "Your engineering goal is right ahead. Don't stop now."]]],
};
// ما يظهر في الغرفة بعد عدد من ساعات الدراسة (الرسم في room.js)
const ROOM = [[2, 'a computer'], [5, 'a bridge blueprint'], [9, 'string lights'], [14, 'a little robot'], [20, 'a hard hat for the cat'], [30, 'a telescope']];
let lastPick;
const pick = a => { let t; do t = a[Math.random() * a.length | 0]; while (t === lastPick && a.length > 1); return lastPick = t; };
const today = t => new Date(t).toLocaleDateString('en-CA');

let s = { mode: 'idle', len: 60, end: 0, left: 0, total: 0, look: 0, sound: true, day: '', minutes: 0, all: null };
try { Object.assign(s, JSON.parse(localStorage.getItem(KEY))); } catch {}
s.all ??= s.minutes; // من نسخة سابقة
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

let frame = 0, partyUntil = 0, lastLine = '', lastStone = -1, tapUntil = 0, news = [], newsAt = 0, ac, lock, installEvt;
const say = t => { if ($('say').textContent !== t) $('say').textContent = t; };

/* الصوت */
function wakeAudio() { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch {} }
function tune(notes, step = .14) {
  if (!s.sound || !ac) return;
  notes.forEach((n, i) => {
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + .05 + i * step;
    o.type = 'square'; o.frequency.value = 440 * 2 ** (n / 12);
    v.gain.setValueAtTime(.07, t); v.gain.exponentialRampToValueAtTime(.001, t + step * 1.9);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + step * 2);
  });
}

/* إبقاء الشاشة مضاءة أثناء الجلسة */
async function keepAwake() {
  const want = s.mode === 'focus' || s.mode === 'break';
  if (!want) { lock?.release().catch(() => {}); lock = null; return; }
  if ((lock && !lock.released) || document.hidden || !navigator.wakeLock) return;
  try { lock = await navigator.wakeLock.request('screen'); } catch {}
}

function setMode(mode) { s.mode = mode; lastLine = ''; lastStone = -1; tapUntil = 0; if (mode !== 'done') partyUntil = 0; save(); ui(); keepAwake(); }
function run(mode, minutes) { s.total = minutes * MIN; s.end = Date.now() + s.total; setMode(mode); }
function startFocus() { tune([3, 7, 10], .1); run('focus', s.len); }
const breakLen = () => s.len >= 50 ? 10 : 5;
const doneLine = () => `${s.total === 60 * MIN ? 'You finished a full hour' : 'You finished the session'}! The sun came up for you. Today: ${s.minutes} minutes`;
const goalLine = () => pick(LINES.goal.filter(([h]) => s.all / 60 >= h).pop()[1]);
const chat = (lines, ms = 7000) => { news = []; tapUntil = Date.now() + ms; say(pick(lines)); };
let leftAt = Date.now();
function showLen() {
  document.querySelectorAll('[data-len]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.len === s.len));
  document.querySelector('[data-step="-5"]').disabled = s.len <= 5; document.querySelector('[data-step="5"]').disabled = s.len >= 90;
}
function progressLine() {
  const h = Math.floor(s.all / 60), next = ROOM.find(([n]) => s.all / 60 < n);
  return `${h}h ${s.all % 60}m studied so far. ` + (next ? `At ${next[0]}h your room gets ${next[1]}.` : 'Your room is complete. Engineering is next!');
}

function rollDay(t) { const d = today(t); if (s.day !== d) { s.day = d; s.minutes = 0; } }
function finish() {
  if (s.mode === 'break') { setMode('idle'); say(LINES.breakOver); tune([10, 7, 10]); return; }
  rollDay(s.end); const got = Math.round(s.total / MIN), before = s.all / 60;
  s.minutes += got; s.all += got;
  const gift = ROOM.filter(([h]) => before < h && s.all / 60 >= h).map(g => g[1]);
  partyUntil = Date.now() + 14000;
  setMode('done');
  news = [doneLine(), ...(gift.length ? [`New in your room: ${gift.join(' and ')}!`] : []), goalLine()]; newsAt = Date.now();
  tune([3, 3, 7, 10, 15, 10, 15, 19]);
  navigator.vibrate?.([150, 80, 150, 80, 300]);
}

function ui() {
  const m = s.mode, A = $('main'), B = $('second');
  $('lengths').hidden = m !== 'idle';
  $('extras').hidden = m === 'focus';
  showLen();
  A.textContent = { idle: 'Start focusing', focus: 'Pause', paused: 'Resume', done: 'Take a break', break: 'End break' }[m];
  A.classList.toggle('primary', m !== 'focus' && m !== 'break');
  B.hidden = m !== 'paused' && m !== 'done';
  B.textContent = m === 'paused' ? 'End' : 'New session';
  $('sound').textContent = s.sound ? 'Mute' : 'Unmute';
  $('install').hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (m === 'idle') say(pick(LINES.idle));
  if (m === 'paused' || m === 'break') say(pick(LINES[m]));
  if (m === 'done' && !news.length) say(doneLine());
}

$('main').onclick = () => {
  wakeAudio();
  ({ idle: startFocus,
    focus() { s.left = Math.max(1000, s.end - Date.now()); setMode('paused'); },
    paused() { s.end = Date.now() + s.left; setMode('focus'); },
    done() { run('break', breakLen()); },
    break() { setMode('idle'); } })[s.mode]();
};
$('second').onclick = () => { wakeAudio(); setMode('idle'); };
$('lengths').onclick = e => {
  const { len, step } = e.target.dataset; if (!len && !step) return;
  s.len = len ? +len : Math.min(90, Math.max(5, s.len + +step)); save(); showLen(); tick();
};
$('progress').onclick = () => chat([progressLine()], 9000);
$('look').onclick = () => { s.look = (s.look + 1) % Room.looks; save(); };
$('sound').onclick = () => { s.sound = !s.sound; save(); $('sound').textContent = s.sound ? 'Mute' : 'Unmute'; wakeAudio(); tune([7, 10]); };
$('room').onclick = e => {
  const cat = Room.hitCat(e.clientX, e.clientY);
  if (s.mode === 'focus') return chat(LINES.phone); // أي لمسة أثناء التركيز: اتركي الهاتف
  if (s.mode === 'done') return;
  if (cat) { wakeAudio(); tune([17, 21, 19], .07); Room.wakeCat(); chat(LINES.cat); }
  else if (Room.hitGirl(e.clientX, e.clientY)) chat(LINES.tap);
};

/* التثبيت */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = async () => {
  if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  tapUntil = Date.now() + 15000;
  say(ios ? 'In Safari, tap Share, then “Add to Home Screen”.' : 'Open the browser menu (⋮) and choose “Install app” or “Add to Home screen”.');
};

function tick() {
  const now = Date.now(); frame++;
  const timed = s.mode === 'focus' || s.mode === 'break';
  if (timed && now >= s.end) finish();
  const m = s.mode;
  const left = m === 'idle' ? s.len * MIN : m === 'done' ? 0 : m === 'paused' ? s.left : s.end - now;
  const sec = Math.max(0, Math.ceil(left / 1000)), text = [sec / 60 | 0, sec % 60].map(n => String(n).padStart(2, '0')).join(':');
  const p = m === 'idle' ? 0 : m === 'done' || m === 'break' ? 1 : Math.min(1, Math.max(0, 1 - left / s.total));
  if (m === 'focus' && now > tapUntil) {
    const stone = LINES.focus.filter(l => p >= l[0]).length - 1, key = stone + ':' + Math.floor((s.total - left) / (5 * MIN));
    if (key !== lastLine) { say(stone !== lastStone ? LINES.focus[stone][1] : pick(LINES.more)); lastLine = key; lastStone = stone; }
    else if (tapUntil) say(pick(LINES.more));
    tapUntil = 0;
  } else if (tapUntil && now > tapUntil) { tapUntil = 0; ui(); }
  if (m === 'done' && news.length) say(news[Math.min(news.length - 1, (now - newsAt) / 6000 | 0)]);
  $('time').textContent = 'Time left ' + text;
  if (!document.hidden) Room.draw({ mode: m, p, text, look: s.look, books: Math.min(10, Math.ceil(s.all / 60)), hours: s.all / 60, alert: m === 'focus' && now < tapUntil, party: Math.max(0, (partyUntil - now) / 1000) }, frame);
}

if (s.day !== today(Date.now()) && s.mode !== 'focus') { rollDay(Date.now()); if (s.mode === 'done') s.mode = 'idle'; }
addEventListener('resize', () => { Room.resize(); tick(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { leftAt = Date.now(); return; }
  tick(); keepAwake();
  if (s.mode === 'focus' && Date.now() - leftAt > 5000) chat(LINES.away); });
ui(); Room.resize(); tick(); keepAwake(); setInterval(tick, 100);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
