import type {
  Laberinto,
  PasilloDirigido,
  ResultadoCaminoMinimo,
} from './tipos';

interface EstadoExploracionDfs {
  readonly nodo: string;
  readonly padre: string | null;
  readonly pasilloId: string | null;
}

interface RegistroPredecesor {
  readonly nodoAnterior: string;
  readonly pasilloId: string;
}

function construirMensajeSinCamino(entradaId: string, salidaId: string): string {
  return `No existe un camino dirigido activo desde ${entradaId} hasta ${salidaId}.`;
}

function reconstruirCamino(
  predecesores: ReadonlyMap<string, RegistroPredecesor>,
  entradaId: string,
  salidaId: string
): { readonly nodos: readonly string[]; readonly pasilloIds: readonly string[] } {
  // Seguimos los predecesores hacia atrás desde la salida y luego invertimos el recorrido.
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
 * Busca un camino dirigido simple desde la entrada hasta la salida mediante búsqueda
 * en profundidad (DFS) iterativa con pila sobre pasillos activos.
 * Se usa para comparar y mostrar por qué DFS no garantiza longitud mínima en pasillos.
 *
 * @param laberinto Laberinto dirigido a explorar.
 * @returns Resultado con un camino dirigido simple encontrado o un mensaje indicando que no existe.
 */
export function buscarCaminoDfs(laberinto: Laberinto): ResultadoCaminoMinimo {
  const { entradaId, salidaId } = laberinto;
  const espaciosValidos = new Set(laberinto.espacios.map((espacio) => espacio.id));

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

  // 1. Construimos el grafo dirigido solo con los pasillos activos.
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

  // 2. DFS iterativa con pila explícita: avanza a fondo por la primera rama disponible.
  // A diferencia de BFS, no explora por capas de distancia, así que puede llegar a salidaId por un rodeo largo.
  const visitados = new Set<string>();
  const predecesores = new Map<string, RegistroPredecesor>();
  const pila: EstadoExploracionDfs[] = [
    { nodo: entradaId, padre: null, pasilloId: null },
  ];

  while (pila.length > 0) {
    const actual = pila.pop();
    // Marcamos al desapilar (no al apilar) porque un nodo puede entrar en la pila desde varias ramas pendientes.
    if (actual === undefined || visitados.has(actual.nodo)) {
      continue;
    }

    visitados.add(actual.nodo);
    if (actual.padre !== null && actual.pasilloId !== null) {
      predecesores.set(actual.nodo, {
        nodoAnterior: actual.padre,
        pasilloId: actual.pasilloId,
      });
    }

    if (actual.nodo === salidaId) {
      const { nodos, pasilloIds } = reconstruirCamino(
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

    const pasillosSalientes = adyacencia.get(actual.nodo) ?? [];
    // Se apilan en orden inverso para visitar primero el primer pasillo saliente, igual que una DFS recursiva.
    for (let i = pasillosSalientes.length - 1; i >= 0; i -= 1) {
      const pasillo = pasillosSalientes[i];
      if (!visitados.has(pasillo.destino)) {
        pila.push({
          nodo: pasillo.destino,
          padre: actual.nodo,
          pasilloId: pasillo.id,
        });
      }
    }
  }

  return {
    existe: false,
    mensaje: construirMensajeSinCamino(entradaId, salidaId),
  };
}
