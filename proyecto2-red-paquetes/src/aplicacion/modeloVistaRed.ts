import type {
  FlujoPorRuta,
  NodoLogistico,
  RedDistribucion,
  ResultadoSimulacionRed,
} from '../dominio/tipos';

/** Representa un nodo preparado para renderizarse dentro del lienzo SVG. */
export interface VistaNodoSvg {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly x: number;
  readonly y: number;
  readonly rol: 'origen' | 'destino' | 'intermedio';
  readonly ladoCorte: 'S' | 'T';
}

/** Representa una ruta dirigida de la red junto con sus atributos visuales y de flujo. */
export interface VistaAristaSvg {
  readonly id: string;
  readonly origen: string;
  readonly destino: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly capacidad: number;
  readonly flujo: number;
  readonly activa: boolean;
  readonly saturada: boolean;
  readonly esCorteMinimo: boolean;
  readonly esInversaTS: boolean;
  readonly seleccionada: boolean;
  readonly agregadaPorUsuario: boolean;
}

/** Representa una arista con capacidad residual positiva lista para la capa residual del SVG. */
export interface VistaAristaResidualSvg {
  readonly clave: string;
  readonly origen: string;
  readonly destino: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly capacidadResidual: number;
  readonly esInversa: boolean;
}

/** Modelo de vista completo para dibujar la red logística, el flujo y sus capas auxiliares. */
export interface ModeloVistaRed {
  readonly nodos: readonly VistaNodoSvg[];
  readonly aristas: readonly VistaAristaSvg[];
  readonly aristasResiduales: readonly VistaAristaResidualSvg[];
  readonly mostrarRedResidual: boolean;
  readonly mostrarCorteMinimo: boolean;
}

function determinarRolNodo(
  nodoId: string,
  origenId: string,
  destinoId: string
): 'origen' | 'destino' | 'intermedio' {
  if (nodoId === origenId) {
    return 'origen';
  }
  if (nodoId === destinoId) {
    return 'destino';
  }
  return 'intermedio';
}

/**
 * Prepara los datos de nodos, rutas y aristas residuales a partir de la red
 * y el resultado de simulación para dibujarlos en el lienzo SVG.
 *
 * @param red Red de distribución actual (con coordenadas de nodos y rutas activas o inactivas).
 * @param resultado Resultado de flujo máximo y su verificación matemática.
 * @param opciones Opciones de capas visibles y ruta seleccionada en pantalla.
 * @returns Datos listos para renderizar el diagrama SVG.
 */
export function construirModeloVistaRed(
  red: RedDistribucion,
  resultado: ResultadoSimulacionRed,
  opciones: {
    readonly mostrarRedResidual: boolean;
    readonly mostrarCorteMinimo: boolean;
    readonly rutaSeleccionadaId: string | null;
  }
): ModeloVistaRed {
  // Guardamos los nodos por ID para consultar sus coordenadas (x, y) rápido al armar cada arista.
  const mapaNodos = new Map<string, NodoLogistico>();
  for (const nodo of red.nodos) {
    mapaNodos.set(nodo.id, nodo);
  }

  // Pasamos la partición, los arcos del corte y los flujos a conjuntos/mapas para cruzarlos rápido con cada ruta.
  const { corteMinimo, flujosPorRuta, aristasResiduales } = resultado.flujo;
  const conjuntoS = new Set<string>(corteMinimo.conjuntoS);
  const rutasCorteIds = new Set<string>(
    corteMinimo.rutasCorte.map((ruta) => ruta.id)
  );
  const rutasInversasTSIds = new Set<string>(
    corteMinimo.rutasInversasTS.map((ruta) => ruta.id)
  );

  const mapaFlujos = new Map<string, FlujoPorRuta>();
  for (const flujoRuta of flujosPorRuta) {
    mapaFlujos.set(flujoRuta.rutaId, flujoRuta);
  }

  // 1. Preparamos cada nodo con su rol (origen, destino o intermedio) y su lado del corte (S o T).
  const nodos: VistaNodoSvg[] = red.nodos.map((nodo) => ({
    id: nodo.id,
    etiqueta: nodo.etiqueta,
    descripcion: nodo.descripcion,
    x: nodo.x,
    y: nodo.y,
    rol: determinarRolNodo(nodo.id, red.origenId, red.destinoId),
    ladoCorte: conjuntoS.has(nodo.id) ? 'S' : 'T',
  }));

  // 2. Preparamos todas las rutas (activas e inactivas) con su flujo, saturación y rol en el corte.
  const aristas: VistaAristaSvg[] = red.rutas.map((ruta) => {
    const nodoOrigen = mapaNodos.get(ruta.origen);
    const nodoDestino = mapaNodos.get(ruta.destino);
    const flujoRuta = mapaFlujos.get(ruta.id);

    return {
      id: ruta.id,
      origen: ruta.origen,
      destino: ruta.destino,
      x1: nodoOrigen?.x ?? 0,
      y1: nodoOrigen?.y ?? 0,
      x2: nodoDestino?.x ?? 0,
      y2: nodoDestino?.y ?? 0,
      capacidad: ruta.capacidad,
      flujo: flujoRuta?.flujo ?? 0,
      activa: ruta.activa,
      saturada: flujoRuta?.saturada ?? false,
      esCorteMinimo: rutasCorteIds.has(ruta.id),
      esInversaTS: rutasInversasTSIds.has(ruta.id),
      seleccionada: opciones.rutaSeleccionadaId === ruta.id,
      agregadaPorUsuario: Boolean(ruta.agregadaPorUsuario),
    };
  });

  // 3. Preparamos las aristas residuales (> 0) por si está activa la capa de red residual.
  const vistaAristasResiduales: VistaAristaResidualSvg[] =
    aristasResiduales.map((arista) => {
      const nodoOrigen = mapaNodos.get(arista.origen);
      const nodoDestino = mapaNodos.get(arista.destino);

      return {
        clave: `${arista.origen}->${arista.destino}`,
        origen: arista.origen,
        destino: arista.destino,
        x1: nodoOrigen?.x ?? 0,
        y1: nodoOrigen?.y ?? 0,
        x2: nodoDestino?.x ?? 0,
        y2: nodoDestino?.y ?? 0,
        capacidadResidual: arista.capacidadResidual,
        esInversa: arista.esInversa,
      };
    });

  return {
    nodos,
    aristas,
    aristasResiduales: vistaAristasResiduales,
    mostrarRedResidual: opciones.mostrarRedResidual,
    mostrarCorteMinimo: opciones.mostrarCorteMinimo,
  };
}
