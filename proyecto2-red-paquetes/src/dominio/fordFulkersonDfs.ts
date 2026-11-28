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

const NOMBRE_ESTRATEGIA_FORD_FULKERSON_DFS = 'Ford-Fulkerson (DFS)';

function reconstruirCamino(
  padre: ReadonlyMap<string, string>,
  origenId: string,
  destinoId: string
): readonly string[] {
  // Recorremos los predecesores hacia atrás desde el destino y luego invertimos para tener el orden s -> t.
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

function buscarCaminoAumentanteDfs(
  grafo: GrafoResidual,
  origenId: string,
  destinoId: string
): readonly string[] | null {
  if (origenId === destinoId) {
    return null;
  }

  const padre = new Map<string, string>();
  const visitados = new Set<string>([origenId]);
  // Usamos una pila explícita en vez de recursión para explorar en profundidad de forma iterativa.
  const pila: string[] = [origenId];

  while (pila.length > 0) {
    const actual = pila.pop();
    if (actual === undefined) {
      break;
    }
    if (actual === destinoId) {
      return reconstruirCamino(padre, origenId, destinoId);
    }

    const vecinos = grafo.adyacencia.get(actual);
    if (vecinos === undefined) {
      continue;
    }

    // A diferencia de BFS, DFS no garantiza el camino más corto en arcos y puede requerir más iteraciones o cancelaciones.
    for (const [vecino, capacidadResidual] of vecinos) {
      if (capacidadResidual > 0 && !visitados.has(vecino)) {
        visitados.add(vecino);
        padre.set(vecino, actual);
        pila.push(vecino);
      }
    }
  }

  return null;
}

function calcularCuelloBotella(
  grafo: GrafoResidual,
  caminoNodos: readonly string[]
): number {
  // Tomamos la menor capacidad residual del camino encontrado; ese es el tope que podemos empujar en este paso.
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

    // Con c(u, v) - residual(u, v) recuperamos el flujo neto real aunque DFS haya tenido que devolver flujo por arcos inversos.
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

  // Descontamos eventuales arcos con flujo entrando al origen para obtener la salida neta hacia el destino.
  return saliente - entrante;
}

/**
 * Ejecuta el método de Ford-Fulkerson utilizando una búsqueda en profundidad (DFS) iterativa
 * con pila sobre la red residual hasta agotar los caminos aumentantes.
 *
 * @param red Red de distribución sobre la que se calcula el flujo máximo.
 * @returns Resultado completo con valor de flujo neto en el origen, flujos por ruta, pasos, corte mínimo y residual.
 */
export function resolverFordFulkersonDfs(
  red: RedDistribucion
): ResultadoFlujoMaximo {
  // 1. Inicializamos la red residual con las rutas activas de la red.
  const residual = construirGrafoResidual(red);
  const pasosAumento: PasoAumento[] = [];
  const existenExtremos =
    red.nodos.some((nodo) => nodo.id === red.origenId) &&
    red.nodos.some((nodo) => nodo.id === red.destinoId);

  if (existenExtremos && red.origenId !== red.destinoId) {
    let flujoAcumulado = 0;
    let iteracion = 1;

    // 2. Iteramos buscando caminos aumentantes con DFS hasta que no exista ninguno desde s hasta t.
    while (true) {
      const caminoNodos = buscarCaminoAumentanteDfs(
        residual,
        red.origenId,
        red.destinoId
      );
      if (caminoNodos === null || caminoNodos.length < 2) {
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

  // 3. Derivamos los flujos definitivos, el valor máximo, el corte mínimo y las aristas residuales restantes.
  const flujosPorRuta = calcularFlujosPorRuta(red, residual);
  const valorFlujoMaximo = calcularFlujoNetoOrigen(flujosPorRuta, red.origenId);
  const corteMinimo = calcularCorteMinimo(red, residual);
  const aristasResiduales = extraerAristasResidualesActivas(residual, red);

  return {
    estrategia: 'ford-fulkerson-dfs',
    nombreEstrategia: NOMBRE_ESTRATEGIA_FORD_FULKERSON_DFS,
    origenId: red.origenId,
    destinoId: red.destinoId,
    valorFlujoMaximo,
    flujosPorRuta,
    pasosAumento,
    corteMinimo,
    aristasResiduales,
  };
}

/** Instancia del resolvedor de flujo máximo basada en Ford-Fulkerson (DFS). */
export const resolvedorFordFulkersonDfs: ResolvedorFlujoMaximo = {
  id: 'ford-fulkerson-dfs',
  nombre: NOMBRE_ESTRATEGIA_FORD_FULKERSON_DFS,
  resolver: resolverFordFulkersonDfs,
};
