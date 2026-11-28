import type {
  EscenarioLaberinto,
  EspacioLaberinto,
  IdEscenarioLaberinto,
  Laberinto,
  PasilloDirigido,
} from '../dominio/tipos';

function crearEspaciosLaberintoPrincipal(): readonly EspacioLaberinto[] {
  return [
    {
      id: 's',
      etiqueta: 'Entrada s',
      descripcion: 'Acceso principal',
      x: 75,
      y: 230,
    },
    {
      id: 'P1',
      etiqueta: 'Posición P1',
      descripcion: 'Intersección norte 1',
      x: 225,
      y: 95,
    },
    {
      id: 'P2',
      etiqueta: 'Posición P2',
      descripcion: 'Intersección central 1',
      x: 225,
      y: 230,
    },
    {
      id: 'P3',
      etiqueta: 'Posición P3',
      descripcion: 'Intersección sur 1',
      x: 225,
      y: 365,
    },
    {
      id: 'P4',
      etiqueta: 'Posición P4',
      descripcion: 'Intersección norte 2',
      x: 405,
      y: 95,
    },
    {
      id: 'P5',
      etiqueta: 'Posición P5',
      descripcion: 'Intersección central 2',
      x: 405,
      y: 230,
    },
    {
      id: 'P8',
      etiqueta: 'Posición P8',
      descripcion: 'Intersección sur 2',
      x: 405,
      y: 365,
    },
    {
      id: 'P7',
      etiqueta: 'Posición P7',
      descripcion: 'Salida corredor norte',
      x: 590,
      y: 120,
    },
    {
      id: 'P6',
      etiqueta: 'Posición P6',
      descripcion: 'Nodo colector sur',
      x: 590,
      y: 310,
    },
    {
      id: 't',
      etiqueta: 'Salida t',
      descripcion: 'Punto de salida',
      x: 745,
      y: 230,
    },
  ];
}

function crearPasillosBaseLaberintoPrincipal(): readonly PasilloDirigido[] {
  return [
    { id: 'a1', origen: 's', destino: 'P1', activo: true },
    { id: 'a2', origen: 's', destino: 'P2', activo: true },
    { id: 'a3', origen: 's', destino: 'P3', activo: true },
    { id: 'a4', origen: 'P1', destino: 'P4', activo: true },
    { id: 'a5', origen: 'P4', destino: 'P7', activo: true },
    { id: 'a6', origen: 'P7', destino: 't', activo: true },
    { id: 'a7', origen: 'P2', destino: 'P5', activo: true },
    { id: 'a8', origen: 'P5', destino: 'P6', activo: true },
    { id: 'a9', origen: 'P6', destino: 't', activo: true },
    { id: 'a10', origen: 'P1', destino: 'P6', activo: true },
    { id: 'a11', origen: 'P3', destino: 'P5', activo: true },
    { id: 'a12', origen: 'P3', destino: 'P8', activo: true },
    { id: 'a13', origen: 'P8', destino: 'P6', activo: true },
    { id: 'a14', origen: 'P4', destino: 'P5', activo: true },
    { id: 'a15', origen: 'P7', destino: 'P6', activo: true },
    { id: 'a16', origen: 'P4', destino: 'P8', activo: true },
  ];
}

function congelarEscenario(
  escenario: EscenarioLaberinto
): EscenarioLaberinto {
  const espaciosCongelados = Object.freeze(
    escenario.laberinto.espacios.map((espacio) => Object.freeze({ ...espacio }))
  );
  const pasillosCongelados = Object.freeze(
    escenario.laberinto.pasillos.map((pasillo) => Object.freeze({ ...pasillo }))
  );
  const laberintoCongelado: Laberinto = Object.freeze({
    espacios: espaciosCongelados,
    pasillos: pasillosCongelados,
    entradaId: escenario.laberinto.entradaId,
    salidaId: escenario.laberinto.salidaId,
  });

  return Object.freeze({
    ...escenario,
    laberinto: laberintoCongelado,
  });
}

function clonarLaberinto(laberinto: Laberinto): Laberinto {
  return {
    entradaId: laberinto.entradaId,
    salidaId: laberinto.salidaId,
    espacios: laberinto.espacios.map((espacio) => ({ ...espacio })),
    pasillos: laberinto.pasillos.map((pasillo) => ({ ...pasillo })),
  };
}

function clonarEscenario(escenario: EscenarioLaberinto): EscenarioLaberinto {
  return {
    id: escenario.id,
    nombre: escenario.nombre,
    subtitulo: escenario.subtitulo,
    descripcion: escenario.descripcion,
    esConfiguracionComparada: escenario.esConfiguracionComparada,
    exigeRestriccionesIniciales: escenario.exigeRestriccionesIniciales,
    laberinto: clonarLaberinto(escenario.laberinto),
  };
}

