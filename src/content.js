// Canciones tradicionales, consejos para el adulto y evidencia. Los consejos salen de fuentes revisadas (ver EVIDENCE).

// En las letras, lo que va entre [[ ]] es donde el adulto hace una PAUSA para que la niña complete o haga el gesto.
export const SONGS = [
  { id: 'pollitos', title: 'Los pollitos dicen', gesture: '🐥',
    lines: ['Los pollitos dicen', '«pío, pío, [[pío]]»', 'cuando tienen hambre,', 'cuando tienen [[frío]].'],
    gestures: 'Haga el pico con los dedos al decir «pío». Abrácese para el frío.' },
  { id: 'manita', title: 'Saco una manita', gesture: '✋',
    lines: ['Saco una manita,', 'la hago [[bailar]],', 'la cierro, la abro', 'y la vuelvo a [[guardar]].'],
    gestures: 'Muestre la mano, muévala, ciérrela, ábrala y escóndala a la espalda.' },
  { id: 'arana', title: 'La araña pequeñita', gesture: '🕷️',
    lines: ['La araña pequeñita', 'subió, subió, [[subió]].', 'Vino la lluvia', 'y se la [[llevó]].'],
    gestures: 'Suba los dedos como una araña. Baje las manos moviendo los dedos como lluvia.' },
  { id: 'cabeza', title: 'Cabeza, hombros, rodillas y pies', gesture: '🧍',
    lines: ['Cabeza, hombros,', 'rodillas y [[pies]],', 'rodillas y [[pies]].', 'Ojos, orejas, boca y [[nariz]].'],
    gestures: 'Toque cada parte del cuerpo al nombrarla; deje que ella toque la última.' }
];

// Consejos breves (adultos). Cada uno cita su fuente.
// Animales de granja: id de la palabra, sonido que hace (lo que dice el adulto) y archivo de audio real en /farm.
export const FARM = [
  { id: 'vaca', say: '¡Muuu!' }, { id: 'oveja', say: '¡Beee!' }, { id: 'cerdo', say: '¡Oinc, oinc!' }, { id: 'gallina', say: '¡Coc, coc, coc!' },
  { id: 'pato', say: '¡Cuac, cuac!' }, { id: 'caballo', say: '¡Iiiijiii!' }, { id: 'gato', say: '¡Miau!' }, { id: 'perro', say: '¡Guau, guau!' },
  { id: 'pollito', say: '¡Pío, pío!' }, { id: 'gallo', say: '¡Quiquiriquí!' }
];

export const TIPS = {
  granja: [
    'Haga usted el sonido primero («¡muuu!») y espere unos segundos antes de tocar al animal: ella puede imitarlo o mirarlo. (Pausa expectante, Hanen)',
    'Los sonidos de animales son fáciles de imitar. Acepte «uuu», «mmm» o un gesto como respuesta y expándalo: «¡Sí, la vaca! Muuu, la vaca grande». (ASHA; Suttora y cols., 2021)'
  ],
  sonido: [
    'Antes de dar la respuesta, espere 5 a 10 segundos. Si mira, apunta o imita el sonido, ¡cuenta! Usted nombra al animal. (Hanen)',
    'Si se equivoca, no corrija: repita el sonido y muestre al animal con entusiasmo.'
  ],
  tarjetas: [
    'Muestre la tarjeta, diga la palabra con ganas y espere. No le pida que la repita. (Hanen, «Observar, esperar y escuchar»)',
    'Si ella dice algo parecido, repita bien dicho y agregue una palabra: «aua» → «¡agua! agua fría». (ASHA; Suttora y cols., 2021)',
    'Acepte sonidos, gestos y apuntar como respuesta. Hablar incluye todo eso. (ASHA: comunicación con voz y gestos)'
  ],
  donde: [
    'Pregunte y espere 5 a 10 segundos. Si apunta o mira, ¡cuenta como respuesta! Usted agrega la palabra. (Chile Crece Contigo; Hanen)',
    'No corrija si se equivoca: muéstrele la respuesta y diga el nombre con entusiasmo.'
  ],
  puertas: [
    'Antes de abrir cada puerta, haga una pausa y espere que ella lo pida («abre», «más» o un gesto). (Pausa expectante, Hanen)',
    'Cuando aparezca la imagen, nombre y amplíe: «¡Perro! El perro grande». (ASHA; Suttora y cols., 2021)'
  ],
  elegir: [
    'Mostrar dos cosas y esperar es una técnica de Chile Crece Contigo y Hanen. Si no dice la palabra, puede apuntar o tomarla: ya se comunicó.',
    'Diga usted el nombre de lo que eligió y vuelva a ofrecerlo: «¡Pan! ¿Quieres más pan?».'
  ],
  canciones: [
    'Haga una pausa antes de la última palabra de la línea: ella puede completarla con voz o con gesto. (Chile Crece Contigo)',
    'La música es para disfrutar y conversar en familia. La evidencia sobre su efecto directo en el lenguaje es mixta.'
  ]
};

