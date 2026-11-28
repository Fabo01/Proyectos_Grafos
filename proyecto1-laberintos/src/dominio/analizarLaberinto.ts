import { resolvedorCaminoMinimoBfs } from './caminoMinimoBfs';
import { resolvedorCaminosDisjuntosUnitario } from './edmondsKarpUnitario';
import type { Laberinto, ResultadoAnalisisLaberinto } from './tipos';
import { verificarAnalisisLaberinto } from './verificador';

/**
 * Ejecuta el análisis completo de un laberinto dirigido: busca el camino más corto con BFS,
 * calcula la cantidad máxima de rutas arista-disjuntas junto con el corte mínimo de pasillos
 * y comprueba todas las propiedades mediante el verificador independiente.
 *
 * @param laberinto Laberinto dirigido a analizar.
 * @returns Resultado completo del análisis junto con el reporte de verificación.
 */
export function analizarLaberinto(
  laberinto: Laberinto
): ResultadoAnalisisLaberinto {
  // 1. Calculamos el camino más corto en pasillos mediante BFS.
  const caminoMinimo = resolvedorCaminoMinimoBfs.buscar(laberinto);
  // 2. Calculamos la cantidad máxima de rutas arista-disjuntas y el corte mínimo con flujo unitario.
  const { caminosDisjuntos, corteMinimo } =
    resolvedorCaminosDisjuntosUnitario.resolver(laberinto);

  const resultadoParcial: Omit<ResultadoAnalisisLaberinto, 'verificacion'> = {
    entradaId: laberinto.entradaId,
    salidaId: laberinto.salidaId,
    caminoMinimo,
    caminosDisjuntos,
    corteMinimo,
  };

  // 3. Comprobamos todo el análisis con el verificador independiente antes de devolverlo.
  const verificacion = verificarAnalisisLaberinto(laberinto, resultadoParcial);

  return {
    ...resultadoParcial,
    verificacion,
  };
}
