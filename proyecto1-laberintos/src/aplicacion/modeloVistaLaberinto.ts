import type {
  CapaVisualizacion,
  EspacioLaberinto,
  Laberinto,
  ResultadoAnalisisLaberinto,
} from '../dominio/tipos';

/** Datos de un espacio o intersección listos para dibujarse en el lienzo SVG. */
export interface VistaEspacioSvg {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly x: number;
  readonly y: number;
  readonly rol: 'entrada' | 'salida' | 'interseccion';
  readonly ladoCorte: 'S' | 'T';
}

/** Datos de un pasillo dirigido con sus indicadores de solución y visibilidad por capa. */
export interface VistaPasilloSvg {
  readonly id: string;
  readonly origen: string;
  readonly destino: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly activo: boolean;
  readonly enCaminoMinimo: boolean;
  readonly ordenEnCaminoMinimo: number | null;
  readonly indiceRutaDisjunta: number | null;
  readonly enCorteMinimo: boolean;
  readonly seleccionado: boolean;
  readonly agregadoPorUsuario: boolean;
  readonly visibleEnCapa: boolean;
}

/** Modelo de vista completo para dibujar el laberinto dirigido y resaltar la capa activa. */
export interface ModeloVistaLaberinto {
  readonly espacios: readonly VistaEspacioSvg[];
  readonly pasillos: readonly VistaPasilloSvg[];
  readonly capaActiva: CapaVisualizacion;
}

function determinarRolEspacio(
  espacioId: string,
  entradaId: string,
  salidaId: string
): 'entrada' | 'salida' | 'interseccion' {
  if (espacioId === entradaId) {
    return 'entrada';
  }
  if (espacioId === salidaId) {
    return 'salida';
  }
  return 'interseccion';
}

function esPasilloVisibleEnCapa(
  capaActiva: CapaVisualizacion,
  indicadores: {
    readonly enCaminoMinimo: boolean;
    readonly indiceRutaDisjunta: number | null;
    readonly enCorteMinimo: boolean;
  }
): boolean {
  switch (capaActiva) {
    case 'todas':
      return true;
    case 'camino-minimo':
      return indicadores.enCaminoMinimo;
    case 'rutas-disjuntas':
      return indicadores.indiceRutaDisjunta !== null;
    case 'corte-minimo':
      return indicadores.enCorteMinimo;
    default: {
      const capaNoContemplada: never = capaActiva;
      void capaNoContemplada;
      return true;
    }
  }
}

/**
 * Construye el modelo de vista SVG del laberinto cruzando las coordenadas de los espacios
 * con el camino mínimo, las rutas arista-disjuntas, el corte mínimo y la capa visual activa.
 *
 * @param laberinto Laberinto actual con sus espacios, pasillos y extremos vigentes.
 * @param resultado Resultado completo del análisis del laberinto.
 * @param capaActiva Capa visual seleccionada actualmente en la interfaz.
 * @param pasilloSeleccionadoId Identificador del pasillo seleccionado, o `null` si no hay ninguno.
 * @returns Modelo de vista inmutable listo para dibujar en el lienzo SVG.
 */
export function construirModeloVistaLaberinto(
  laberinto: Laberinto,
  resultado: ResultadoAnalisisLaberinto,
  capaActiva: CapaVisualizacion,
  pasilloSeleccionadoId: string | null
): ModeloVistaLaberinto {
  // Indexamos los espacios por ID para obtener sus coordenadas (x, y) en O(1) al armar cada pasillo.
  const mapaEspacios = new Map<string, EspacioLaberinto>();
  for (const espacio of laberinto.espacios) {
    mapaEspacios.set(espacio.id, espacio);
  }

  // Cruzamos partición del corte, pasos del camino mínimo y rutas disjuntas en mapas rápidos.
  const conjuntoS = new Set<string>(resultado.corteMinimo.conjuntoS);

  const ordenCaminoMinimo = new Map<string, number>();
  if (resultado.caminoMinimo.existe) {
    resultado.caminoMinimo.pasilloIds.forEach((pasilloId, indice) => {
      ordenCaminoMinimo.set(pasilloId, indice + 1);
    });
  }

  const mapaRutaDisjunta = new Map<string, number>();
  for (const camino of resultado.caminosDisjuntos.caminos) {
    for (const pasilloId of camino.pasilloIds) {
      mapaRutaDisjunta.set(pasilloId, camino.indice);
    }
  }

  const pasillosCorteIds = new Set<string>(
    resultado.corteMinimo.pasillosCorte.map((pasillo) => pasillo.id)
  );

  // 1. Armamos la vista de cada espacio indicando su rol (entrada, salida o intersección) y su lado del corte (S o T).
  const espacios: VistaEspacioSvg[] = laberinto.espacios.map((espacio) => ({
    id: espacio.id,
    etiqueta: espacio.etiqueta,
    descripcion: espacio.descripcion,
    x: espacio.x,
    y: espacio.y,
    rol: determinarRolEspacio(espacio.id, laberinto.entradaId, laberinto.salidaId),
    ladoCorte: conjuntoS.has(espacio.id) ? 'S' : 'T',
  }));

  // 2. Preparamos todos los pasillos (activos y bloqueados) con sus indicadores de solución, capa y selección.
  const pasillos: VistaPasilloSvg[] = laberinto.pasillos.map((pasillo) => {
    const espacioOrigen = mapaEspacios.get(pasillo.origen);
    const espacioDestino = mapaEspacios.get(pasillo.destino);
    const orden = ordenCaminoMinimo.get(pasillo.id) ?? null;
    const enCaminoMinimo = orden !== null;
    const indiceRutaDisjunta = mapaRutaDisjunta.get(pasillo.id) ?? null;
    const enCorteMinimo = pasillosCorteIds.has(pasillo.id);

    return {
      id: pasillo.id,
      origen: pasillo.origen,
      destino: pasillo.destino,
      x1: espacioOrigen?.x ?? 0,
      y1: espacioOrigen?.y ?? 0,
      x2: espacioDestino?.x ?? 0,
      y2: espacioDestino?.y ?? 0,
      activo: pasillo.activo,
      enCaminoMinimo,
      ordenEnCaminoMinimo: orden,
      indiceRutaDisjunta,
      enCorteMinimo,
      seleccionado: pasilloSeleccionadoId === pasillo.id,
      agregadoPorUsuario: Boolean(pasillo.agregadoPorUsuario),
      visibleEnCapa: esPasilloVisibleEnCapa(capaActiva, {
        enCaminoMinimo,
        indiceRutaDisjunta,
        enCorteMinimo,
      }),
    };
  });

  return {
    espacios,
    pasillos,
    capaActiva,
  };
}
