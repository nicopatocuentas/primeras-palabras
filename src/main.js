import '@fontsource-variable/fredoka';
import './style.css';
import { registerSW } from 'virtual:pwa-register';
import { h, sleep, shuffle, sample, holdButton, confetti, toast, fmt } from './ui.js';
import { getSettings, saveSettings, askPersistent, wipeAll, logAdd, logAll, logDel, blobKeys, blobGet } from './db.js';
import { WORDS, WORD_BY_ID, CATS, PHRASES, labelOf, withArticle } from './words.js';
import { imageFor, hasFamilyPhoto, addPhoto, removePhotos, say, stopAudio, hasClip, saveClip, deleteClip, startRecording } from './media.js';
import { exportPack, importPack, downloadBlob } from './pack.js';
import { SONGS, TIPS, EVIDENCE, DISCLAIMER, FARM } from './content.js';

registerSW({ immediate: true });
const app = document.getElementById('app');
let S;
const ACTIVITIES = new Set(['cards', 'where', 'doors', 'choose', 'farm', 'sound', 'songs', 'song']);
const session = { elapsed: 0, ended: false, el: null };
let route = { name: 'home', arg: null };
let cleanup = null;

/* ---------- sesión ---------- */
setInterval(() => {
  if (!S || !ACTIVITIES.has(route.name) || session.ended || !S.sessionMin) return;
  session.elapsed++; paintTimer();
  if (session.elapsed >= S.sessionMin * 60) endSession();
}, 1000);
function paintTimer() {
  if (!session.el || !S.sessionMin) return;
  const left = Math.max(0, S.sessionMin * 60 - session.elapsed);
  session.el.textContent = '⏱ ' + fmt(left);
  session.el.classList.toggle('low', left <= 60);
}
function endSession() {
  session.ended = true; stopAudio(); say(['fin']);
  const box = h('div', { class: 'end' },
    h('div', { class: 'big' }, '👋'),
    h('h1', {}, '¡Chao, chao!'),
    h('p', {}, 'Terminamos por hoy. Ahora a jugar con mamá y papá, sin pantalla.'),
    holdButton('Adulto: seguir 5 min', 2500, () => { session.elapsed = Math.max(0, S.sessionMin * 60 - 300); session.ended = false; box.remove(); }, 'wide'),
    h('button', { class: 'btn alt', onclick: () => { box.remove(); go('home'); } }, 'Ir al inicio'));
  document.body.append(box);
}

