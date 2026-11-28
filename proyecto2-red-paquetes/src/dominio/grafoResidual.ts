import type {
  AristaResidual,
  GrafoResidual,
  RedDistribucion,
} from './tipos';

/**
 * Construye el grafo residual inicial a partir de las rutas activas de la red.
 * Cada ruta activa `(u, v)` inicia con capacidad residual igual a su capacidad nominal,
 * mientras que su arco inverso `(v, u)` inicia con capacidad residual `0`.
 *
 * @param red Red de distribución base.
 * @returns Grafo residual con listas de adyacencia listas para ejecutar aumentos de flujo.
 */
export function construirGrafoResidual(red: RedDistribucion): GrafoResidual {
  const nodos: string[] = [];
  const adyacencia = new Map<string, Map<string, number>>();

  // Registramos primero todos los nodos para que incluso los desconectados aparezcan en la adyacencia.
  for (const nodo of red.nodos) {
    if (!adyacencia.has(nodo.id)) {
      nodos.push(nodo.id);
      adyacencia.set(nodo.id, new Map<string, number>());
    }
  }

  for (const ruta of red.rutas) {
    // Las rutas desactivadas o lazos no participan en la red de flujo.
    if (!ruta.activa || ruta.origen === ruta.destino) {
      continue;
    }

    let vecinosOrigen = adyacencia.get(ruta.origen);
    if (vecinosOrigen === undefined) {
      vecinosOrigen = new Map<string, number>();
      adyacencia.set(ruta.origen, vecinosOrigen);
      nodos.push(ruta.origen);
    }

    let vecinosDestino = adyacencia.get(ruta.destino);
    if (vecinosDestino === undefined) {
      vecinosDestino = new Map<string, number>();
      adyacencia.set(ruta.destino, vecinosDestino);
      nodos.push(ruta.destino);
    }

    // Como la red no tiene arcos antiparalelos, cada arco directo u -> v arranca con su capacidad
    // y su arco inverso v -> u parte en 0 (sin flujo que devolver todavía).
    vecinosOrigen.set(ruta.destino, ruta.capacidad);
    if (!vecinosDestino.has(ruta.origen)) {
      vecinosDestino.set(ruta.origen, 0);
    }
  }

  return { nodos, adyacencia };
}

/**
 * Obtiene la capacidad residual disponible para el arco dirigido `(origen, destino)`.
 *
 * @param grafo Grafo residual a consultar.
 * @param origen Identificador del nodo de partida.
 * @param destino Identificador del nodo de llegada.
 * @returns Capacidad residual del arco o `0` si el arco o alguno de sus nodos no existe.
 */
export function obtenerCapacidadResidual(
  grafo: GrafoResidual,
  origen: string,
  destino: string
): number {
  return grafo.adyacencia.get(origen)?.get(destino) ?? 0;
}

/**
 * Aplica un aumento de flujo igual al cuello de botella a lo largo de un camino aumentante,
 * restando capacidad en cada arco directo `(u, v)` y sumándola en su arco inverso `(v, u)`.
 *
 * @param grafo Grafo residual que se actualiza en sitio.
 * @param caminoNodos Secuencia ordenada de nodos desde el origen hasta el destino.
 * @param cuelloBotella Flujo adicional a empujar por el camino.
 * @returns Nada (modifica el grafo residual en su lugar).
 */
export function aplicarAumentoEnResidual(
  grafo: GrafoResidual,
  caminoNodos: readonly string[],
  cuelloBotella: number
): void {
  if (cuelloBotella <= 0 || caminoNodos.length < 2) {
    return;
  }

  for (let i = 0; i < caminoNodos.length - 1; i++) {
    const u = caminoNodos[i];
    const v = caminoNodos[i + 1];

    // Al empujar flujo de u a v, queda menos capacidad libre hacia adelante...
    let vecinosU = grafo.adyacencia.get(u);
    if (vecinosU === undefined) {
      vecinosU = new Map<string, number>();
      grafo.adyacencia.set(u, vecinosU);
    }
    vecinosU.set(v, (vecinosU.get(v) ?? 0) - cuelloBotella);

    // ...y se habilita la misma cantidad en sentido inverso (v -> u) para poder cancelar o redirigir flujo luego.
    let vecinosV = grafo.adyacencia.get(v);
    if (vecinosV === undefined) {
      vecinosV = new Map<string, number>();
      grafo.adyacencia.set(v, vecinosV);
    }
    vecinosV.set(u, (vecinosV.get(u) ?? 0) + cuelloBotella);
  }
}

/**
 * Extrae todas las aristas con capacidad residual estrictamente positiva,
 * indicando si corresponden a arcos inversos de retorno respecto a las rutas activas originales.
 *
 * @param grafo Grafo residual obtenido al finalizar el algoritmo.
 * @param red Red de distribución original para distinguir arcos directos de inversos.
 * @returns Lista de aristas residuales activas (`capacidadResidual > 0`).
 */
export function extraerAristasResidualesActivas(
  grafo: GrafoResidual,
  red: RedDistribucion
): AristaResidual[] {
  // Guardamos los pares (u, v) reales de la red para saber cuáles aristas residuales son de retorno.
  const rutasActivasOriginales = new Set<string>();
  for (const ruta of red.rutas) {
    if (ruta.activa) {
      rutasActivasOriginales.add(`${ruta.origen}\0${ruta.destino}`);
    }
  }

  const aristas: AristaResidual[] = [];
  for (const [origen, vecinos] of grafo.adyacencia) {
    for (const [destino, capacidadResidual] of vecinos) {
      if (capacidadResidual > 0) {
        const esDirecta = rutasActivasOriginales.has(`${origen}\0${destino}`);
        aristas.push({
          origen,
          destino,
          capacidadResidual,
          esInversa: !esDirecta,
        });
      }
    }
  }

  return aristas;
}
