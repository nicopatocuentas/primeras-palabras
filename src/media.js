// Imágenes (foto de la familia > foto libre incluida > dibujo) y audio (voz grabada > voz del teléfono).
import { blobGet, blobPut, blobKeys, blobDel, getSettings } from './db.js';
import { WORD_BY_ID, PHRASES, labelOf, TEXT_CARD } from './words.js';

const urlCache = new Map();
function urlFor(key, b) {
  if (urlCache.has(key)) return urlCache.get(key);
  const u = URL.createObjectURL(b.blob);
  urlCache.set(key, u);
  return u;
}
export function forgetUrls(prefix) {
  for (const [k, u] of urlCache) if (k.startsWith(prefix)) { URL.revokeObjectURL(u); urlCache.delete(k); }
}

/* ---------- Fotos ---------- */
export async function familyPhotoKeys(id) { return blobKeys(`photo:${id}:`); }

export async function imageFor(id, pick = 'random') {
  const keys = await familyPhotoKeys(id);
  if (keys.length) {
    const key = pick === 'first' ? keys[0] : keys[Math.floor(Math.random() * keys.length)];
    const b = await blobGet(key);
    if (b) return { src: urlFor(key, b), family: true };
  }
  const w = WORD_BY_ID[id];
  if (w && w.stock) return { src: `./stock/${id}.jpg`, family: false };
  if (TEXT_CARD.has(id)) return { src: `./cards/${id}.svg`, family: false, textcard: true };
  return { src: `./emoji/${id}.svg`, family: false, emoji: true };
}

export async function hasFamilyPhoto(id) { return (await familyPhotoKeys(id)).length > 0; }

export async function addPhoto(id, file) {
  const blob = await shrinkImage(file, 1000);
  const keys = await familyPhotoKeys(id);
  let n = 0;
  while (keys.includes(`photo:${id}:${n}`)) n++;
  await blobPut(`photo:${id}:${n}`, { blob, type: 'image/jpeg', name: `${id}-${n}.jpg` });
  return n;
}
export async function removePhotos(id) {
  for (const k of await familyPhotoKeys(id)) await blobDel(k);
  forgetUrls(`photo:${id}:`);
}

export function shrinkImage(file, max) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? resolve(b) : reject(new Error('No se pudo leer la imagen')), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Imagen no válida')); };
    img.src = url;
  });
}

/* ---------- Audio ---------- */
export const clipKey = (slug, voice) => `audio:${slug}:${voice}`;
export async function hasClip(slug, voice) { return !!(await blobGet(clipKey(slug, voice))); }

export async function saveClip(slug, voice, blob, type, name = '') {
  await blobPut(clipKey(slug, voice), { blob, type: type || blob.type || 'audio/webm', name });
  forgetUrls(clipKey(slug, voice));
}
export async function deleteClip(slug, voice) { await blobDel(clipKey(slug, voice)); forgetUrls(clipKey(slug, voice)); }

let current = null;       // reproducción en curso
let token = 0;

export function stopAudio() {
  token++;
  if (current) { try { current.pause(); } catch (e) { /* nada */ } current = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function playBlobUrl(url, myToken) {
  return new Promise(resolve => {
    const a = new Audio(url);
    current = a;
    const done = () => resolve();
    a.onended = done; a.onerror = done;
    a.play().catch(done);
  }).then(() => { if (myToken !== token) throw new Error('cancelado'); });
}

function speakText(text, myToken) {
  return new Promise(resolve => {
    if (!('speechSynthesis' in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    const vs = speechSynthesis.getVoices();
    const v = vs.find(x => /es[-_]CL/i.test(x.lang)) || vs.find(x => /^es/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-CL';
    u.rate = 0.8; u.pitch = 1.1;
    u.onend = () => resolve(); u.onerror = () => resolve();
    speechSynthesis.speak(u);
  }).then(() => { if (myToken !== token) throw new Error('cancelado'); });
}

async function pickVoice(slug, settings) {
  const ids = settings.voices.map(v => v.id);
  const have = [];
  for (const id of ids) if (await hasClip(slug, id)) have.push(id);
  if (!have.length) return null;
  if (settings.voiceMode !== 'mix' && have.includes(settings.voiceMode)) return settings.voiceMode;
  return have[Math.floor(Math.random() * have.length)];
}

function textFor(slug, settings) {
  const w = WORD_BY_ID[slug];
  if (w) return labelOf(w, settings);
  const p = PHRASES.find(x => x.id === slug);
  return p ? p.text : slug;
}

// items: lista de ids de palabra/frase. Reproduce en orden. Devuelve cuando termina (o se cancela).
export async function say(items) {
  stopAudio();
  const my = token;
  const settings = await getSettings();
  try {
    for (const slug of items) {
      const voice = await pickVoice(slug, settings);
      if (voice) {
        const key = clipKey(slug, voice);
        const b = await blobGet(key);
        await playBlobUrl(urlFor(key, b), my);
      } else {
        await speakText(textFor(slug, settings), my);
      }
    }
  } catch (e) { /* cancelado */ }
}

/* ---------- Grabación ---------- */
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  const mime = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.start();
  return {
    stop: () => new Promise(resolve => {
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
      };
      rec.stop();
    })
  };
}

