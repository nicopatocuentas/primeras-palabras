// Importa el paquete familiar real y toma capturas (solo para revisión local).
import { chromium, devices } from 'playwright';
import path from 'node:path';
const PKG = process.argv[2];
const OUT = path.resolve('tests/shots_family');
import fs from 'node:fs'; fs.mkdirSync(OUT, { recursive: true });
const URL = 'http://localhost:4173/';
const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['Pixel 7'] }); const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(URL); await p.waitForTimeout(800);
await p.locator('label', { hasText: 'Importar paquete ahora' }).locator('input').setInputFiles(PKG); await p.waitForTimeout(2500);
console.log('url', p.url(), 'saludo', await p.locator('.hello').innerText());
await p.screenshot({ path: `${OUT}/home.png` });
await p.goto(URL + '#/cards'); await p.waitForTimeout(700);
await p.screenshot({ path: `${OUT}/cards_mama.png` });
await p.locator('.chip', { hasText: 'Familia' }).click(); await p.waitForTimeout(500);
for (let i = 0; i < 3; i++) { await p.locator('.navbtn').nth(2).click(); await p.waitForTimeout(500); }
await p.screenshot({ path: `${OUT}/cards_familia.png` });
await p.goto(URL + '#/where'); await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/where.png` });
await p.goto(URL + '#/doors'); await p.waitForTimeout(700);
for (const d of await p.locator('.door').all()) { await d.click(); await p.waitForTimeout(250); }
await p.screenshot({ path: `${OUT}/doors.png` });
await p.goto(URL + '#/adult'); await p.waitForTimeout(500);
console.log('errores:', errs.length, errs.slice(0, 3));
await b.close();
