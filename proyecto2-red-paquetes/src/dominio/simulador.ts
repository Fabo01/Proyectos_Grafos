import { resolvedorEdmondsKarp } from './edmondsKarp';
import { resolvedorFordFulkersonDfs } from './fordFulkersonDfs';
import type { ResolvedorFlujoMaximo } from './interfazResolvedor';
import type {
  EstrategiaFlujoMaximo,
  RedDistribucion,
  ResultadoSimulacionRed,
} from './tipos';
import { verificarResultadoFlujo } from './verificador';

/**
 * Devuelve el resolvedor de flujo máximo correspondiente a la estrategia elegida.
 *
 * @param estrategia Identificador del algoritmo de resolución (`'edmonds-karp'` o `'ford-fulkerson-dfs'`).
 * @returns Instancia del resolvedor que cumple con el contrato `ResolvedorFlujoMaximo`.
 */
export function obtenerResolvedorPorEstrategia(
  estrategia: EstrategiaFlujoMaximo
): ResolvedorFlujoMaximo {
  // Seleccionamos la implementación que cumple la interfaz común sin acoplar la app al algoritmo concreto.
  switch (estrategia) {
    case 'edmonds-karp':
      return resolvedorEdmondsKarp;
    case 'ford-fulkerson-dfs':
      return resolvedorFordFulkersonDfs;
    default: {
      const estrategiaDesconocida: never = estrategia;
      throw new Error(
        `Estrategia de flujo máximo no soportada: ${String(estrategiaDesconocida)}.`
      );
    }
  }
}

/**
 * Calcula el flujo máximo sobre una red y ejecuta la verificación matemática del resultado.
 *
 * @param red Red de distribución a simular.
 * @param estrategia Algoritmo de flujo máximo a emplear (por defecto `'edmonds-karp'`).
 * @returns Resultado del algoritmo junto con su reporte completo de verificación.
 */
export function ejecutarSimulacionFlujo(
  red: RedDistribucion,
  estrategia: EstrategiaFlujoMaximo = 'edmonds-karp'
): ResultadoSimulacionRed {
  const resolvedor = obtenerResolvedorPorEstrategia(estrategia);
  // Primero calculamos el flujo máximo y luego verificamos que cumpla todas las propiedades.
  const flujo = resolvedor.resolver(red);
  const verificacion = verificarResultadoFlujo(red, flujo);

  return {
    flujo,
    verificacion,
  };
}
