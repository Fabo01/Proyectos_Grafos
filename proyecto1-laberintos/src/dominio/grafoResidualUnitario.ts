import type { Laberinto } from './tipos';

/** Representa el grafo residual unitario mediante nodos y listas de adyacencia con capacidad residual. */
export interface GrafoResidualUnitario {
  readonly nodos: readonly string[];
  readonly adyacencia: Map<string, Map<string, number>>;
}

/**
 * Construye el grafo residual unitario inicial a partir de los pasillos activos del laberinto.
 * Cada pasillo dirigido activo `(u, v)` inicia con capacidad residual directa `1`
 * y su arco inverso `(v, u)` inicia con capacidad residual `0`.
 *
 * @param laberinto Laberinto base con sus espacios y pasillos dirigidos.
 * @returns Grafo residual unitario listo para ejecutar aumentos de flujo mediante BFS.
 */
export function construirGrafoResidualUnitario(
  laberinto: Laberinto
): GrafoResidualUnitario {
  const nodos: string[] = [];
  const adyacencia = new Map<string, Map<string, number>>();

  // Registramos primero todos los espacios para que incluso los desconectados queden en el mapa.
  for (const espacio of laberinto.espacios) {
    if (!adyacencia.has(espacio.id)) {
      nodos.push(espacio.id);
      adyacencia.set(espacio.id, new Map<string, number>());
    }
  }

  for (const pasillo of laberinto.pasillos) {
    // Los pasillos bloqueados o lazos no pueden transportar flujo.
    if (!pasillo.activo || pasillo.origen === pasillo.destino) {
      continue;
    }

    let vecinosOrigen = adyacencia.get(pasillo.origen);
    if (vecinosOrigen === undefined) {
      vecinosOrigen = new Map<string, number>();
      adyacencia.set(pasillo.origen, vecinosOrigen);
      nodos.push(pasillo.origen);
    }

    let vecinosDestino = adyacencia.get(pasillo.destino);
    if (vecinosDestino === undefined) {
      vecinosDestino = new Map<string, number>();
      adyacencia.set(pasillo.destino, vecinosDestino);
      nodos.push(pasillo.destino);
    }

    // Cada pasillo activo vale capacidad 1 (a lo más una ruta disjunta puede cruzarlo)
    // y su arco inverso parte en 0 porque todavía no hay flujo que devolver.
    vecinosOrigen.set(pasillo.destino, 1);
    if (!vecinosDestino.has(pasillo.origen)) {
      vecinosDestino.set(pasillo.origen, 0);
    }
  }

  return { nodos, adyacencia };
}

/**
 * Aplica un aumento de `1` unidad de flujo a lo largo de un camino aumentante,
 * restando `1` en cada arco `(u, v)` del camino y sumando `1` en su arco inverso `(v, u)`.
 *
 * @param grafo Grafo residual unitario que se modifica en el lugar.
 * @param caminoNodos Secuencia ordenada de identificadores de espacios desde la entrada hasta la salida.
 * @returns Nada (`void`); actualiza las capacidades residuales directamente sobre `grafo`.
 */
export function aplicarAumentoUnitario(
  grafo: GrafoResidualUnitario,
  caminoNodos: readonly string[]
): void {
  if (caminoNodos.length < 2) {
    return;
  }

  for (let i = 0; i < caminoNodos.length - 1; i += 1) {
    const u = caminoNodos[i];
    const v = caminoNodos[i + 1];

    // Al usar el pasillo u -> v, su capacidad residual baja a 0 para que no vuelva a elegirse directamente...
    let vecinosU = grafo.adyacencia.get(u);
    if (vecinosU === undefined) {
      vecinosU = new Map<string, number>();
      grafo.adyacencia.set(u, vecinosU);
    }
    vecinosU.set(v, (vecinosU.get(v) ?? 0) - 1);

    // ...y abrimos el arco inverso v -> u en +1 para poder cancelar o redirigir ese paso en iteraciones futuras.
    let vecinosV = grafo.adyacencia.get(v);
    if (vecinosV === undefined) {
      vecinosV = new Map<string, number>();
      grafo.adyacencia.set(v, vecinosV);
    }
    vecinosV.set(u, (vecinosV.get(u) ?? 0) + 1);
  }
}
