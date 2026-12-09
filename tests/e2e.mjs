// Prueba de extremo a extremo con un Chrome simulando un teléfono Android.
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.APP_URL || 'http://localhost:4173/';
const OUT = path.resolve('tests/shots'); fs.mkdirSync(OUT, { recursive: true });
const results = []; let browser;
const ok = (name, cond, extra = '') => { results.push([cond ? 'OK ' : 'FALLA', name, extra]); console.log((cond ? 'OK   ' : 'FALLA'), name, extra); };

try {
  browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ ...devices['Pixel 7'], permissions: ['microphone'], acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());

  await page.goto(URL); await page.waitForTimeout(800);
  ok('redirige a bienvenida', page.url().includes('#/setup'), page.url());
  await page.screenshot({ path: `${OUT}/01_setup.png` });
  const ins = page.locator('input.in');
  await ins.nth(0).fill('Prueba'); await ins.nth(1).fill('Mascota');
  await page.getByRole('button', { name: 'Comenzar' }).click(); await page.waitForTimeout(500);
  ok('inicio con saludo', (await page.locator('.hello').innerText()).includes('Prueba'));
  await page.screenshot({ path: `${OUT}/02_home.png` });

  // Tarjetas
  await page.locator('.tile').nth(0).click(); await page.waitForTimeout(600);
  ok('tarjetas muestra imagen', await page.locator('.bigcard img').count() === 1);
  const w1 = await page.locator('.bigcard .word').innerText();
  await page.locator('.navbtn').nth(2).click(); await page.waitForTimeout(400);
  const w2 = await page.locator('.bigcard .word').innerText();
  ok('tarjetas avanza', w1 !== w2, `${w1} → ${w2}`);
  await page.locator('.chip', { hasText: 'Animales' }).click(); await page.waitForTimeout(400);
  ok('filtro por categoría', ['Perro', 'Gato', 'Vaca', 'Pollito', 'Pato', 'Pez'].includes(await page.locator('.bigcard .word').innerText()));
  await page.screenshot({ path: `${OUT}/03_cards.png` });

  // ¿Dónde está?
  await page.goto(URL + '#/where'); await page.waitForTimeout(900);
  const q = await page.locator('.prompt').innerText();
  const target = q.replace('¿Dónde está ', '').replace('?', '').trim().replace(/^(el|la) /, '');
  await page.screenshot({ path: `${OUT}/04_where.png` });
  await page.locator('.choice', { hasText: new RegExp('^\\s*' + target + '\\s*$', 'i') }).first().click(); await page.waitForTimeout(500);
  ok('¿Dónde está? acierto marca verde', await page.locator('.choice.good').count() === 1, target);
  await page.waitForTimeout(2200);
  ok('¿Dónde está? pasa a la siguiente ronda', await page.locator('.prompt').count() === 1);

  // Puertas
  await page.goto(URL + '#/doors'); await page.waitForTimeout(800);
  await page.locator('.door').first().click(); await page.waitForTimeout(500);
  ok('puerta se abre', await page.locator('.door.open').count() === 1);
  await page.screenshot({ path: `${OUT}/05_doors.png` });

  // Elegir
  await page.goto(URL + '#/choose'); await page.waitForTimeout(900);
  await page.getByRole('button', { name: /Preguntar/ }).click(); await page.waitForTimeout(500);
  await page.locator('.choice').first().click(); await page.waitForTimeout(500);
  ok('elegir entre dos responde', await page.locator('.choice.good').count() === 1);
  await page.screenshot({ path: `${OUT}/06_choose.png` });

  // Canciones
  await page.goto(URL + '#/songs'); await page.waitForTimeout(500);
  await page.locator('.tile').first().click(); await page.waitForTimeout(500);
  await page.locator('.gap').first().click();
  ok('canción: espacio se revela', await page.locator('.gap.on').count() === 1);
  await page.screenshot({ path: `${OUT}/07_song.png` });

  // Registro
  await page.goto(URL + '#/log'); await page.waitForTimeout(600);
  await page.locator('input[list="dl"]').fill('aua');
  await page.getByRole('button', { name: /Agregar/ }).click(); await page.waitForTimeout(600);
  ok('registro agrega fila', await page.locator('tbody tr').count() === 1);
  await page.screenshot({ path: `${OUT}/08_log.png` });

  // Zona de adultos (mantener presionado)
  await page.goto(URL + '#/home'); await page.waitForTimeout(600);
  const gear = page.locator('button.hold').first();
  const bb = await gear.boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up();
  ok('toque corto NO abre zona de adultos', !page.url().includes('#/adult'));
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down(); await page.waitForTimeout(2600); await page.mouse.up(); await page.waitForTimeout(800);
  ok('mantener presionado abre zona de adultos', page.url().includes('#/adult'));
  await page.screenshot({ path: `${OUT}/09_adult.png`, fullPage: true });

  // Editor: grabar voz + foto
  await page.locator('summary', { hasText: 'Palabras, fotos y voces' }).click();
  await page.locator('.wrow:has(strong:text-is("Agua"))').getByRole('button', { name: 'Editar' }).click(); await page.waitForTimeout(400);
  await page.locator('.modal .row', { hasText: 'Papá' }).getByRole('button', { name: /Grabar/ }).click(); await page.waitForTimeout(1500);
  await page.locator('.modal .row', { hasText: 'Papá' }).getByRole('button', { name: /Detener/ }).click(); await page.waitForTimeout(800);
  ok('grabación de voz guardada', await page.locator('.modal .row', { hasText: 'Papá' }).getByRole('button', { name: /Regrabar/ }).count() === 1);
  const photo = path.resolve('public/stock/gato.jpg');
  await page.locator('.modal input[type=file][multiple]').setInputFiles(photo);
  let fotoOk = true; try { await page.locator('.modal h3', { hasText: 'Fotos de la familia (1)' }).waitFor({ timeout: 6000 }); } catch (e) { fotoOk = false; }
  ok('foto de familia guardada', fotoOk);
  await page.screenshot({ path: `${OUT}/10_editor.png` });
  await page.getByRole('button', { name: 'Cerrar' }).click(); await page.waitForTimeout(400);

  // Exportar → borrar → importar
  await page.locator('summary', { hasText: 'Respaldo y paquete' }).click();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Exportar paquete/ }).click()]);
  const zipPath = path.resolve('tests/paquete_test.zip'); await dl.saveAs(zipPath);
  ok('paquete exportado', fs.statSync(zipPath).size > 1000, fs.statSync(zipPath).size + ' bytes');
  await page.locator('summary', { hasText: 'Borrar todo' }).click();
  await page.getByRole('button', { name: 'Borrar todo' }).click(); await page.waitForTimeout(1500);
  ok('borrado total vuelve a bienvenida', page.url().includes('#/setup'));
  await page.locator('label', { hasText: 'Importar paquete ahora' }).locator('input').setInputFiles(zipPath); await page.waitForTimeout(1500);
  ok('importación vuelve al inicio', page.url().endsWith('#/home') || page.url().endsWith('#/'));
  await page.goto(URL + '#/log'); await page.waitForTimeout(500);
  ok('registro restaurado', await page.locator('tbody tr').count() === 1);
  await page.goto(URL + '#/cards'); await page.waitForTimeout(300);
  await page.locator('.chip', { hasText: 'Comida' }).click(); await page.waitForTimeout(500);
  const wlist = []; for (let i = 0; i < 8; i++) { wlist.push(await page.locator('.bigcard .word').innerText()); if ((await page.locator('.famtag').count()) > 0) break; await page.locator('.navbtn').nth(2).click(); await page.waitForTimeout(300); }
  ok('foto familiar restaurada aparece en tarjeta', await page.locator('.famtag').count() === 1, wlist.join(','));

  // PWA: manifest, service worker, offline
  const man = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
  ok('manifest con íconos', man.icons.length >= 3 && man.display === 'standalone', man.name);
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; });
  ok('service worker activo', sw);
  await page.goto(URL + '#/home'); await page.waitForTimeout(2500);
  await ctx.setOffline(true);
  await page.reload(); await page.waitForTimeout(1200);
  ok('funciona sin internet', await page.locator('.home').count() === 1);
  await page.screenshot({ path: `${OUT}/11_offline_home.png` });
  await ctx.setOffline(false);

  ok('sin "null" en pantalla', !(await page.locator('body').innerText()).includes('null'));
  ok('sin errores de consola', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) {
  console.log('EXCEPCIÓN', e.message); results.push(['FALLA', 'excepción', e.message]);
} finally { if (browser) await browser.close(); }
const bad = results.filter(r => r[0] !== 'OK ').length;
console.log(`\nResumen: ${results.length - bad}/${results.length} pruebas correctas`);
process.exit(bad ? 1 : 0);