/* ---------- navegación ---------- */
function go(name, arg = null) { location.hash = '#/' + name + (arg ? '/' + arg : ''); }
function parse() {
  const [n, a] = (location.hash.replace(/^#\//, '') || 'home').split('/');
  return { name: n || 'home', arg: a || null };
}
window.addEventListener('hashchange', render);

const TITLES = { home: 'Primeras palabras', cards: 'Tarjetas', where: '¿Dónde está?', doors: 'Toca y descubre', choose: '¿Cuál quieres?', farm: 'Granja', sound: '¿Quién hace así?', songs: 'Canciones con gestos', song: 'Canción',
  log: 'Registro de palabras', adult: 'Zona de adultos', evidence: 'Evidencia', credits: 'Créditos', guion: 'Lista para grabar', setup: 'Bienvenidos' };

async function render() {
  if (!S) S = await getSettings();
  route = parse();
  if (!S.setupDone && route.name !== 'setup') { location.hash = '#/setup'; return; }
  if (cleanup) { try { cleanup(); } catch (e) { /* nada */ } cleanup = null; }
  stopAudio();
  document.body.dataset.screen = route.name;
  const back = route.name === 'home' ? null : (['song'].includes(route.name) ? 'songs' : (['evidence', 'credits', 'guion'].includes(route.name) ? 'adult' : 'home'));
  const timer = ACTIVITIES.has(route.name) && S.sessionMin ? h('div', { class: 'timer' }) : null;
  session.el = timer; if (timer) paintTimer();
  const top = h('div', { class: 'top noprint' },
    back ? h('button', { class: 'iconbtn', 'aria-label': 'Volver', onclick: () => go(back) }, back === 'home' ? '🏠' : '←') : null,
    h('h1', {}, TITLES[route.name] || ''), timer,
    route.name === 'home' ? holdButton('⚙️', 2200, () => go('adult')) : null);
  const screen = h('div', { class: 'screen' });
  app.replaceChildren(top, screen);
  const fn = SCREENS[route.name] || SCREENS.home;
  const node = await fn(screen);
  if (node) screen.append(node);
  if (ACTIVITIES.has(route.name) && S.tips) app.append(h('div', { class: 'adultbar noprint' }, '👀 Siempre con un adulto al lado. Conversen: espere, escuche y celebre cada intento.'));
}

const tipBox = key => S.tips && TIPS[key] ? h('details', { class: 'hint noprint' }, h('summary', {}, '💡 Para el adulto'), h('div', { class: 'body' }, TIPS[key][Math.floor(Math.random() * TIPS[key].length)])) : null;
const gamePool = () => WORDS.filter(w => w.cat !== 'palabras');
function pickWord(exclude = []) {
  const all = gamePool().filter(w => !exclude.includes(w.id));
  const foc = all.filter(w => S.focus.includes(w.id));
  const src = foc.length >= 3 && Math.random() < 0.6 ? foc : all;
  return src[Math.floor(Math.random() * src.length)];
}
const lab = id => labelOf(WORD_BY_ID[id], S);

function picImg(im, extra = '') { return h('img', { src: im.src, alt: '', class: ((im.emoji || im.textcard) ? 'emoji ' : '') + extra, draggable: 'false' }); }

/* ---------- pantallas ---------- */
const SCREENS = {};

SCREENS.home = async () => {
  const name = S.childName;
  const tiles = [
    ['cards', 'FOTO:manzana', 'Tarjetas', 'Ver y escuchar', 'c1'],
    ['where', 'FOTO:ojo', '¿Dónde está?', 'Buscar y apuntar', 'c2'],
    ['doors', 'FOTO:flor', 'Toca y descubre', 'Abrir puertas', 'c3'],
    ['choose', 'FOTO:galleta', '¿Cuál quieres?', 'Elegir entre dos', 'c4'],
    ['farm', 'FOTO:vaca', 'Granja', 'Escuchar animales', 'c2'],
    ['sound', 'FOTO:caballo', '¿Quién hace así?', 'Adivinar el sonido', 'c1'],
    ['songs', 'FOTO:pollito', 'Canciones', 'Con gestos', 'c5']
  ];
  return h('div', {},
    h('div', { class: 'hello' }, name ? `¡Hola, ${name}!` : '¡Hola!'),
    h('p', { class: 'sub' }, 'Jueguen juntos. Un adulto siempre al lado.'),
    h('div', { class: 'home' }, tiles.map(([r, e, t, s, c]) =>
      h('button', { class: 'tile ' + c, onclick: () => { if (ACTIVITIES.has(r) && session.ended) return endSession(); go(r); } },
        h('span', { class: 'big' }, e.startsWith('FOTO:') ? h('img', { src: `./stock/${e.slice(5)}.jpg`, alt: '', class: 'tilepic' }) : e), t, h('small', {}, s)))),
    h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '14px' } }, h('button', { class: 'btn ghost small', onclick: () => go('log') }, '📝 Registro de palabras (adultos)')),
    h('p', { class: 'note', style: { textAlign: 'center' } }, 'Sin anuncios. Las fotos y voces se quedan en este dispositivo.'));
};

/* Tarjetas */
SCREENS.cards = async () => {
  let cat = 'todas', list = WORDS, i = 0, down = null;
  const chips = h('div', { class: 'chips noprint' });
  const card = h('div', { class: 'bigcard' });
  const tipHost = h('div');
  async function paint(speak = false) {
    const w = list[i]; const im = await imageFor(w.id);
    card.replaceChildren(
      im.family ? h('div', { class: 'famtag' }, '💛 Familia') : null,
      h('div', { class: 'pic' }, picImg(im)),
      h('div', { class: 'word' }, labelOf(w, S)),
      h('div', { class: 'note' }, `${i + 1} de ${list.length}`));
    if (speak) say([w.id]);
  }
  function paintChips() {
    chips.replaceChildren(...[{ id: 'todas', name: 'Todas', icon: '⭐' }, ...CATS].map(c =>
      h('button', { class: 'chip' + (cat === c.id ? ' on' : ''), onclick: () => { cat = c.id; list = c.id === 'todas' ? WORDS : WORDS.filter(w => w.cat === c.id); i = 0; paintChips(); paint(); } }, `${c.icon} ${c.name}`)));
  }
  card.addEventListener('pointerdown', e => { down = e.clientX; });
  card.addEventListener('pointerup', e => {
    if (down == null) return; const dx = e.clientX - down; down = null;
    if (Math.abs(dx) > 60) { i = (i + (dx < 0 ? 1 : list.length - 1)) % list.length; paint(true); } else say([list[i].id]);
  });
  const step = d => { i = (i + d + list.length) % list.length; paint(true); };
  paintChips(); await paint();
  tipHost.append(tipBox('tarjetas') || '');
  return h('div', { style: { display: 'contents' } }, chips, card,
    h('div', { class: 'navrow' }, h('button', { class: 'navbtn', onclick: () => step(-1) }, '◀'), h('button', { class: 'navbtn say', onclick: () => say([list[i].id]) }, '🔊'), h('button', { class: 'navbtn', onclick: () => step(1) }, '▶')),
    tipHost);
};

