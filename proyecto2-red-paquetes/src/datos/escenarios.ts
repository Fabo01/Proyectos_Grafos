import type {
  EscenarioPredefinido,
  IdEscenarioRed,
  NodoLogistico,
  RedDistribucion,
  RutaTransporte,
} from '../dominio/tipos';

function crearNodosRedPrincipal(): readonly NodoLogistico[] {
  return [
    {
      id: 's',
      etiqueta: 'Origen s',
      descripcion: 'Centro de despacho principal',
      x: 75,
      y: 230,
    },
    {
      id: 'C1',
      etiqueta: 'Centro C1',
      descripcion: 'Distribuidor Norte',
      x: 225,
      y: 115,
    },
    {
      id: 'C2',
      etiqueta: 'Centro C2',
      descripcion: 'Distribuidor Sur',
      x: 225,
      y: 345,
    },
    {
      id: 'C3',
      etiqueta: 'Centro C3',
      descripcion: 'Bodega Norte',
      x: 405,
      y: 80,
    },
    {
      id: 'C4',
      etiqueta: 'Centro C4',
      descripcion: 'Hub Intermedio',
      x: 405,
      y: 230,
    },
    {
      id: 'C5',
      etiqueta: 'Centro C5',
      descripcion: 'Bodega Sur',
      x: 405,
      y: 380,
    },
    {
      id: 'C6',
      etiqueta: 'Centro C6',
      descripcion: 'Terminal Norte',
      x: 590,
      y: 115,
    },
    {
      id: 'C7',
      etiqueta: 'Centro C7',
      descripcion: 'Terminal Central',
      x: 590,
      y: 230,
    },
    {
      id: 'C8',
      etiqueta: 'Centro C8',
      descripcion: 'Terminal Sur',
      x: 590,
      y: 345,
    },
    {
      id: 't',
      etiqueta: 'Destino t',
      descripcion: 'Centro de entrega final',
      x: 745,
      y: 230,
    },
  ];
}

function crearRutasBaseRedPrincipal(): readonly RutaTransporte[] {
  return [
    { id: 'r1', origen: 's', destino: 'C1', capacidad: 11, activa: true },
    { id: 'r2', origen: 's', destino: 'C2', capacidad: 10, activa: true },
    { id: 'r3', origen: 'C1', destino: 'C3', capacidad: 8, activa: true },
    { id: 'r4', origen: 'C1', destino: 'C4', capacidad: 6, activa: true },
    { id: 'r5', origen: 'C2', destino: 'C4', capacidad: 7, activa: true },
    { id: 'r6', origen: 'C2', destino: 'C5', capacidad: 7, activa: true },
    { id: 'r7', origen: 'C3', destino: 'C4', capacidad: 3, activa: true },
    { id: 'r8', origen: 'C3', destino: 'C6', capacidad: 5, activa: true },
    { id: 'r9', origen: 'C4', destino: 'C6', capacidad: 3, activa: true },
    { id: 'r10', origen: 'C4', destino: 'C7', capacidad: 4, activa: true },
    { id: 'r11', origen: 'C5', destino: 'C8', capacidad: 4, activa: true },
    { id: 'r12', origen: 'C7', destino: 'C5', capacidad: 4, activa: true },
    { id: 'r13', origen: 'C6', destino: 'C7', capacidad: 2, activa: true },
    { id: 'r14', origen: 'C7', destino: 'C8', capacidad: 3, activa: true },
    { id: 'r15', origen: 'C6', destino: 't', capacidad: 9, activa: true },
    { id: 'r16', origen: 'C7', destino: 't', capacidad: 7, activa: true },
    { id: 'r17', origen: 'C8', destino: 't', capacidad: 8, activa: true },
  ];
}

function congelarEscenario(
  escenario: EscenarioPredefinido
): EscenarioPredefinido {
  const nodosCongelados = Object.freeze(
    escenario.red.nodos.map((nodo) => Object.freeze({ ...nodo }))
  );
  const rutasCongeladas = Object.freeze(
    escenario.red.rutas.map((ruta) => Object.freeze({ ...ruta }))
  );
  const redCongelada: RedDistribucion = Object.freeze({
    nodos: nodosCongelados,
    rutas: rutasCongeladas,
    origenId: escenario.red.origenId,
    destinoId: escenario.red.destinoId,
  });

  return Object.freeze({
    ...escenario,
    red: redCongelada,
  });
}

