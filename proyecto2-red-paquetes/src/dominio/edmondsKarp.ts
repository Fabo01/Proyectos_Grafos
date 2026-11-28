import { calcularCorteMinimo } from './corteMinimo';
import {
  aplicarAumentoEnResidual,
  construirGrafoResidual,
  extraerAristasResidualesActivas,
  obtenerCapacidadResidual,
} from './grafoResidual';
import type { ResolvedorFlujoMaximo } from './interfazResolvedor';
import type {
  FlujoPorRuta,
  GrafoResidual,
  PasoAumento,
  RedDistribucion,
  ResultadoFlujoMaximo,
} from './tipos';

const NOMBRE_ESTRATEGIA_EDMONDS_KARP = 'Edmonds-Karp (BFS)';

function reconstruirCamino(
  padre: ReadonlyMap<string, string>,
  origenId: string,
  destinoId: string
): readonly string[] {
  // Retrocedemos desde el destino usando el mapa de predecesores y al final damos vuelta el arreglo.
  const camino: string[] = [destinoId];
  let cursor = destinoId;

  while (cursor !== origenId) {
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
  grafo: GrafoResidual,
  origenId: string,
  destinoId: string
): readonly string[] | null {
  if (origenId === destinoId) {
    return null;
  }

  const padre = new Map<string, string>();
  const visitados = new Set<string>([origenId]);
  const cola: string[] = [origenId];
  // Usamos un índice incremental en vez de cola.shift() para evitar reindexar todo el arreglo en cada paso.
  let indice = 0;

  while (indice < cola.length) {
    const actual = cola[indice++];
    if (actual === destinoId) {
      return reconstruirCamino(padre, origenId, destinoId);
    }

    const vecinos = grafo.adyacencia.get(actual);
    if (vecinos === undefined) {
      continue;
    }

    // BFS explora por niveles, así que el primer camino que llegue al destino será el más corto en cantidad de arcos.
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

function calcularCuelloBotella(
  grafo: GrafoResidual,
  caminoNodos: readonly string[]
): number {
  // El máximo flujo extra que cabe por el camino está limitado por su tramo con menor capacidad residual.
  let cuelloBotella = Number.POSITIVE_INFINITY;

  for (let i = 0; i < caminoNodos.length - 1; i++) {
    const capacidadResidual = obtenerCapacidadResidual(
      grafo,
      caminoNodos[i],
      caminoNodos[i + 1]
    );
    if (capacidadResidual < cuelloBotella) {
      cuelloBotella = capacidadResidual;
    }
  }

  return Number.isFinite(cuelloBotella) ? cuelloBotella : 0;
}

function calcularFlujosPorRuta(
  red: RedDistribucion,
  residualFinal: GrafoResidual
): readonly FlujoPorRuta[] {
  return red.rutas.map((ruta) => {
    if (!ruta.activa) {
      return {
        rutaId: ruta.id,
        origen: ruta.origen,
        destino: ruta.destino,
        capacidad: ruta.capacidad,
        flujo: 0,
        activa: false,
        saturada: false,
      };
    }

    // Calculamos c(u, v) - residual(u, v) al final para recuperar el flujo real
    // incluso si pasos posteriores cancelaron parte del flujo usando arcos inversos.
    const flujo =
      ruta.capacidad -
      obtenerCapacidadResidual(residualFinal, ruta.origen, ruta.destino);

    return {
      rutaId: ruta.id,
      origen: ruta.origen,
      destino: ruta.destino,
      capacidad: ruta.capacidad,
      flujo,
      activa: true,
      saturada: flujo === ruta.capacidad,
    };
  });
}

function calcularFlujoNetoOrigen(
  flujosPorRuta: readonly FlujoPorRuta[],
  origenId: string
): number {
  let saliente = 0;
  let entrante = 0;

  for (const item of flujosPorRuta) {
    if (!item.activa) {
      continue;
    }
    if (item.origen === origenId) {
      saliente += item.flujo;
    }
    if (item.destino === origenId) {
      entrante += item.flujo;
    }
  }

  // Restamos el flujo que vuelve hacia el origen por si hay arcos entrantes a s en la red.
  return saliente - entrante;
}

/**
 * Ejecuta el algoritmo de Edmonds-Karp utilizando BFS sobre el grafo residual para seleccionar
 * en cada iteración un camino aumentante con la menor cantidad de arcos.
 *
 * @param red Red de distribución sobre la que se calcula el flujo máximo.
 * @returns Resultado completo con valor de flujo neto en el origen, flujos por ruta, pasos, corte mínimo y residual.
 */
export function resolverEdmondsKarp(
  red: RedDistribucion
): ResultadoFlujoMaximo {
  // 1. Partimos construyendo la red residual inicial solo con las rutas activas.
  const residual = construirGrafoResidual(red);
  const pasosAumento: PasoAumento[] = [];
  const existenExtremos =
    red.nodos.some((nodo) => nodo.id === red.origenId) &&
    red.nodos.some((nodo) => nodo.id === red.destinoId);

  if (existenExtremos && red.origenId !== red.destinoId) {
    let flujoAcumulado = 0;
    let iteracion = 1;

    // 2. Mientras BFS encuentre algún camino con capacidad disponible hacia t, empujamos su cuello de botella.
    while (true) {
      const caminoNodos = buscarCaminoAumentanteBfs(
        residual,
        red.origenId,
        red.destinoId
      );
      if (caminoNodos === null || caminoNodos.length < 2) {
        // Si la red está desconectada o ya se saturó el corte, salimos sin error (flujo acumulado actual).
        break;
      }

      const cuelloBotella = calcularCuelloBotella(residual, caminoNodos);
      if (cuelloBotella <= 0) {
        break;
      }

      aplicarAumentoEnResidual(residual, caminoNodos, cuelloBotella);
      flujoAcumulado += cuelloBotella;
      pasosAumento.push({
        iteracion,
        caminoNodos,
        cuelloBotella,
        flujoAcumulado,
      });
      iteracion += 1;
    }
  }

  // 3. Con la red residual final obtenemos los flujos por arco, el flujo neto en s, el corte mínimo y los residuales.
  const flujosPorRuta = calcularFlujosPorRuta(red, residual);
  const valorFlujoMaximo = calcularFlujoNetoOrigen(flujosPorRuta, red.origenId);
  const corteMinimo = calcularCorteMinimo(red, residual);
  const aristasResiduales = extraerAristasResidualesActivas(residual, red);

  return {
    estrategia: 'edmonds-karp',
    nombreEstrategia: NOMBRE_ESTRATEGIA_EDMONDS_KARP,
    origenId: red.origenId,
    destinoId: red.destinoId,
    valorFlujoMaximo,
    flujosPorRuta,
    pasosAumento,
    corteMinimo,
    aristasResiduales,
  };
}

/** Instancia del resolvedor de flujo máximo basada en Edmonds-Karp (BFS). */
export const resolvedorEdmondsKarp: ResolvedorFlujoMaximo = {
  id: 'edmonds-karp',
  nombre: NOMBRE_ESTRATEGIA_EDMONDS_KARP,
  resolver: resolverEdmondsKarp,
};