/* ¿Dónde está? */
SCREENS.where = async () => {
  const host = h('div', { style: { display: 'contents' } });
  let rounds = 0;
  async function round() {
    if (rounds >= 5) {
      host.replaceChildren(h('div', { class: 'panel', style: { textAlign: 'center' } }, h('div', { style: { fontSize: '4rem' } }, '🎉'), h('h2', {}, '¡Muy bien jugado!'),
        h('p', {}, 'Ahora conversen: «¿Dónde está el pan? ¡Aquí está el pan!»'), h('button', { class: 'btn', onclick: () => { rounds = 0; round(); } }, 'Jugar otra vez')));
      say(['bien']); return;
    }
    rounds++;
    const target = pickWord();
    const others = sample(gamePool().filter(w => w.id !== target.id && w.cat !== target.cat), 2);
    const opts = shuffle([target, ...others]);
    const ims = await Promise.all(opts.map(w => imageFor(w.id, 'first')));
    let locked = false;
    const choices = h('div', { class: 'choices' }, opts.map((w, k) => {
      const b = h('button', { class: 'choice', onclick: async () => {
        if (locked) return;
        if (w.id === target.id) {
          locked = true; b.classList.add('good'); confetti(host); await say(['bien', target.id]); await sleep(900); round();
        } else { b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 500); say(['donde', target.id]); }
      } }, picImg(ims[k]), labelOf(w, S));
      return b;
    }));
    host.replaceChildren(h('div', { class: 'prompt' }, `¿Dónde está ${withArticle(target, S)}?`), choices,
      h('div', { class: 'row noprint', style: { justifyContent: 'center' } }, h('button', { class: 'btn ghost', onclick: () => say(['donde', target.id]) }, '🔊 Preguntar otra vez')), tipBox('donde'));
    say(['donde', target.id]);
  }
  await round();
  return host;
};

/* Toca y descubre (puertas) */
SCREENS.doors = async () => {
  const words = sample(gamePool(), 4);
  const imgs = await Promise.all(words.map(w => imageFor(w.id, 'first')));
  const doors = h('div', { class: 'doors' }, words.map((w, k) => {
    const d = h('button', { class: 'door' },
      h('div', { class: 'cover' }, '🚪', h('span', { class: 'knob' })),
      h('div', { class: 'behind' }, picImg(imgs[k]), labelOf(w, S)));
    d.addEventListener('click', () => {
      if (d.classList.contains('open')) { d.classList.remove('open'); return; }
      d.classList.add('open'); say(['cucu', w.id]);
    });
    return d;
  }));
  return h('div', { style: { display: 'contents' } }, h('div', { class: 'prompt' }, '¿Qué habrá detrás?'), doors,
    h('div', { class: 'row noprint', style: { justifyContent: 'center' } }, h('button', { class: 'btn ghost', onclick: () => render() }, '🔄 Otras puertas')), tipBox('puertas'));
};

/* ¿Cuál quieres? (elegir entre dos) */
SCREENS.choose = async () => {
  const host = h('div', { style: { display: 'contents' } });
  async function next() {
    const a = pickWord();
    const b = sample(gamePool().filter(w => w.id !== a.id && w.cat !== a.cat), 1)[0];
    const [ia, ib] = await Promise.all([imageFor(a.id, 'first'), imageFor(b.id, 'first')]);
    const waitBar = h('i'); const waitBox = h('div', { class: 'wait noprint' }, waitBar);
    const status = h('div', { class: 'note noprint', style: { textAlign: 'center' } }, 'Adulto: toque «Preguntar», y espere sin hablar.');
    const mk = (w, im) => h('button', { class: 'choice', onclick: async (e) => {
      const t = e.currentTarget; t.classList.add('good'); confetti(host); await say([w.id]); await sleep(500); await say(['bien']); status.textContent = `Eligió ${labelOf(w, S)}. Diga: «¡${labelOf(w, S)}! ¿Quieres más?»`;
    } }, picImg(im), labelOf(w, S));
    const pair = shuffle([[a, ia], [b, ib]]);
    host.replaceChildren(h('div', { class: 'prompt' }, `¿${labelOf(pair[0][0], S)} o ${['nina', 'mascota'].includes(pair[1][0].id) ? labelOf(pair[1][0], S) : labelOf(pair[1][0], S).toLowerCase()}?`),
      h('div', { class: 'choices' }, pair.map(([w, im]) => mk(w, im))), waitBox, status,
      h('div', { class: 'row noprint', style: { justifyContent: 'center' } },
        h('button', { class: 'btn', onclick: async () => {
          waitBar.style.transition = 'none'; waitBar.style.width = '0'; await say([pair[0][0].id, 'o', pair[1][0].id]);
          status.textContent = 'Esperen… (5 a 10 segundos). Apuntar o mirar también vale.'; waitBar.style.transition = 'width 7s linear'; waitBar.style.width = '100%';
        } }, '🔊 Preguntar'), h('button', { class: 'btn ghost', onclick: next }, 'Otras dos')), tipBox('elegir'));
  }
  await next();
  return host;
};


