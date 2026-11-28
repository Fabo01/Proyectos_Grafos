import { buscarCaminoMinimoBfs } from './caminoMinimoBfs';
import type { CaminoDirigido, Laberinto } from './tipos';

/**
 * Calcula caminos dirigidos arista-disjuntos con un enfoque voraz: repite BFS mínimo
 * y descarta los pasillos usados en cada paso. No garantiza el máximo global y sirve
 * para demostrar el contraejemplo anti-greedy.
 *
 * @param laberinto Laberinto dirigido sobre el que se ejecuta la búsqueda voraz.
 * @returns Lista ordenada de caminos dirigidos encontrados antes de desconectar entrada y salida.
 */
export function calcularCaminosDisjuntosVoraz(
  laberinto: Laberinto
): readonly CaminoDirigido[] {
  // Guardamos los pasillos ya consumidos para no repetir arcos entre caminos.
  const pasillosEliminados = new Set<string>();
  const caminos: CaminoDirigido[] = [];

  // En cada iteración buscamos el camino más corto usando solo los pasillos que quedan libres.
  while (true) {
    // Al borrar directamente los pasillos usados sin crear arcos inversos (a diferencia de Edmonds-Karp),
    // este método voraz no puede "arrepentirse" ni redirigir decisiones previas; por eso falla en atajos trampa como a10.
    const laberintoResidualSinInversion: Laberinto = {
      ...laberinto,
      pasillos: laberinto.pasillos.filter(
        (pasillo) => pasillo.activo && !pasillosEliminados.has(pasillo.id)
      ),
    };

    const resultado = buscarCaminoMinimoBfs(laberintoResidualSinInversion);
    if (!resultado.existe) {
      break;
    }

    // Bloqueamos de forma definitiva todos los pasillos del camino elegido y seguimos buscando.
    for (const pasilloId of resultado.pasilloIds) {
      pasillosEliminados.add(pasilloId);
    }

    caminos.push({
      indice: caminos.length + 1,
      longitud: resultado.longitud,
      nodos: resultado.nodos,
      pasilloIds: resultado.pasilloIds,
    });
  }

  return caminos;
}
