// Paquete familiar (.zip): sirve de respaldo y para pasar fotos y voces de un teléfono a otro.
// Se mueve a mano (USB, Bluetooth, Quick Share). La app nunca lo sube a ningún servidor.
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { blobKeys, blobGet, blobPut, getSettings, saveSettings, logAll, logAdd } from './db.js';
import { forgetUrls } from './media.js';

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  webm: 'audio/webm', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', ogg: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav' };
const extOf = n => (n.split('.').pop() || '').toLowerCase();
const extFromType = t => (t.includes('webm') ? 'webm' : t.includes('mp4') ? 'm4a' : t.includes('mpeg') ? 'mp3' : t.includes('ogg') ? 'ogg' : t.includes('wav') ? 'wav' : t.includes('png') ? 'png' : 'jpg');

export async function exportPack() {
  const files = {};
  const settings = await getSettings();
  const log = await logAll();
  files['manifest.json'] = strToU8(JSON.stringify({ version: 1, creado: new Date().toISOString(), settings, log }, null, 1));
  for (const key of await blobKeys('')) {
    const b = await blobGet(key);
    if (!b) continue;
    const buf = new Uint8Array(await b.blob.arrayBuffer());
    const parts = key.split(':');
    if (parts[0] === 'photo') files[`photos/${parts[1]}-${parts[2]}.${extFromType(b.type)}`] = [buf, { level: 0 }];
    else if (parts[0] === 'audio') files[`audio/${parts[1]}.${parts[2]}.${extFromType(b.type)}`] = [buf, { level: 0 }];
  }
  const zipped = zipSync(files);
  return new Blob([zipped], { type: 'application/zip' });
}

// Acepta el paquete exportado por la app o un .zip armado a mano:
//   photos/<palabra>-<n>.jpg      (o <palabra>.jpg)
//   audio/<palabra>.<voz>.m4a     (voz = papa o mama; también sirve en la raíz)
export async function importPack(file, { mergeLog = true } = {}) {
  const data = unzipSync(new Uint8Array(await file.arrayBuffer()));
  const report = { fotos: 0, audios: 0, ignorados: [], ajustes: false, registros: 0 };
  const settings = await getSettings();
  const voiceIds = new Set(settings.voices.map(v => v.id));

  for (const [path, bytes] of Object.entries(data)) {
    const base = path.split('/').pop();
    if (!base || path.endsWith('/')) continue;
    if (base === 'manifest.json') {
      try {
        const m = JSON.parse(strFromU8(bytes));
        if (m.settings) {
          const s = m.settings;
          await saveSettings({ childName: s.childName || '', petName: s.petName || '', voices: s.voices || settings.voices,
            voiceMode: s.voiceMode || 'mix', sessionMin: s.sessionMin ?? 10, focus: s.focus || [], setupDone: true });
          report.ajustes = true;
          (s.voices || []).forEach(v => voiceIds.add(v.id));
        }
        if (mergeLog && Array.isArray(m.log)) {
          const have = new Set((await logAll()).map(e => `${e.fecha}|${e.palabra}|${e.modo}|${e.nota}`));
          for (const e of m.log) {
            const sig = `${e.fecha}|${e.palabra}|${e.modo}|${e.nota}`;
            if (!have.has(sig)) { const { id, ...rest } = e; await logAdd(rest); report.registros++; }
          }
        }
      } catch (e) { report.ignorados.push(path); }
      continue;
    }
    const ext = extOf(base);
    const stem = base.slice(0, base.length - ext.length - 1);
    const type = MIME[ext];
    if (!type) { report.ignorados.push(path); continue; }
    const blob = new Blob([bytes], { type });
    if (type.startsWith('image/')) {
      const m = stem.match(/^([a-z]+)(?:-(\d+))?$/);
      if (!m) { report.ignorados.push(path); continue; }
      const n = m[2] ? +m[2] : 0;
      await blobPut(`photo:${m[1]}:${n}`, { blob, type, name: base });
      forgetUrls(`photo:${m[1]}:`);
      report.fotos++;
    } else {
      const m = stem.match(/^([a-z]+)\.([a-z0-9]+)$/);
      if (!m) { report.ignorados.push(path); continue; }
      await blobPut(`audio:${m[1]}:${m[2]}`, { blob, type, name: base });
      forgetUrls(`audio:${m[1]}:`);
      report.audios++;
    }
  }
  return report;
}

export function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