/* Granja: tocar al animal y escuchar su sonido real */
let farmAudio = null;
function playFarm(id) {
  return new Promise(res => {
    try { if (farmAudio) farmAudio.pause(); } catch (e) { /* nada */ }
    const a = new Audio(`./farm/${id}.mp3`); farmAudio = a; a.onended = res; a.onerror = res; a.play().catch(res);
  });
}
SCREENS.farm = async () => {
  cleanup = () => { try { if (farmAudio) farmAudio.pause(); } catch (e) { /* nada */ } };
  const imgs = await Promise.all(FARM.map(a => imageFor(a.id, 'first')));
  const bubble = h('div', { class: 'bubble' }, '¡Toque un animal!');
  let busy = false;
  const grid = h('div', { class: 'choices farm' }, FARM.map((a, i) => h('button', { class: 'choice', onclick: async (e) => {
    if (busy) return; busy = true; const el = e.currentTarget; el.classList.add('good');
    bubble.textContent = a.say; bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
    await say([a.id]); await playFarm(a.id); el.classList.remove('good'); busy = false;
  } }, picImg(imgs[i]), labelOf(WORD_BY_ID[a.id], S))));
  return h('div', { style: { display: 'contents' } }, bubble, grid, tipBox('granja'));
};

/* ¿Quién hace así? Suena el animal y se elige entre dos */
SCREENS.sound = async () => {
  cleanup = () => { try { if (farmAudio) farmAudio.pause(); } catch (e) { /* nada */ } };
  const host = h('div', { style: { display: 'contents' } });
  async function next() {
    const [a, b] = sample(FARM, 2); const [ia, ib] = await Promise.all([imageFor(a.id, 'first'), imageFor(b.id, 'first')]);
    const status = h('div', { class: 'note', style: { textAlign: 'center' } }, 'Adulto: toque «Escuchar», espere sin hablar 5 a 10 segundos. Mirar o apuntar también vale.');
    const waitBar = h('i'); const waitBox = h('div', { class: 'wait noprint' }, waitBar);
    const mk = (an, im) => h('button', { class: 'choice', onclick: async (e) => {
      const t = e.currentTarget;
      if (an.id === a.id) { t.classList.add('good'); confetti(host); await say([an.id]); await playFarm(an.id); status.textContent = `${an.say} Es ${withArticle(WORD_BY_ID[an.id], S)}. Diga: «¡${an.say.replace(/[¡!]/g, '')}! ¿Lo hacemos juntos?»`; }
      else { t.classList.add('shake'); setTimeout(() => t.classList.remove('shake'), 500); status.textContent = `Ese hace ${an.say} Escuchemos otra vez.`; }
    } }, picImg(im), labelOf(WORD_BY_ID[an.id], S));
    const pair = shuffle([[a, ia], [b, ib]]);
    host.replaceChildren(h('div', { class: 'prompt' }, '¿Quién hace así? 👂'),
      h('div', { class: 'choices' }, pair.map(([an, im]) => mk(an, im))), waitBox, status,
      h('div', { class: 'row noprint', style: { justifyContent: 'center' } },
        h('button', { class: 'btn', onclick: async () => {
          waitBar.style.transition = 'none'; waitBar.style.width = '0'; await playFarm(a.id);
          waitBar.style.transition = 'width 7s linear'; waitBar.style.width = '100%';
        } }, '🔊 Escuchar'), h('button', { class: 'btn ghost', onclick: next }, 'Otro animal')), tipBox('sonido'));
    setTimeout(() => playFarm(a.id), 400);
  }
  await next();
  return host;
};

/* Canciones */
SCREENS.songs = async () => h('div', { class: 'list' }, SONGS.map(s =>
  h('button', { class: 'tile c' + (1 + SONGS.indexOf(s) % 6), style: { flexDirection: 'row', justifyContent: 'flex-start', gap: '16px', padding: '18px' }, onclick: () => go('song', s.id) },
    h('span', { class: 'big' }, s.gesture), h('span', {}, s.title))), tipBox('canciones'),
  h('p', { class: 'note' }, 'Cante usted: las letras son tradicionales. Los espacios punteados son pausas para que ella complete con voz o con gesto.'));

SCREENS.song = async () => {
  const s = SONGS.find(x => x.id === S_ARG()) || SONGS[0];
  const lines = s.lines.map(l => {
    const parts = l.split(/(\[\[.*?\]\])/g).filter(Boolean);
    return h('div', { class: 'lyric' }, parts.map(p => {
      const m = p.match(/^\[\[(.*)\]\]$/);
      if (!m) return p;
      const g = h('span', { class: 'gap', onclick: () => { g.classList.toggle('on'); } }, m[1]);
      return g;
    }));
  });
  return h('div', { class: 'list' }, h('div', { class: 'bigcard', style: { gap: '4px' } }, h('div', { style: { fontSize: '4rem' } }, s.gesture), ...lines),
    h('div', { class: 'panel' }, h('h2', {}, '🙌 Gestos'), s.gestures),
    h('details', { class: 'hint' }, h('summary', {}, '💡 Para el adulto'), h('div', { class: 'body' }, 'Cante la línea y haga una pausa en el espacio punteado. Toque el espacio para mostrar la palabra. Celebre cualquier intento.')));
};
const S_ARG = () => route.arg;

