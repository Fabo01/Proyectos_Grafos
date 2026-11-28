import type { GrafoResidualUnitario } from './grafoResidualUnitario';
import type {
  CorteMinimoPasillos,
  Laberinto,
  PasilloDirigido,
} from './tipos';

/**
 * Calcula el corte mínimo `(S, T)` en pasillos a partir del grafo residual final,
 * mediante BFS desde `entradaId` siguiendo únicamente aristas con capacidad residual positiva.
 * Cuando `flujoMaximo === 0`, retorna explícitamente `pasillosCorte: []` y `cardinalidad: 0`.
 *
 * @param laberinto Laberinto original con sus espacios y pasillos dirigidos.
 * @param residualFinal Grafo residual unitario obtenido al finalizar los aumentos de flujo.
 * @param flujoMaximo Valor del flujo máximo unitario alcanzado entre entrada y salida.
 * @returns Partición `(S, T)`, lista de pasillos del corte dirigido y su cardinalidad.
 */
export function calcularCorteMinimoPasillos(
  laberinto: Laberinto,
  residualFinal: GrafoResidualUnitario,
  flujoMaximo: number
): CorteMinimoPasillos {
  // 1. Recorremos con BFS desde la entrada por aristas con capacidad residual > 0:
  // los espacios alcanzables forman el conjunto S y el resto (incluida la salida) queda en T.
  const alcanzablesS = new Set<string>();
  const existeEntrada = laberinto.espacios.some(
    (espacio) => espacio.id === laberinto.entradaId
  );

  if (existeEntrada) {
    const cola: string[] = [laberinto.entradaId];
    alcanzablesS.add(laberinto.entradaId);
    // Índice incremental para extraer de la cola en O(1) sin desplazar el arreglo.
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

  // 2. Particionamos los espacios respetando el orden original del laberinto.
  const conjuntoS: string[] = [];
  const conjuntoT: string[] = [];
  for (const espacio of laberinto.espacios) {
    if (alcanzablesS.has(espacio.id)) {
      conjuntoS.push(espacio.id);
    } else {
      conjuntoT.push(espacio.id);
    }
  }

  // 3. Si flujoMaximo === 0 el laberinto ya está desconectado de s a t:
  // basta con bloquear C = [] (0 pasillos) para impedir llegar a la salida, manteniendo k* = |C| = 0.
  if (flujoMaximo === 0) {
    return {
      conjuntoS,
      conjuntoT,
      pasillosCorte: [],
      cardinalidad: 0,
    };
  }

  // 4. Cuando hay flujo positivo, el corte mínimo C son los pasillos activos que cruzan de S hacia T.
  // Los pasillos que vuelven de T hacia S no permiten avanzar hacia t, por eso quedan fuera del corte.
  const pasillosCorte: PasilloDirigido[] = [];
  for (const pasillo of laberinto.pasillos) {
    if (!pasillo.activo) {
      continue;
    }

    if (alcanzablesS.has(pasillo.origen) && !alcanzablesS.has(pasillo.destino)) {
      pasillosCorte.push(pasillo);
    }
  }

  return {
    conjuntoS,
    conjuntoT,
    pasillosCorte,
    cardinalidad: pasillosCorte.length,
  };
}
