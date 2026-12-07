/**
 * Shared copy for the editorial block on the home page and the FAQPage
 * structured data, so visible text and JSON-LD cannot drift apart.
 */

export const siteFaq = {
  en: [
    {
      q: 'What is PulseRoots?',
      a: 'PulseRoots is a free, interactive map of electronic music. It organises more than 300 styles into families, showing how each genre descends from another, with a short description, key artists and an example track for every entry.',
    },
    {
      q: 'How many electronic music genres are there?',
      a: 'There is no official number, because genres overlap and new scenes appear every year. PulseRoots documents more than 300 styles and substyles, from early experimental and tape music to contemporary hyperpop, phonk and amapiano.',
    },
    {
      q: 'How is the PulseRoots genre tree organised?',
      a: 'Each genre sits inside a family and under a parent style. For example, Detroit Techno is inside Techno, and Ghettotech is inside Detroit Techno. Every page links up to its parent and down to its subgenres, so you can move between broad families and micro-genres in both directions.',
    },
    {
      q: 'Can I listen to an example of each genre?',
      a: 'Yes. Every genre page includes an example track linked to Spotify, so you can hear the sound being described. A Spotify account may be required for full playback; previews are available to everyone.',
    },
    {
      q: 'Is PulseRoots free?',
      a: 'Yes. The tree, the timeline and every genre page are free to browse. There are no accounts, paywalls or ads; the project is supported by voluntary donations.',
    },
    {
      q: 'Can I use PulseRoots for a class or an article?',
      a: 'Yes. The tree works as a reference for lessons, playlists, articles and radio shows. Link to the genre pages you use, and credit PulseRoots plus the sources listed on each page.',
    },
  ],
  es: [
    {
      q: '¿Qué es PulseRoots?',
      a: 'PulseRoots es un mapa interactivo y gratuito de la música electrónica. Organiza más de 300 estilos en familias y muestra de qué género desciende cada uno, con una descripción breve, artistas clave y una pista de ejemplo en cada ficha.',
    },
    {
      q: '¿Cuántos géneros de música electrónica existen?',
      a: 'No hay una cifra oficial, porque los géneros se solapan y cada año aparecen escenas nuevas. PulseRoots documenta más de 300 estilos y subestilos, desde la música experimental y de cinta hasta el hyperpop, el phonk o el amapiano contemporáneos.',
    },
    {
      q: '¿Cómo se organiza el árbol de géneros de PulseRoots?',
      a: 'Cada género pertenece a una familia y cuelga de un estilo padre. Por ejemplo, el Detroit Techno está dentro del Techno, y el Ghettotech dentro del Detroit Techno. Cada página enlaza hacia arriba con su estilo padre y hacia abajo con sus subestilos, así que puedes moverte entre familias amplias y microgéneros en ambos sentidos.',
    },
    {
      q: '¿Puedo escuchar un ejemplo de cada género?',
      a: 'Sí. Cada página de género incluye una pista de ejemplo enlazada a Spotify para que escuches el sonido descrito. Puede que necesites una cuenta de Spotify para la reproducción completa; las vistas previas están disponibles para todo el mundo.',
    },
    {
      q: '¿PulseRoots es gratis?',
      a: 'Sí. El árbol, la línea de tiempo y todas las páginas de género son gratuitos. No hay cuentas, muros de pago ni anuncios; el proyecto se sostiene con donaciones voluntarias.',
    },
    {
      q: '¿Puedo usar PulseRoots en clase o en un artículo?',
      a: 'Sí. El árbol sirve como referencia para clases, listas de reproducción, artículos y programas de radio. Enlaza las páginas que uses y cita a PulseRoots junto con las fuentes de cada página.',
    },
  ],
};

export const siteExplainer = {
  en: {
    heading: 'What this electronic music map shows',
    paragraphs: [
      'PulseRoots is a genre tree, not an alphabetical list. Every style is placed where it came from: Detroit Techno under Techno, Acid House under Chicago House, Dungeon Synth under Dark Ambient. Following a branch shows how a sound travelled from one scene to another and which styles share the same roots.',
      'Each genre page adds context to the tree: a description of the sound and its history, the key artists who shaped it, an example track you can play, its parent style, its substyles and the styles that share artists with it. Pages are linked in both directions, so you can move from a broad family down to a micro-genre and back.',
      'The site is curated by hand and reviewed periodically. Descriptions use encyclopaedic sources as a starting point, while artist lists and tracks are chosen to represent the style rather than to rank popularity.',
    ],
    faqHeading: 'Frequently asked questions',
  },
  es: {
    heading: 'Qué muestra este mapa de música electrónica',
    paragraphs: [
      'PulseRoots es un árbol de géneros, no una lista alfabética. Cada estilo se coloca donde nació: el Detroit Techno dentro del Techno, el Acid House dentro del Chicago House o el Dungeon Synth dentro del Dark Ambient. Seguir una rama muestra cómo un sonido viajó de una escena a otra y qué estilos comparten raíces.',
      'Cada página de género añade contexto al árbol: una descripción del sonido y su historia, los artistas clave que lo definieron, una pista de ejemplo para escucharlo, su estilo padre, sus subestilos y los estilos que comparten artistas. Las páginas se enlazan en ambos sentidos, así que puedes bajar de una familia amplia a un microgénero y volver.',
      'El sitio se cura a mano y se revisa periódicamente. Las descripciones parten de fuentes enciclopédicas, mientras que los artistas y las pistas se eligen para representar el estilo, no para ordenar popularidad.',
    ],
    faqHeading: 'Preguntas frecuentes',
  },
};