/* Registro de palabras */
SCREENS.log = async () => {
  const host = h('div', { class: 'list' });
  async function paint() {
    const all = (await logAll()).sort((a, b) => (b.fecha + b.id).toString().localeCompare((a.fecha + a.id).toString()));
    const words = new Set(all.map(e => e.palabra.toLowerCase()));
    const today = new Date().toISOString().slice(0, 10);
    const dl = h('datalist', { id: 'dl' }, WORDS.map(w => h('option', { value: labelOf(w, S) })));
    const fPal = h('input', { class: 'in', list: 'dl', placeholder: 'Palabra o sonido (ej.: "aua" por agua)' });
    const fFecha = h('input', { class: 'in', type: 'date', value: today });
    const fModo = h('select', { class: 'in' }, ['Dijo sola', 'Imitando', 'Aproximación', 'Gesto con significado'].map(o => h('option', {}, o)));
    const fNota = h('input', { class: 'in', placeholder: 'Situación (ej.: en la comida)' });
    host.replaceChildren(
      h('div', { class: 'panel' }, h('h2', {}, `Palabras distintas anotadas: ${words.size}`), h('p', { class: 'note' }, 'Anote también aproximaciones y gestos. Una lista concreta sirve mucho en la terapia.'),
        dl, h('div', { class: 'list' }, fPal, h('div', { class: 'row' }, fFecha, fModo), fNota,
          h('button', { class: 'btn', onclick: async () => { if (!fPal.value.trim()) return toast('Escriba la palabra'); await logAdd({ fecha: fFecha.value, palabra: fPal.value.trim(), modo: fModo.value, nota: fNota.value.trim() }); toast('Anotado ✔'); paint(); } }, '➕ Agregar'))),
      h('div', { class: 'row noprint' }, h('button', { class: 'btn alt small', onclick: async () => downloadBlob(new Blob(['\ufeff' + ['Fecha,Palabra,Cómo,Situación', ...all.map(e => [e.fecha, e.palabra, e.modo, e.nota].map(x => `"${String(x || '').replace(/"/g, '""')}"`).join(','))].join('\n')], { type: 'text/csv' }), 'registro_palabras.csv') }, '⬇ Exportar CSV'),
        h('button', { class: 'btn ghost small', onclick: () => window.print() }, '🖨 Imprimir')),
      h('div', { class: 'panel' }, h('h2', {}, 'Historial'), all.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Fecha', 'Palabra', 'Cómo', 'Situación', ''].map(t => h('th', {}, t)))),
        h('tbody', {}, all.map(e => h('tr', {}, h('td', {}, e.fecha), h('td', {}, e.palabra), h('td', {}, e.modo), h('td', {}, e.nota), h('td', {}, h('button', { class: 'btn warn small noprint', onclick: async () => { if (confirm('¿Borrar este registro?')) { await logDel(e.id); paint(); } } }, '🗑')))))) : 'Aún no hay registros.'));
  }
  await paint();
  return host;
};

