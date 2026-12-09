// Lista de 55 palabras. "stock" = hay foto libre incluida en la app; si no, se usa un dibujo (emoji).
// Las fotos de la familia y las voces se agregan en el dispositivo (zona adultos).
const STOCK = new Set(['agua','platano','manzana','zapato','pelota','peluche','biberon','cama','auto','telefono','luz','perro','gato','vaca','pollito','pato','pez','sol','luna','flor','pie','ojo','leche','galleta','mano','helado','mama','papa','abuelo','abuela','nina','mascota','boca','pan','taza','cuchara','globo','hola','nana','nam','ay','gracias','libro','nariz','guagua','oveja','cerdo','gallina','caballo','gallo']);
// Palabras abstractas sin foto libre adecuada: tarjeta con la palabra escrita (sin dibujos).
export const TEXT_CARD = new Set(['mas','ya','chao','upa','pum']);

export const CATS = [
  { id: 'familia', name: 'Familia', icon: '👪' },
  { id: 'cuerpo', name: 'Cuerpo', icon: '🖐️' },
  { id: 'comida', name: 'Comida', icon: '🍎' },
  { id: 'casa', name: 'Casa y juguetes', icon: '🧸' },
  { id: 'animales', name: 'Animales', icon: '🐶' },
  { id: 'granja', name: 'Granja', icon: '🐮' },
  { id: 'naturaleza', name: 'Naturaleza', icon: '🌞' },
  { id: 'palabras', name: 'Palabritas', icon: '💬' }
];

// [id, etiqueta, categoría]
const RAW = [
  ['mama', 'Mamá', 'familia'], ['papa', 'Papá', 'familia'], ['abuelo', 'Abuelo', 'familia'], ['abuela', 'Abuela', 'familia'],
  ['guagua', 'Guagua', 'familia'], ['nina', '@nina', 'familia'], ['mascota', '@mascota', 'familia'],
  ['mano', 'Mano', 'cuerpo'], ['pie', 'Pie', 'cuerpo'], ['ojo', 'Ojo', 'cuerpo'], ['nariz', 'Nariz', 'cuerpo'], ['boca', 'Boca', 'cuerpo'],
  ['agua', 'Agua', 'comida'], ['leche', 'Leche', 'comida'], ['pan', 'Pan', 'comida'], ['platano', 'Plátano', 'comida'],
  ['manzana', 'Manzana', 'comida'], ['galleta', 'Galleta', 'comida'], ['helado', 'Helado', 'comida'],
  ['zapato', 'Zapato', 'casa'], ['pelota', 'Pelota', 'casa'], ['libro', 'Libro', 'casa'], ['peluche', 'Peluche', 'casa'],
  ['biberon', 'Mamadera', 'casa'], ['taza', 'Taza', 'casa'], ['cuchara', 'Cuchara', 'casa'], ['cama', 'Cama', 'casa'],
  ['auto', 'Auto', 'casa'], ['telefono', 'Teléfono', 'casa'], ['globo', 'Globo', 'casa'], ['luz', 'Luz', 'casa'],
  ['perro', 'Perro', 'animales'], ['gato', 'Gato', 'animales'], ['vaca', 'Vaca', 'animales'], ['pollito', 'Pollito', 'animales'],
  ['pato', 'Pato', 'animales'], ['pez', 'Pez', 'animales'],
  ['oveja', 'Oveja', 'granja'], ['cerdo', 'Cerdo', 'granja'], ['gallina', 'Gallina', 'granja'], ['caballo', 'Caballo', 'granja'], ['gallo', 'Gallo', 'granja'],
  ['sol', 'Sol', 'naturaleza'], ['luna', 'Luna', 'naturaleza'], ['flor', 'Flor', 'naturaleza'],
  ['mas', 'Más', 'palabras'], ['ya', 'Ya', 'palabras'], ['chao', 'Chao', 'palabras'], ['hola', 'Hola', 'palabras'],
  ['upa', 'Upa', 'palabras'], ['nana', 'Nana', 'palabras'], ['nam', 'Ñam', 'palabras'], ['pum', 'Pum', 'palabras'],
  ['ay', 'Ay', 'palabras'], ['gracias', 'Gracias', 'palabras']
];

export const WORDS = RAW.map(([id, label, cat]) => ({ id, label, cat, stock: STOCK.has(id) }));
export const WORD_BY_ID = Object.fromEntries(WORDS.map(w => [w.id, w]));

// Frases que también se pueden grabar con la voz de la familia.
export const PHRASES = [
  { id: 'donde', text: '¿Dónde está?' },
  { id: 'cucu', text: '¡Cu-cú!' },
  { id: 'bien', text: '¡Muy bien!' },
  { id: 'otra', text: 'Mmm… ¡probemos otra vez!' },
  { id: 'o', text: '¿O?' },
  { id: 'mira', text: '¡Mira!' },
  { id: 'fin', text: '¡Chao, chao! Terminamos por hoy' }
];

// Artículo para las preguntas («¿Dónde está la flor?»). Los nombres propios y mamá/papá van sin artículo.
const FEM = new Set(['oveja','gallina','abuela','guagua','mano','nariz','boca','leche','manzana','galleta','mamadera','biberon','taza','cuchara','cama','luz','vaca','luna','flor','pelota']);
const NOART = new Set(['mama', 'papa', 'nina', 'mascota']);
export function withArticle(w, settings) {
  const l = labelOf(w, settings);
  if (NOART.has(w.id)) return l;
  const fem = FEM.has(w.id);
  const low = l.charAt(0).toLowerCase() + l.slice(1);
  return (fem ? 'la ' : 'el ') + low;
}

export function labelOf(w, settings) {
  if (w.label === '@nina') return settings.childName || 'La niña';
  if (w.label === '@mascota') return settings.petName || 'Mascota';
  return w.label;
}