export const EVIDENCE = [
  ['Que los padres usen estrategias de conversación en la rutina mejora el lenguaje', 'Pausas, elegir entre dos, expandir lo que ella dice, jugar a lo que ella elige', 'Roberts y Kaiser (2011), metaanálisis; Suttora y cols. (2021), ensayo con grupo control', 'Respaldo más sólido. Los efectos varían y los participantes fueron familias que aceptaron entrar a estudios.'],
  ['Leer o mirar imágenes conversando (lectura dialógica) aumenta el vocabulario', '«¿Dónde está?», nombrar y apuntar con la foto', 'Mol y cols. (2008), metaanálisis de 16 estudios: d = 0,59 en vocabulario expresivo', 'El efecto fue menor en niños con riesgo de problemas del lenguaje.'],
  ['Las conversaciones de ida y vuelta se asocian con mejor lenguaje; la tele sola no ayuda', 'Pantalla solo con un adulto que conversa; sesiones cortas; sin juegos sin adulto', 'Zimmerman y cols. (2009, Pediatrics); Romeo y cols. (2018)', 'Estudios observacionales: asociación, no prueba de causa.'],
  ['Responder a lo que el niño hace y copiarlo se asocia con alcanzar antes los hitos del lenguaje', 'Imitar, seguir su guía, aceptar cualquier respuesta', 'Tamis-LeMonda y cols. (2001); Hanen', 'Estudio longitudinal pequeño (40 niños).'],
  ['Los gestos tempranos se asocian con más vocabulario después', 'Gestos en canciones y en las tarjetas; apuntar vale', 'Rowe y Goldin-Meadow (2009)', 'Observacional (50 niños).'],
  ['El juego simbólico se asocia con el lenguaje', 'Puertas, esconder y descubrir; juegos de la guía impresa', 'Quinn y cols. (2018), metaanálisis de estudios correlacionales', 'Correlación: no está probado que cause el avance.'],
  ['Música y lenguaje: evidencia mixta', 'Canciones solo como juego y vínculo, sin promesa de efecto', 'Ensayo LongSTEP (prematuros) y estudio con Music Together', 'No confirmaron mejora directa del lenguaje.'],
  ['Límite de pantalla en niños pequeños', 'Temporizador de sesión y mensaje «siempre con un adulto»', 'OMS (2019): de 2 a 4 años, como máximo 1 hora al día de pantalla sedentaria, y menos es mejor', 'Recomendación general; su fonoaudióloga puede ajustarla.']
];

export const DISCLAIMER = 'Esta aplicación no reemplaza la evaluación ni la terapia de fonoaudiología. Ningún juego de esta app ha sido probado por separado en niños como la suya: aplican principios con respaldo en investigación (ver «Evidencia»). Siga siempre las indicaciones de su fonoaudióloga.';