/* ---------- Zona de adultos ---------- */
SCREENS.adult = async () => {
  const host = h('div', { class: 'list' });
  const inp = (val, ph, on) => h('input', { class: 'in', value: val, placeholder: ph, onchange: e => on(e.target.value.trim()) });
  async function paint() {
    S = await getSettings();
    const stats = {};
    for (const w of WORDS) { stats[w.id] = { fam: await hasFamilyPhoto(w.id) }; for (const v of S.voices) stats[w.id][v.id] = await hasClip(w.id, v.id); }
    const totalClips = Object.values(stats).reduce((n, s) => n + S.voices.filter(v => s[v.id]).length, 0);

    const perfil = h('details', { class: 'panel', open: true }, h('summary', {}, '👧 Perfil y voces'),
      h('div', { class: 'list', style: { marginTop: '10px' } },
        h('label', { class: 'f' }, 'Nombre de la niña', inp(S.childName, 'Nombre', v => saveSettings({ childName: v }))),
        h('label', { class: 'f' }, 'Nombre de la mascota', inp(S.petName, 'Nombre', v => saveSettings({ petName: v }))),
        ...S.voices.map((v, k) => h('label', { class: 'f' }, `Nombre de la voz ${k + 1}`, inp(v.name, 'Nombre', async val => { const vs = S.voices.map(x => ({ ...x })); vs[k].name = val || vs[k].name; await saveSettings({ voices: vs }); paint(); }))),
        h('label', { class: 'f' }, 'Qué voz suena', h('select', { class: 'in', onchange: async e => { await saveSettings({ voiceMode: e.target.value }); } },
          h('option', { value: 'mix', selected: S.voiceMode === 'mix' }, 'Alternar (recomendado)'), ...S.voices.map(v => h('option', { value: v.id, selected: S.voiceMode === v.id }, `Solo ${v.name}`))))));

    const ses = h('details', { class: 'panel' }, h('summary', {}, '⏱ Tiempo y consejos'),
      h('div', { class: 'list', style: { marginTop: '10px' } },
        h('label', { class: 'f' }, 'Duración de cada sesión', h('select', { class: 'in', onchange: async e => { await saveSettings({ sessionMin: +e.target.value }); session.elapsed = 0; session.ended = false; toast('Guardado'); } },
          [[5, '5 minutos'], [10, '10 minutos (recomendado)'], [15, '15 minutos'], [20, '20 minutos'], [0, 'Sin límite']].map(([m, t]) => h('option', { value: m, selected: S.sessionMin === m }, t)))),
        h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: S.tips, onchange: e => saveSettings({ tips: e.target.checked }) }), 'Mostrar consejos para el adulto'),
        h('p', { class: 'note' }, 'La OMS recomienda, para niños de 2 a 4 años, como máximo 1 hora diaria de pantalla sedentaria (menos es mejor). Consulte a su fonoaudióloga.')));

    const palabras = h('details', { class: 'panel' }, h('summary', {}, `🗣 Palabras, fotos y voces (${totalClips} grabaciones)`),
      h('p', { class: 'note' }, 'Toque «Editar» para grabar las voces y agregar fotos de la familia. «Foco» marca las palabras de esta semana: salen más seguido en los juegos.'),
      ...WORDS.map(w => h('div', { class: 'wrow' },
        h('span', {}, ...[]), h('div', { class: 'grow' }, h('strong', {}, labelOf(w, S)), ' ',
          h('span', { class: 'badge ' + (stats[w.id].fam ? 'ok' : '') }, stats[w.id].fam ? 'foto familiar' : (w.stock ? 'foto libre' : 'dibujo')), ' ',
          ...S.voices.map(v => h('span', { class: 'badge ' + (stats[w.id][v.id] ? 'ok' : 'no') }, v.name + (stats[w.id][v.id] ? ' ✔' : ' –')))),
        h('label', { class: 'row note' }, h('input', { type: 'checkbox', checked: S.focus.includes(w.id), onchange: async e => { const f = new Set(S.focus); e.target.checked ? f.add(w.id) : f.delete(w.id); await saveSettings({ focus: [...f] }); } }), 'Foco'),
        h('button', { class: 'btn small', onclick: () => editor(w.id, false, paint) }, 'Editar'))));

    const frases = h('details', { class: 'panel' }, h('summary', {}, '💬 Frases (también con su voz)'),
      ...PHRASES.map(p => h('div', { class: 'wrow' }, h('div', { class: 'grow' }, h('strong', {}, p.text)),
        h('button', { class: 'btn small', onclick: () => editor(p.id, true, paint) }, 'Editar'))));

    const pack = h('details', { class: 'panel' }, h('summary', {}, '📦 Respaldo y paquete familiar'),
      h('p', { class: 'note' }, 'El paquete es un archivo .zip con fotos, voces y registro. Sirve de respaldo y para pasarlo al teléfono de mamá o papá. Muévalo usted (USB, Bluetooth o Quick Share). La aplicación no lo sube a ningún servidor.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn alt', onclick: async () => { toast('Preparando…'); const b = await exportPack(); downloadBlob(b, 'paquete_familiar.zip'); } }, '⬇ Exportar paquete'),
        h('label', { class: 'btn' }, '⬆ Importar paquete', h('input', { type: 'file', accept: '.zip,application/zip', style: { display: 'none' }, onchange: async e => {
          const f = e.target.files[0]; if (!f) return; toast('Importando…');
          try { const r = await importPack(f); toast(`Listo: ${r.fotos} fotos, ${r.audios} audios${r.ajustes ? ', ajustes' : ''}${r.registros ? `, ${r.registros} registros` : ''}`); if (r.ignorados.length) console.warn('Ignorados', r.ignorados); paint(); }
          catch (err) { toast('No se pudo leer el archivo'); }
        } }))));

    const links = h('div', { class: 'row' },
      h('button', { class: 'btn ghost', onclick: () => go('guion') }, '📋 Lista para grabar'),
      h('button', { class: 'btn ghost', onclick: () => go('evidence') }, '🔬 Evidencia'),
      h('button', { class: 'btn ghost', onclick: () => go('credits') }, '© Créditos'));

    const inst = h('details', { class: 'panel' }, h('summary', {}, '📲 Instalar en este teléfono'),
      h('p', {}, 'En Chrome: menú ⋮ → «Instalar aplicación» (o «Agregar a la pantalla principal»). Después se abre desde su ícono y funciona sin internet.'),
      h('button', { class: 'btn alt small', onclick: async () => { toast((await askPersistent()) ? 'Almacenamiento protegido' : 'El navegador decidirá por sí mismo'); } }, 'Proteger datos guardados'));

    const danger = h('details', { class: 'panel' }, h('summary', {}, '⚠️ Borrar todo'),
      h('p', { class: 'note' }, 'Borra fotos, voces, registro y ajustes de ESTE dispositivo. Haga antes un paquete de respaldo.'),
      h('button', { class: 'btn warn', onclick: async () => { if (confirm('¿Borrar TODO en este dispositivo?') && confirm('Esto no se puede deshacer. ¿Seguro?')) { await wipeAll(); location.hash = '#/setup'; location.reload(); } } }, 'Borrar todo'));

    host.replaceChildren(perfil, ses, palabras, frases, pack, links, inst, danger,
      h('p', { class: 'note' }, DISCLAIMER));
  }
  await paint();
  return host;
};

