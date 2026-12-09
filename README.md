# Primeras palabras

Aplicación web instalable (PWA) para estimular el lenguaje de niños pequeños, **siempre con un adulto al lado**.

- Sin anuncios, sin cuentas, sin compras.
- Las fotos de la familia, las voces grabadas y el registro de palabras **se guardan solo en el dispositivo** (IndexedDB). Este repositorio no contiene datos personales.
- Funciona sin internet una vez instalada.

## Qué incluye
Tarjetas con voz, «¿Dónde está?», «Toca y descubre», «¿Cuál quieres?» (elegir entre dos), canciones con gestos, registro de palabras, temporizador de sesión, zona de adultos (voces, fotos, respaldo) y una pantalla con la evidencia que respalda cada función.

## Desarrollo
```bash
npm install
npm run dev        # servidor de desarrollo
npm run build      # genera dist/
npm run preview    # sirve dist/ en http://localhost:4173
node tests/e2e.mjs # prueba de extremo a extremo (Playwright, simula un Pixel 7)
```

## Paquete familiar
Un `.zip` con `manifest.json`, `photos/<palabra>-<n>.jpg` y `audio/<palabra>.<voz>.m4a` (voz = `papa` o `mama`). Se importa desde la zona de adultos.

## Licencias
- Código: MIT.
- Fotos libres: Wikimedia Commons, con autor y licencia en `public/credits.json` (pantalla «Créditos»).
- Dibujos: Twemoji (CC BY 4.0).

> Esta aplicación no reemplaza la evaluación ni la terapia de fonoaudiología.