const PRESET_FIGURA_1: EscenarioLaberinto = {
  id: 'preset0-figura1',
  nombre: 'Ejemplo Figura 1',
  subtitulo: 'Caso de referencia del enunciado (grilla 3×3)',
  descripcion:
    'Laberinto dirigido de 9 espacios y 12 pasillos basado en la Figura 1 del enunciado. Permite comprobar rápidamente distancia mínima d_G(s, t) = 4, 2 caminos arista-disjuntos y corte mínimo de cardinalidad 2.',
  esConfiguracionComparada: false,
  exigeRestriccionesIniciales: false,
  laberinto: {
    entradaId: 's',
    salidaId: 't',
    espacios: [
      {
        id: 's',
        etiqueta: 'Entrada s',
        descripcion: 'Esquina superior izquierda',
        x: 160,
        y: 100,
      },
      {
        id: 'A',
        etiqueta: 'Espacio A',
        descripcion: 'Fila superior central',
        x: 380,
        y: 100,
      },
      {
        id: 'B',
        etiqueta: 'Espacio B',
        descripcion: 'Esquina superior derecha',
        x: 600,
        y: 100,
      },
      {
        id: 'C',
        etiqueta: 'Espacio C',
        descripcion: 'Borde izquierdo central',
        x: 160,
        y: 230,
      },
      {
        id: 'D',
        etiqueta: 'Espacio D',
        descripcion: 'Cruce central de la grilla',
        x: 380,
        y: 230,
      },
      {
        id: 'E',
        etiqueta: 'Espacio E',
        descripcion: 'Borde derecho central',
        x: 600,
        y: 230,
      },
      {
        id: 'F',
        etiqueta: 'Espacio F',
        descripcion: 'Esquina inferior izquierda',
        x: 160,
        y: 360,
      },
      {
        id: 'G',
        etiqueta: 'Espacio G',
        descripcion: 'Fila inferior central',
        x: 380,
        y: 360,
      },
      {
        id: 't',
        etiqueta: 'Salida t',
        descripcion: 'Esquina inferior derecha',
        x: 600,
        y: 360,
      },
    ],
    pasillos: [
      { id: 'a1', origen: 's', destino: 'A', activo: true },
      { id: 'a2', origen: 'A', destino: 'B', activo: true },
      { id: 'a3', origen: 's', destino: 'C', activo: true },
      { id: 'a4', origen: 'A', destino: 'D', activo: true },
      { id: 'a5', origen: 'B', destino: 'E', activo: true },
      { id: 'a6', origen: 'C', destino: 'D', activo: true },
      { id: 'a7', origen: 'D', destino: 'E', activo: true },
      { id: 'a8', origen: 'C', destino: 'F', activo: true },
      { id: 'a9', origen: 'D', destino: 'G', activo: true },
      { id: 'a10', origen: 'E', destino: 't', activo: true },
      { id: 'a11', origen: 'F', destino: 'G', activo: true },
      { id: 'a12', origen: 'G', destino: 't', activo: true },
    ],
  },
};

const PRESET_INICIAL: EscenarioLaberinto = {
  id: 'preset1-inicial',
  nombre: 'Configuración 1: Laberinto inicial',
  subtitulo: 'Red dirigida de 10 espacios y 16 pasillos (trampa anti-greedy)',
  descripcion:
    'Laberinto base con 10 espacios y 16 pasillos activos. El camino mínimo es s -> P1 -> P6 -> t (longitud 3), el algoritmo voraz queda atrapado en 1 solo camino, mientras que el flujo unitario alcanza k* = 2 caminos disjuntos con corte mínimo {(s, P1), (P6, t)}.',
  esConfiguracionComparada: true,
  exigeRestriccionesIniciales: true,
  laberinto: {
    entradaId: 's',
    salidaId: 't',
    espacios: crearEspaciosLaberintoPrincipal(),
    pasillos: crearPasillosBaseLaberintoPrincipal(),
  },
};

const PRESET_BLOQUEO: EscenarioLaberinto = {
  id: 'preset2-bloqueo',
  nombre: 'Configuración 2: Bloqueo crítico',
  subtitulo: 'Bloqueo del pasillo a9 (P6 -> t)',
  descripcion:
    'Conserva los 10 espacios y 16 pasillos del laberinto inicial, pero marca como bloqueado el pasillo colector a9 (P6 -> t). La distancia mínima aumenta de 3 a 4 y la cantidad máxima de caminos disjuntos cae a k* = 1 con corte mínimo {(s, P1)}.',
  esConfiguracionComparada: true,
  exigeRestriccionesIniciales: false,
  laberinto: {
    entradaId: 's',
    salidaId: 't',
    espacios: crearEspaciosLaberintoPrincipal(),
    pasillos: crearPasillosBaseLaberintoPrincipal().map((pasillo) =>
      pasillo.id === 'a9' ? { ...pasillo, activo: false } : pasillo
    ),
  },
};