/* Editor de palabra o frase (voces y fotos) */
async function editor(slug, isPhrase, done) {
  S = await getSettings();
  const w = WORD_BY_ID[slug]; const title = isPhrase ? PHRASES.find(p => p.id === slug).text : labelOf(w, S);
  const box = h('div', { class: 'box' }); const modal = h('div', { class: 'modal' }, box); document.body.append(modal);
  let rec = null, recVoice = null;
  async function paint() {
    const kids = [h('h2', { style: { margin: 0 } }, title)];
    if (!isPhrase) { const im = await imageFor(slug, 'first'); kids.push(h('img', { class: 'pv' + (im.emoji ? ' emoji' : ''), src: im.src, alt: '' })); }
    kids.push(h('h3', { style: { margin: '6px 0 0' } }, '🎙 Voces'));
    for (const v of S.voices) {
      const has = await hasClip(slug, v.id); const isRec = recVoice === v.id;
      kids.push(h('div', { class: 'row' }, h('strong', { style: { minWidth: '70px' } }, v.name),
        h('button', { class: 'btn small' + (isRec ? ' rec' : ''), onclick: async () => {
          try {
            if (!rec) { rec = await startRecording(); recVoice = v.id; paint(); }
            else if (isRec) { const b = await rec.stop(); rec = null; recVoice = null; await saveClip(slug, v.id, b, b.type); toast('Grabado ✔'); paint(); }
          } catch (e) { rec = null; recVoice = null; toast('No se pudo usar el micrófono. Revise el permiso.'); paint(); }
        } }, isRec ? '⏹ Detener' : (has ? '🔁 Regrabar' : '⏺ Grabar')),
        has ? h('button', { class: 'btn alt small', onclick: async () => { const keep = S.voiceMode; S.voiceMode = v.id; await say([slug]); S.voiceMode = keep; } }, '▶') : null,
        has ? h('button', { class: 'btn warn small', onclick: async () => { await deleteClip(slug, v.id); paint(); } }, '🗑') : null));
    }
    kids.push(h('p', { class: 'note' }, 'Hable cerca, en un lugar silencioso. Diga solo la palabra, con cariño y claridad.'));
    if (!isPhrase) {
      const n = (await blobKeys(`photo:${slug}:`)).length;
      kids.push(h('h3', { style: { margin: '6px 0 0' } }, `📷 Fotos de la familia (${n})`));
      kids.push(h('div', { class: 'row' },
        h('label', { class: 'btn alt small' }, '📷 Sacar foto', h('input', { type: 'file', accept: 'image/*', capture: 'environment', style: { display: 'none' }, onchange: async e => { for (const f of e.target.files) await addPhoto(slug, f); paint(); } })),
        h('label', { class: 'btn small' }, '🖼 Elegir de la galería', h('input', { type: 'file', accept: 'image/*', multiple: true, style: { display: 'none' }, onchange: async e => { for (const f of e.target.files) await addPhoto(slug, f); toast('Foto agregada'); paint(); } })),
        n ? h('button', { class: 'btn warn small', onclick: async () => { if (confirm('¿Quitar las fotos de esta palabra de la app? (No borra su galería)')) { await removePhotos(slug); paint(); } } }, '🗑 Quitar fotos') : null));
      kids.push(h('p', { class: 'note' }, 'La app guarda una copia reducida solo en este dispositivo. No toca ni borra las fotos de su galería.'));
    }
    kids.push(h('button', { class: 'btn ghost', onclick: () => { if (rec) rec.stop(); modal.remove(); done && done(); } }, 'Cerrar'));
    box.replaceChildren(...kids);
  }
  await paint();
}

