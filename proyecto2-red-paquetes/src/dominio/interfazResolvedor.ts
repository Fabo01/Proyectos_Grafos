import type {
  EstrategiaFlujoMaximo,
  RedDistribucion,
  ResultadoFlujoMaximo,
} from './tipos';

/**
 * Interfaz común para los resolvedores de flujo máximo en la red de distribución.
 */
export interface ResolvedorFlujoMaximo {
  readonly id: EstrategiaFlujoMaximo;
  readonly nombre: string;

  /**
   * Resuelve el flujo máximo desde el origen hasta el destino de la red indicada.
   *
   * @param red Red de distribución sobre la que se ejecuta el algoritmo.
   * @returns Resultado completo con flujos por ruta, pasos de aumento, corte mínimo y red residual.
   */
  resolver(red: RedDistribucion): ResultadoFlujoMaximo;
}