const PRESET_EXPANSION: EscenarioLaberinto = {
  id: 'preset3-expansion',
  nombre: 'Configuración 3: Expansión de resiliencia',
  subtitulo: 'Nuevo pasillo dirigido a17 (P8 -> t)',
  descripcion:
    'Incorpora el pasillo adicional a17 (P8 -> t) sobre el laberinto inicial. La conectividad máxima asciende a k* = 3 caminos arista-disjuntos con corte mínimo {(s, P1), (s, P2), (s, P3)}, mientras que la selección voraz sigue obteniendo solo 2 caminos.',
  esConfiguracionComparada: true,
  exigeRestriccionesIniciales: false,
  laberinto: {
    entradaId: 's',
    salidaId: 't',
    espacios: crearEspaciosLaberintoPrincipal(),
    pasillos: [
      ...crearPasillosBaseLaberintoPrincipal(),
      {
        id: 'a17',
        origen: 'P8',
        destino: 't',
        activo: true,
        agregadoPorUsuario: true,
      },
    ],
  },
};

const PRESET_MANUAL: EscenarioLaberinto = {
  id: 'preset4-manual',
  nombre: 'Configuración 4: Verificación manual',
  subtitulo: 'Laberinto compacto de 5 espacios y 7 pasillos',
  descripcion:
    'Caso independiente de 5 espacios y 7 pasillos diseñado para trazado manual paso a paso y contraste exacto con el analizador (d_G(s, t) = 2, k* = 2 y corte mínimo {(s, P1), (s, P2)}).',
  esConfiguracionComparada: false,
  exigeRestriccionesIniciales: false,
  laberinto: {
    entradaId: 's',
    salidaId: 't',
    espacios: [
      {
        id: 's',
        etiqueta: 'Entrada s',
        descripcion: 'Inicio manual',
        x: 95,
        y: 210,
      },
      {
        id: 'P1',
        etiqueta: 'Posición P1',
        descripcion: 'Intersección 1',
        x: 300,
        y: 110,
      },
      {
        id: 'P2',
        etiqueta: 'Posición P2',
        descripcion: 'Intersección 2',
        x: 300,
        y: 310,
      },
      {
        id: 'P3',
        etiqueta: 'Posición P3',
        descripcion: 'Intersección 3',
        x: 515,
        y: 110,
      },
      {
        id: 't',
        etiqueta: 'Salida t',
        descripcion: 'Salida manual',
        x: 685,
        y: 210,
      },
    ],
    pasillos: [
      { id: 'a1', origen: 's', destino: 'P1', activo: true },
      { id: 'a2', origen: 's', destino: 'P2', activo: true },
      { id: 'a3', origen: 'P1', destino: 'P2', activo: true },
      { id: 'a4', origen: 'P1', destino: 'P3', activo: true },
      { id: 'a5', origen: 'P2', destino: 'P3', activo: true },
      { id: 'a6', origen: 'P2', destino: 't', activo: true },
      { id: 'a7', origen: 'P3', destino: 't', activo: true },
    ],
  },
};

/**
 * Catálogo inmutable de los 5 escenarios predefinidos del proyecto,
 * ordenados desde el ejemplo de referencia hasta el caso de verificación manual.
 */
export const ESCENARIOS_LABERINTO: readonly EscenarioLaberinto[] = Object.freeze([
  congelarEscenario(PRESET_FIGURA_1),
  congelarEscenario(PRESET_INICIAL),
  congelarEscenario(PRESET_BLOQUEO),
  congelarEscenario(PRESET_EXPANSION),
  congelarEscenario(PRESET_MANUAL),
]);

/**
 * Devuelve una copia independiente de un escenario predefinido según su identificador,
 * para evitar modificaciones accidentales sobre los datos del catálogo.
 *
 * @param id Identificador del escenario predefinido solicitado.
 * @returns Copia clonada independiente del escenario encontrado.
 */
export function obtenerEscenarioLaberintoPorId(
  id: IdEscenarioLaberinto
): EscenarioLaberinto {
  const escenario = ESCENARIOS_LABERINTO.find((item) => item.id === id);
  if (escenario === undefined) {
    throw new Error(
      `No existe ningún escenario predefinido con el identificador "${id}".`
    );
  }
  return clonarEscenario(escenario);
}
