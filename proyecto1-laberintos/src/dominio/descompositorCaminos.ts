import type {
  CaminoDirigido,
  Laberinto,
  PasilloDirigido,
} from './tipos';

interface AristaConIndice {
  readonly indiceLista: number;
  readonly pasillo: PasilloDirigido;
}

interface PasoPadre {
  readonly nodoAnterior: string;
  readonly indiceLista: number;
  readonly pasilloId: string;
}

function buscarCaminoSimpleDisponible(
  adyacencia: ReadonlyMap<string, readonly AristaConIndice[]>,
  pasillosUsados: ReadonlySet<number>,
  entradaId: string,
  salidaId: string
): { readonly nodos: readonly string[]; readonly pasilloIds: readonly string[]; readonly indicesUsados: readonly number[] } | null {
  // Este conjunto visitados es LOCAL a un solo camino: evita dar vueltas en un ciclo interno,
  // pero no impide que otro camino distinto vuelva a pasar por el mismo espacio intermedio.
  const visitados = new Set<string>([entradaId]);
  const padre = new Map<string, PasoPadre>();
  const cola: string[] = [entradaId];
  let indiceCola = 0;

  while (indiceCola < cola.length) {
    const actual = cola[indiceCola++];
    if (actual === salidaId) {
      // Reconstruimos nodos, IDs de pasillos e índices consumidos desde la salida hacia atrás.
      const nodos: string[] = [salidaId];
      const pasilloIds: string[] = [];
      const indicesUsados: number[] = [];
      let cursor = salidaId;

      while (cursor !== entradaId) {
        const paso = padre.get(cursor);
        if (paso === undefined) {
          return null;
        }
        pasilloIds.push(paso.pasilloId);
        indicesUsados.push(paso.indiceLista);
        nodos.push(paso.nodoAnterior);
        cursor = paso.nodoAnterior;
      }

      nodos.reverse();
      pasilloIds.reverse();
      indicesUsados.reverse();
      return { nodos, pasilloIds, indicesUsados };
    }

    const salientes = adyacencia.get(actual);
    if (salientes === undefined) {
      continue;
    }

    for (const arista of salientes) {
      // Saltamos los pasillos ya asignados a caminos anteriores (pasillosUsados es global).
      if (pasillosUsados.has(arista.indiceLista)) {
        continue;
      }

      const destino = arista.pasillo.destino;
      if (!visitados.has(destino)) {
        visitados.add(destino);
        padre.set(destino, {
          nodoAnterior: actual,
          indiceLista: arista.indiceLista,
          pasilloId: arista.pasillo.id,
        });
        cola.push(destino);
      }
    }
  }

  return null;
}

/**
 * Descompone los pasillos que quedaron con flujo unitario en caminos dirigidos simples
 * desde `entradaId` hasta `salidaId`, sin compartir pasillos ni formar ciclos internos.
 * Permite que caminos distintos pasen por el mismo espacio intermedio si la topología lo requiere.
 *
 * @param laberinto Laberinto original del cual se toman `entradaId` y `salidaId`.
 * @param pasillosConFlujo Subconjunto de pasillos activos que transportan flujo `1`.
 * @param cantidadEsperada Cantidad máxima de caminos arista-disjuntos a extraer.
 * @returns Lista ordenada de caminos dirigidos simples numerados desde `1`.
 */
export function descomponerFlujoEnCaminos(
  laberinto: Laberinto,
  pasillosConFlujo: readonly PasilloDirigido[],
  cantidadEsperada: number
): readonly CaminoDirigido[] {
  if (
    cantidadEsperada <= 0 ||
    laberinto.entradaId === laberinto.salidaId ||
    pasillosConFlujo.length === 0
  ) {
    return [];
  }

  // 1. Armamos la adyacencia solo con los pasillos que llevan flujo 1 en el resultado de Edmonds-Karp.
  const adyacencia = new Map<string, AristaConIndice[]>();
  for (let i = 0; i < pasillosConFlujo.length; i += 1) {
    const pasillo = pasillosConFlujo[i];
    if (!pasillo.activo || pasillo.origen === pasillo.destino) {
      continue;
    }

    let lista = adyacencia.get(pasillo.origen);
    if (lista === undefined) {
      lista = [];
      adyacencia.set(pasillo.origen, lista);
    }
    lista.push({ indiceLista: i, pasillo });
  }

  // 2. pasillosUsados es GLOBAL entre todas las rutas para garantizar que sean arista-disjuntas,
  // mientras los espacios intermedios sí pueden compartirse si convergen en una intersección.
  const pasillosUsados = new Set<number>();
  const caminos: CaminoDirigido[] = [];

  for (let numero = 1; numero <= cantidadEsperada; numero += 1) {
    const caminoExtraido = buscarCaminoSimpleDisponible(
      adyacencia,
      pasillosUsados,
      laberinto.entradaId,
      laberinto.salidaId
    );
    if (caminoExtraido === null) {
      break;
    }

    for (const indiceUsado of caminoExtraido.indicesUsados) {
      pasillosUsados.add(indiceUsado);
    }

    caminos.push({
      indice: numero,
      longitud: caminoExtraido.pasilloIds.length,
      nodos: caminoExtraido.nodos,
      pasilloIds: caminoExtraido.pasilloIds,
    });
  }

  return caminos;
}