function clonarRed(red: RedDistribucion): RedDistribucion {
  return {
    origenId: red.origenId,
    destinoId: red.destinoId,
    nodos: red.nodos.map((nodo) => ({ ...nodo })),
    rutas: red.rutas.map((ruta) => ({ ...ruta })),
  };
}

function clonarEscenario(escenario: EscenarioPredefinido): EscenarioPredefinido {
  return {
    id: escenario.id,
    nombre: escenario.nombre,
    subtitulo: escenario.subtitulo,
    descripcion: escenario.descripcion,
    esConfiguracionComparada: escenario.esConfiguracionComparada,
    exigeRestriccionesIniciales: escenario.exigeRestriccionesIniciales,
    red: clonarRed(escenario.red),
  };
}

const PRESET_FIGURA_1: EscenarioPredefinido = {
  id: 'preset0-figura1',
  nombre: 'Ejemplo Figura 1',
  subtitulo: 'Caso de referencia del enunciado',
  descripcion:
    'Red de 6 nodos y 7 rutas tomada de la Figura 1 del enunciado para comprobar rápidamente el flujo máximo (14 pq/h) y el corte mínimo.',
  esConfiguracionComparada: false,
  exigeRestriccionesIniciales: false,
  red: {
    origenId: 'O',
    destinoId: 'T',
    nodos: [
      {
        id: 'O',
        etiqueta: 'Origen O',
        descripcion: 'Centro de origen del ejemplo guía',
        x: 90,
        y: 210,
      },
      {
        id: 'A',
        etiqueta: 'Centro A',
        descripcion: 'Centro intermedio superior A',
        x: 260,
        y: 120,
      },
      {
        id: 'B',
        etiqueta: 'Centro B',
        descripcion: 'Centro intermedio inferior B',
        x: 260,
        y: 300,
      },
      {
        id: 'C',
        etiqueta: 'Centro C',
        descripcion: 'Centro intermedio superior C',
        x: 460,
        y: 120,
      },
      {
        id: 'D',
        etiqueta: 'Centro D',
        descripcion: 'Centro intermedio inferior D',
        x: 460,
        y: 300,
      },
      {
        id: 'T',
        etiqueta: 'Destino T',
        descripcion: 'Centro de destino del ejemplo guía',
        x: 640,
        y: 210,
      },
    ],
    rutas: [
      { id: 'r1', origen: 'O', destino: 'A', capacidad: 8, activa: true },
      { id: 'r2', origen: 'O', destino: 'B', capacidad: 6, activa: true },
      { id: 'r3', origen: 'A', destino: 'C', capacidad: 5, activa: true },
      { id: 'r4', origen: 'A', destino: 'D', capacidad: 3, activa: true },
      { id: 'r5', origen: 'B', destino: 'D', capacidad: 6, activa: true },
      { id: 'r6', origen: 'C', destino: 'T', capacidad: 5, activa: true },
      { id: 'r7', origen: 'D', destino: 'T', capacidad: 9, activa: true },
    ],
  },
};

const PRESET_INICIAL: EscenarioPredefinido = {
  id: 'preset1-inicial',
  nombre: 'Configuración 1: Red inicial',
  subtitulo: 'Red principal de distribución (10 nodos, 17 rutas)',
  descripcion:
    'Red base de 10 centros y 17 rutas activas con capacidad entre 2 y 11 pq/h. Alcanza un flujo máximo de 16 pq/h e incluye la ruta C7 -> C5 en sentido T -> S respecto al corte mínimo.',
  esConfiguracionComparada: true,
  exigeRestriccionesIniciales: true,
  red: {
    origenId: 's',
    destinoId: 't',
    nodos: crearNodosRedPrincipal(),
    rutas: crearRutasBaseRedPrincipal(),
  },
};

const PRESET_DISRUPCION: EscenarioPredefinido = {
  id: 'preset2-disrupcion',
  nombre: 'Configuración 2: Disrupción',
  subtitulo: 'Desactivación de la ruta crítica r10 (C4 -> C7)',
  descripcion:
    'Mantiene los 10 nodos y 17 rutas de la red inicial, pero desactiva la ruta crítica r10 (C4 -> C7). El flujo máximo disminuye de 16 a 12 pq/h.',
  esConfiguracionComparada: true,
  exigeRestriccionesIniciales: false,
  red: {
    origenId: 's',
    destinoId: 't',
    nodos: crearNodosRedPrincipal(),
    rutas: crearRutasBaseRedPrincipal().map((ruta) =>
      ruta.id === 'r10' ? { ...ruta, activa: false } : ruta
    ),
  },
};

