import type {
  CorteMinimoPasillos,
  Laberinto,
  ResultadoCaminoMinimo,
  ResultadoCaminosDisjuntos,
} from './tipos';

/**
 * Interfaz común para los resolvedores de camino mínimo entre entrada y salida.
 */
export interface ResolvedorCaminoMinimo {
  readonly nombre: string;

  /**
   * Busca un camino dirigido de longitud mínima desde la entrada hasta la salida del laberinto.
   *
   * @param laberinto Laberinto sobre el que se ejecuta la búsqueda.
   * @returns Resultado con el camino encontrado o un mensaje indicando que no existe.
   */
  buscar(laberinto: Laberinto): ResultadoCaminoMinimo;
}

/**
 * Interfaz común para los resolvedores de caminos arista-disjuntos y corte mínimo de pasillos.
 */
export interface ResolvedorCaminosDisjuntos {
  readonly nombre: string;

  /**
   * Calcula la cantidad máxima de caminos dirigidos arista-disjuntos y el corte mínimo asociado.
   *
   * @param laberinto Laberinto sobre el que se resuelve el flujo unitario y el corte mínimo.
   * @returns Objeto con los caminos disjuntos encontrados y el corte mínimo de pasillos.
   */
  resolver(laberinto: Laberinto): {
    caminosDisjuntos: ResultadoCaminosDisjuntos;
    corteMinimo: CorteMinimoPasillos;
  };
}
