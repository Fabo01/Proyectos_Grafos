import type {
  CorteMinimo,
  GrafoResidual,
  RedDistribucion,
  RutaTransporte,
} from './tipos';

/**
 * Calcula el corte mínimo `(S, T)` a partir del grafo residual final mediante BFS desde `origenId`,
 * siguiendo únicamente aristas con capacidad residual positiva.
 * Los arcos activos originales orientados de `T` hacia `S` se registran en `rutasInversasTS`
 * y no suman en `capacidadCorte`.
 *
 * @param red Red de distribución original.
 * @param residualFinal Grafo residual una vez que no existen más caminos aumentantes.
 * @returns Partición `(S, T)`, rutas del corte directo, rutas inversas `T -> S` y capacidad total del corte.
 */
export function calcularCorteMinimo(
  red: RedDistribucion,
  residualFinal: GrafoResidual
): CorteMinimo {
  // 1. Recorremos con BFS desde el origen por aristas con capacidad residual > 0:
  // todos los nodos alcanzables forman el lado S del corte mínimo (y el destino queda fuera, en T).
  const alcanzablesS = new Set<string>();
  const existeOrigen = red.nodos.some((nodo) => nodo.id === red.origenId);

  if (existeOrigen) {
    const cola: string[] = [red.origenId];
    alcanzablesS.add(red.origenId);
    // Índice incremental para evitar shift() en la cola BFS.
    let indice = 0;

    while (indice < cola.length) {
      const actual = cola[indice++];
      const vecinos = residualFinal.adyacencia.get(actual);
      if (vecinos === undefined) {
        continue;
      }

      for (const [vecino, capacidadResidual] of vecinos) {
        if (capacidadResidual > 0 && !alcanzablesS.has(vecino)) {
          alcanzablesS.add(vecino);
          cola.push(vecino);
        }
      }
    }
  }

  // 2. Separamos los nodos manteniendo el orden original de la red: alcanzables en S y el resto en T.
  const conjuntoS: string[] = [];
  const conjuntoT: string[] = [];
  for (const nodo of red.nodos) {
    if (alcanzablesS.has(nodo.id)) {
      conjuntoS.push(nodo.id);
    } else {
      conjuntoT.push(nodo.id);
    }
  }

  const rutasCorte: RutaTransporte[] = [];
  const rutasInversasTS: RutaTransporte[] = [];
  let capacidadCorte = 0;

  // 3. Clasificamos solo las rutas activas que cruzan entre S y T.
  for (const ruta of red.rutas) {
    if (!ruta.activa) {
      continue;
    }

    const origenEnS = alcanzablesS.has(ruta.origen);
    const destinoEnS = alcanzablesS.has(ruta.destino);

    if (origenEnS && !destinoEnS) {
      // Arco directo S -> T: está saturado y su capacidad sí se suma al corte c(S, T).
      rutasCorte.push(ruta);
      capacidadCorte += ruta.capacidad;
    } else if (!origenEnS && destinoEnS) {
      // Arco que cruza al revés (T -> S): por definición de corte s-t no se suma a c(S, T) y lleva flujo 0.
      rutasInversasTS.push(ruta);
    }
  }

  return {
    conjuntoS,
    conjuntoT,
    rutasCorte,
    rutasInversasTS,
    capacidadCorte,
  };
}
