import { calcularCorteMinimoPasillos } from './corteMinimoPasillos';
import { descomponerFlujoEnCaminos } from './descompositorCaminos';
import {
  aplicarAumentoUnitario,
  construirGrafoResidualUnitario,
  type GrafoResidualUnitario,
} from './grafoResidualUnitario';
import type { ResolvedorCaminosDisjuntos } from './interfacesResolvedores';
import type {
  CorteMinimoPasillos,
  Laberinto,
  PasilloDirigido,
  ResultadoCaminosDisjuntos,
} from './tipos';

const NOMBRE_RESOLVEDOR_UNITARIO = 'Flujo máximo unitario (Edmonds-Karp)';

function reconstruirCaminoNodos(
  padre: ReadonlyMap<string, string>,
  entradaId: string,
  salidaId: string
): readonly string[] {
  // Retrocedemos por los predecesores desde la salida hasta la entrada y luego invertimos el arreglo.
  const camino: string[] = [salidaId];
  let cursor = salidaId;

  while (cursor !== entradaId) {
    const previo = padre.get(cursor);
    if (previo === undefined) {
      return [];
    }
    camino.push(previo);
    cursor = previo;
  }

  camino.reverse();
  return camino;
}

function buscarCaminoAumentanteBfs(
  grafo: GrafoResidualUnitario,
  entradaId: string,
  salidaId: string
): readonly string[] | null {
  if (entradaId === salidaId) {
    return null;
  }

  const padre = new Map<string, string>();
  const visitados = new Set<string>([entradaId]);
  const cola: string[] = [entradaId];
  // Índice incremental para extraer en O(1) sin usar cola.shift().
  let indice = 0;

  while (indice < cola.length) {
    const actual = cola[indice++];
    if (actual === salidaId) {
      return reconstruirCaminoNodos(padre, entradaId, salidaId);
    }

    const vecinos = grafo.adyacencia.get(actual);
    if (vecinos === undefined) {
      continue;
    }

    // Recorremos cualquier arco residual positivo (incluidos los inversos v -> u con valor 1).
    for (const [vecino, capacidadResidual] of vecinos) {
      if (capacidadResidual > 0 && !visitados.has(vecino)) {
        visitados.add(vecino);
        padre.set(vecino, actual);
        cola.push(vecino);
      }
    }
  }

  return null;
}

function calcularFlujoNetoEntrada(
  pasillosConFlujo: readonly PasilloDirigido[],
  entradaId: string
): number {
  let saliente = 0;
  let entrante = 0;

  for (const pasillo of pasillosConFlujo) {
    if (pasillo.origen === entradaId) {
      saliente += 1;
    }
    if (pasillo.destino === entradaId) {
      entrante += 1;
    }
  }

  // Restamos posibles arcos entrantes a la entrada para respetar el flujo neto real.
  return saliente - entrante;
}

/**
 * Ejecuta Edmonds-Karp sobre la red de capacidad unitaria del laberinto,
 * considerando solo pasillos activos y empujando aumentos de `1` unidad mediante BFS.
 *
 * @param laberinto Laberinto dirigido sobre el cual se resuelve el flujo máximo unitario.
 * @returns Valor máximo del flujo, grafo residual final y pasillos activos saturados con flujo `1`.
 */
export function resolverFlujoUnitarioEdmondsKarp(laberinto: Laberinto): {
  flujoMaximo: number;
  residualFinal: GrafoResidualUnitario;
  pasillosConFlujo: readonly PasilloDirigido[];
} {
  // 1. Armamos la red residual unitaria inicial solo con pasillos activos.
  const residualFinal = construirGrafoResidualUnitario(laberinto);
  const existenExtremos =
    laberinto.espacios.some((espacio) => espacio.id === laberinto.entradaId) &&
    laberinto.espacios.some((espacio) => espacio.id === laberinto.salidaId);

  // 2. Mientras BFS encuentre algún camino aumentante residual de s a t, empujamos +1 unidad.
  if (existenExtremos && laberinto.entradaId !== laberinto.salidaId) {
    while (true) {
      const caminoNodos = buscarCaminoAumentanteBfs(
        residualFinal,
        laberinto.entradaId,
        laberinto.salidaId
      );
      if (caminoNodos === null || caminoNodos.length < 2) {
        break;
      }

      aplicarAumentoUnitario(residualFinal, caminoNodos);
    }
  }

  // 3. Un pasillo activo lleva flujo 1 al final solo si su arco directo terminó saturado (residual === 0).
  // Si en algún paso un arco inverso canceló su flujo, la capacidad directa volvió a 1 y no entra aquí.
  const pasillosConFlujo: PasilloDirigido[] = [];
  for (const pasillo of laberinto.pasillos) {
    if (!pasillo.activo || pasillo.origen === pasillo.destino) {
      continue;
    }

    const capacidadDirectaFinal =
      residualFinal.adyacencia.get(pasillo.origen)?.get(pasillo.destino) ?? 0;
    if (capacidadDirectaFinal === 0) {
      pasillosConFlujo.push(pasillo);
    }
  }

  const flujoMaximo = calcularFlujoNetoEntrada(
    pasillosConFlujo,
    laberinto.entradaId
  );

  return {
    flujoMaximo,
    residualFinal,
    pasillosConFlujo,
  };
}

/** Instancia del resolvedor de caminos arista-disjuntos y corte mínimo mediante Edmonds-Karp unitario. */
export const resolvedorCaminosDisjuntosUnitario: ResolvedorCaminosDisjuntos = {
  nombre: NOMBRE_RESOLVEDOR_UNITARIO,

  /**
   * Calcula la cantidad máxima de rutas arista-disjuntas, las separa en caminos simples
   * y obtiene el corte mínimo de pasillos a partir del grafo residual final.
   *
   * @param laberinto Laberinto dirigido a resolver.
   * @returns Rutas arista-disjuntas reconstruidas y corte mínimo de pasillos.
   */
  resolver(laberinto: Laberinto): {
    caminosDisjuntos: ResultadoCaminosDisjuntos;
    corteMinimo: CorteMinimoPasillos;
  } {
    // Ejecutamos flujo unitario, descomponemos los arcos saturados en k* rutas y extraemos el corte mínimo.
    const { flujoMaximo, residualFinal, pasillosConFlujo } =
      resolverFlujoUnitarioEdmondsKarp(laberinto);
    const caminos = descomponerFlujoEnCaminos(
      laberinto,
      pasillosConFlujo,
      flujoMaximo
    );
    const corteMinimo = calcularCorteMinimoPasillos(
      laberinto,
      residualFinal,
      flujoMaximo
    );

    return {
      caminosDisjuntos: {
        cantidadMaxima: flujoMaximo,
        caminos,
        pasilloIdsConFlujo: pasillosConFlujo.map((pasillo) => pasillo.id),
      },
      corteMinimo,
    };
  },
};
