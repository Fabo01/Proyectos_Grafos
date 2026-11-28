import type { ResolvedorCaminoMinimo } from './interfacesResolvedores';
import type {
  Laberinto,
  PasilloDirigido,
  ResultadoCaminoMinimo,
} from './tipos';

interface RegistroPredecesor {
  readonly nodoAnterior: string;
  readonly pasilloId: string;
}

function construirMensajeSinCamino(entradaId: string, salidaId: string): string {
  return `No existe un camino dirigido activo desde ${entradaId} hasta ${salidaId}.`;
}

function reconstruirCaminoDesdePredecesores(
  predecesores: ReadonlyMap<string, RegistroPredecesor>,
  entradaId: string,
  salidaId: string
): { readonly nodos: readonly string[]; readonly pasilloIds: readonly string[] } {
  // Seguimos los predecesores hacia atrás desde la salida hasta la entrada y luego invertimos ambos arreglos.
  const nodos: string[] = [salidaId];
  const pasilloIds: string[] = [];
  let cursor = salidaId;

  while (cursor !== entradaId) {
    const paso = predecesores.get(cursor);
    if (paso === undefined) {
      break;
    }
    pasilloIds.push(paso.pasilloId);
    nodos.push(paso.nodoAnterior);
    cursor = paso.nodoAnterior;
  }

  nodos.reverse();
  pasilloIds.reverse();

  return { nodos, pasilloIds };
}

/**
 * Busca un camino dirigido con la menor cantidad de pasillos desde la entrada
 * hasta la salida mediante búsqueda en anchura (BFS) sobre pasillos activos.
 *
 * @param laberinto Laberinto dirigido a analizar.
 * @returns Resultado con el camino mínimo encontrado o un mensaje indicando que no existe.
 */
export function buscarCaminoMinimoBfs(
  laberinto: Laberinto
): ResultadoCaminoMinimo {
  const { entradaId, salidaId } = laberinto;
  const espaciosValidos = new Set(laberinto.espacios.map((espacio) => espacio.id));

  // Si falta s o t, o si ambos coinciden, no existe un recorrido dirigido válido.
  if (
    !espaciosValidos.has(entradaId) ||
    !espaciosValidos.has(salidaId) ||
    entradaId === salidaId
  ) {
    return {
      existe: false,
      mensaje: construirMensajeSinCamino(entradaId, salidaId),
    };
  }

  // 1. Armamos la lista de adyacencia considerando únicamente pasillos activos y válidos.
  const adyacencia = new Map<string, PasilloDirigido[]>();
  for (const id of espaciosValidos) {
    adyacencia.set(id, []);
  }

  for (const pasillo of laberinto.pasillos) {
    if (
      !pasillo.activo ||
      !espaciosValidos.has(pasillo.origen) ||
      !espaciosValidos.has(pasillo.destino) ||
      pasillo.origen === pasillo.destino
    ) {
      continue;
    }
    adyacencia.get(pasillo.origen)?.push(pasillo);
  }

  // 2. Exploramos por niveles desde la entrada usando cola con índice incremental (sin shift()).
  // Como todos los pasillos pesan 1, BFS visita primero todos los espacios a distancia d antes de pasar a d + 1,
  // por lo que la primera vez que aparece salidaId garantiza la longitud mínima d_G(s, t).
  const visitados = new Set<string>([entradaId]);
  const predecesores = new Map<string, RegistroPredecesor>();
  const cola: string[] = [entradaId];
  let indiceLectura = 0;

  while (indiceLectura < cola.length) {
    const actual = cola[indiceLectura];
    indiceLectura += 1;

    if (actual === salidaId) {
      const { nodos, pasilloIds } = reconstruirCaminoDesdePredecesores(
        predecesores,
        entradaId,
        salidaId
      );
      return {
        existe: true,
        longitud: pasilloIds.length,
        nodos,
        pasilloIds,
      };
    }

    const pasillosSalientes = adyacencia.get(actual) ?? [];
    for (const pasillo of pasillosSalientes) {
      // Marcamos como visitado al encolar para no meter el mismo espacio varias veces desde distintos vecinos.
      if (!visitados.has(pasillo.destino)) {
        visitados.add(pasillo.destino);
        predecesores.set(pasillo.destino, {
          nodoAnterior: actual,
          pasilloId: pasillo.id,
        });
        cola.push(pasillo.destino);
      }
    }
  }

  // 3. Si la cola se vacía sin alcanzar la salida, devolvemos el caso discriminado sin longitud numérica.
  return {
    existe: false,
    mensaje: construirMensajeSinCamino(entradaId, salidaId),
  };
}

/**
 * Resolvedor estándar de camino mínimo basado en búsqueda en anchura (BFS).
 */
export const resolvedorCaminoMinimoBfs: ResolvedorCaminoMinimo = {
  nombre: 'Búsqueda en anchura (BFS)',
  buscar: buscarCaminoMinimoBfs,
};