const PRESET_EXPANSION: EscenarioPredefinido = {
  id: 'preset3-expansion',
  nombre: 'Configuración 3: Expansión',
  subtitulo: 'Ampliación de r10 y r11 más nueva ruta r18 (C3 -> C7)',
  descripcion:
    'Amplía r10 (C4 -> C7) a 9 pq/h y r11 (C5 -> C8) a 8 pq/h, e incorpora la ruta r18 (C3 -> C7) con capacidad 4 pq/h. El flujo máximo sube a 21 pq/h y el cuello de botella se traslada al origen s.',
  esConfiguracionComparada: true,
  exigeRestriccionesIniciales: false,
  red: {
    origenId: 's',
    destinoId: 't',
    nodos: crearNodosRedPrincipal(),
    rutas: [
      ...crearRutasBaseRedPrincipal().map((ruta) => {
        if (ruta.id === 'r10') {
          return { ...ruta, capacidad: 9 };
        }
        if (ruta.id === 'r11') {
          return { ...ruta, capacidad: 8 };
        }
        return ruta;
      }),
      {
        id: 'r18',
        origen: 'C3',
        destino: 'C7',
        capacidad: 4,
        activa: true,
        agregadaPorUsuario: true,
      },
    ],
  },
};

const PRESET_MANUAL: EscenarioPredefinido = {
  id: 'preset4-manual',
  nombre: 'Configuración 4: Verificación manual',
  subtitulo: 'Red compacta de 5 nodos y 7 rutas',
  descripcion:
    'Caso independiente de 5 nodos y 7 rutas preparado para resolución manual paso a paso y contraste exacto con el simulador (flujo máximo de 9 pq/h).',
  esConfiguracionComparada: false,
  exigeRestriccionesIniciales: false,
  red: {
    origenId: 's',
    destinoId: 't',
    nodos: [
      {
        id: 's',
        etiqueta: 'Origen s',
        descripcion: 'Punto de partida',
        x: 95,
        y: 210,
      },
      {
        id: 'A',
        etiqueta: 'Centro A',
        descripcion: 'Centro intermedio A',
        x: 300,
        y: 110,
      },
      {
        id: 'B',
        etiqueta: 'Centro B',
        descripcion: 'Centro intermedio B',
        x: 300,
        y: 310,
      },
      {
        id: 'C',
        etiqueta: 'Centro C',
        descripcion: 'Centro intermedio C',
        x: 515,
        y: 110,
      },
      {
        id: 't',
        etiqueta: 'Destino t',
        descripcion: 'Punto de destino',
        x: 685,
        y: 210,
      },
    ],
    rutas: [
      { id: 'r1', origen: 's', destino: 'A', capacidad: 7, activa: true },
      { id: 'r2', origen: 's', destino: 'B', capacidad: 5, activa: true },
      { id: 'r3', origen: 'A', destino: 'B', capacidad: 2, activa: true },
      { id: 'r4', origen: 'A', destino: 'C', capacidad: 3, activa: true },
      { id: 'r5', origen: 'B', destino: 'C', capacidad: 3, activa: true },
      { id: 'r6', origen: 'B', destino: 't', capacidad: 3, activa: true },
      { id: 'r7', origen: 'C', destino: 't', capacidad: 8, activa: true },
    ],
  },
};

/**
 * Catálogo inmutable de los 5 escenarios predefinidos de la red de distribución,
 * ordenados desde el ejemplo guía hasta el caso de verificación manual.
 */
export const ESCENARIOS_RED: readonly EscenarioPredefinido[] = Object.freeze([
  congelarEscenario(PRESET_FIGURA_1),
  congelarEscenario(PRESET_INICIAL),
  congelarEscenario(PRESET_DISRUPCION),
  congelarEscenario(PRESET_EXPANSION),
  congelarEscenario(PRESET_MANUAL),
]);

/**
 * Obtiene una copia independiente de un escenario predefinido a partir de su identificador,
 * evitando mutaciones accidentales sobre los datos base del catálogo.
 *
 * @param id Identificador del escenario predefinido solicitado.
 * @returns Copia limpia del escenario correspondiente al identificador indicado.
 */
export function obtenerEscenarioRedPorId(
  id: IdEscenarioRed
): EscenarioPredefinido {
  const escenario = ESCENARIOS_RED.find((item) => item.id === id);
  if (escenario === undefined) {
    throw new Error(
      `No existe ningún escenario predefinido con el identificador "${id}".`
    );
  }
  return clonarEscenario(escenario);
}