/* Lista imprimible para grabar */
SCREENS.guion = async () => {
  const slugName = id => `${id}.papa.m4a / ${id}.mama.m4a`;
  return h('div', { class: 'list' },
    h('div', { class: 'panel' }, h('h2', {}, 'Cómo grabar'), h('ul', {}, ...[
      'Lugar silencioso, sin eco (un clóset con ropa funciona muy bien).',
      'Celular a unos 15 cm de la boca. Hable natural y con cariño, como le hablaría a ella.',
      'Diga solo la palabra (una vez, clara). Para las frases, con la entonación de siempre.',
      'Grábelas desde la app (Zona de adultos → Palabras → Editar), o grabe con otra app y entréguenos los audios con estos nombres.',
      'Nombres de archivo: palabra.papa.m4a y palabra.mama.m4a (todo en minúsculas, sin tildes).'].map(t => h('li', {}, t)))),
    h('div', { class: 'panel' }, h('h2', {}, `Palabras (${WORDS.length})`), h('table', {}, h('thead', {}, h('tr', {}, ['N°', 'Palabra', 'Archivo', 'Hecho'].map(t => h('th', {}, t)))),
      h('tbody', {}, WORDS.map((w, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, labelOf(w, S)), h('td', { class: 'note' }, slugName(w.id)), h('td', {}, '☐')))))),
    h('div', { class: 'panel' }, h('h2', {}, 'Frases'), h('table', {}, h('thead', {}, h('tr', {}, ['Frase', 'Archivo', 'Hecho'].map(t => h('th', {}, t)))),
      h('tbody', {}, PHRASES.map(p => h('tr', {}, h('td', {}, p.text), h('td', { class: 'note' }, slugName(p.id)), h('td', {}, '☐')))))),
    h('button', { class: 'btn noprint', onclick: () => window.print() }, '🖨 Imprimir'));
};

SCREENS.evidence = async () => h('div', { class: 'list' },
  h('div', { class: 'panel' }, h('p', {}, 'Cada función de la app sale de un principio con respaldo en la investigación. Se distinguen los estudios que muestran efecto de los que solo muestran asociación.')),
  h('div', { class: 'panel', style: { overflow: 'auto' } }, h('table', {}, h('thead', {}, h('tr', {}, ['Principio', 'En la app', 'Fuente', 'Límite'].map(t => h('th', {}, t)))),
    h('tbody', {}, EVIDENCE.map(r => h('tr', {}, r.map(c => h('td', {}, c))))))),
  h('div', { class: 'hint' }, DISCLAIMER));

SCREENS.credits = async () => {
  let credits = [];
  try { credits = await (await fetch('./credits.json')).json(); } catch (e) { /* sin red */ }
  return h('div', { class: 'list' },
    h('div', { class: 'panel' }, h('h2', {}, 'Fotos libres'), h('p', { class: 'note' }, 'Fotos de Wikimedia Commons, con licencias que permiten su uso (CC0, dominio público, CC BY, CC BY-SA). Se muestran autor y licencia de cada una.'),
      h('table', {}, h('thead', {}, h('tr', {}, ['Palabra', 'Archivo y autor', 'Licencia'].map(t => h('th', {}, t)))),
        h('tbody', {}, credits.map(c => h('tr', {}, h('td', {}, c.palabra), h('td', {}, h('a', { href: c.fuente, target: '_blank', rel: 'noopener' }, c.titulo), ' · ', c.autor), h('td', {}, c.licencia)))))),
    h('div', { class: 'panel' }, h('h2', {}, 'Dibujos'), h('p', { class: 'note' }, 'Dibujos (emojis) de Twemoji, © Twitter, Inc. y colaboradores, licencia CC BY 4.0 (https://github.com/jdecked/twemoji).')),
    h('div', { class: 'panel' }, h('h2', {}, 'Aviso'), h('p', { class: 'note' }, DISCLAIMER)));
};

/* Bienvenida */
SCREENS.setup = async () => {
  let child = S.childName, pet = S.petName;
  return h('div', { class: 'list' },
    h('div', { class: 'hello' }, '¡Bienvenidos! 👋'),
    h('div', { class: 'panel' }, h('p', {}, 'Esta aplicación es para jugar con su hija o hijo, ', h('strong', {}, 'siempre con un adulto al lado'), '. No tiene anuncios ni compras.'),
      h('p', {}, '🔒 Las fotos, las voces y el registro se guardan ', h('strong', {}, 'solo en este dispositivo'), '. No se suben a internet.'),
      h('label', { class: 'f' }, 'Nombre de la niña o niño', h('input', { class: 'in', placeholder: 'Nombre', oninput: e => { child = e.target.value; } })),
      h('label', { class: 'f' }, 'Nombre de la mascota (si tiene)', h('input', { class: 'in', placeholder: 'Nombre', oninput: e => { pet = e.target.value; } })),
      h('p', { class: 'note' }, DISCLAIMER),
      h('button', { class: 'btn', onclick: async () => { await saveSettings({ childName: child.trim(), petName: pet.trim(), setupDone: true }); S = await getSettings(); askPersistent(); go('home'); } }, 'Comenzar')),
    h('div', { class: 'panel' }, h('p', {}, '¿Ya tiene un paquete familiar de otro teléfono? Entre a Zona de adultos → Respaldo e impórtelo.'),
      h('label', { class: 'btn alt' }, '⬆ Importar paquete ahora', h('input', { type: 'file', accept: '.zip', style: { display: 'none' }, onchange: async e => {
        const f = e.target.files[0]; if (!f) return; toast('Importando…');
        try { const r = await importPack(f); S = await getSettings(); await saveSettings({ setupDone: true }); toast(`Listo: ${r.fotos} fotos, ${r.audios} audios`); go('home'); } catch (err) { toast('No se pudo leer el archivo'); }
      } }))));
};

(async () => { S = await getSettings(); render(); })();
