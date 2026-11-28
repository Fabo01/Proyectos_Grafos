import { obtenerEscenarioLaberintoPorId } from '../datos/escenarios';
import { analizarLaberinto } from '../dominio/analizarLaberinto';
import type {
  IdEscenarioLaberinto,
  ResumenComparacionLaberinto,
} from '../dominio/tipos';

const ESCENARIOS_COMPARADOS: readonly IdEscenarioLaberinto[] = [
  'preset1-inicial',
  'preset2-bloqueo',
  'preset3-expansion',
];

/**
 * Ejecuta el analizador de laberintos sobre las tres configuraciones comparadas
 * (`preset1-inicial`, `preset2-bloqueo` y `preset3-expansion`) y resume sus métricas
 * de distancia mínima, rutas disjuntas y corte mínimo para mostrarlas en la tabla comparativa.
 *
 * @returns Arreglo ordenado con el resumen de cada configuración.
 */
export function compararConfiguracionesLaberinto(): readonly ResumenComparacionLaberinto[] {
  // Analizamos las 3 configuraciones oficiales sobre copias limpias de sus presets para compararlas lado a lado.
  return ESCENARIOS_COMPARADOS.map((escenarioId) => {
    const escenario = obtenerEscenarioLaberintoPorId(escenarioId);
    const analisis = analizarLaberinto(escenario.laberinto);
    const pasillosActivos = escenario.laberinto.pasillos.filter(
      (pasillo) => pasillo.activo
    ).length;
    const pasillosBloqueados =
      escenario.laberinto.pasillos.length - pasillosActivos;

    // Respetamos el tipo discriminado: solo mostramos longitud numérica cuando existe camino activo.
    const existeCamino = analisis.caminoMinimo.existe;
    const longitudMinimaTexto = analisis.caminoMinimo.existe
      ? String(analisis.caminoMinimo.longitud)
      : 'Sin camino';

    return {
      escenarioId: escenario.id,
      nombre: escenario.nombre,
      cantidadEspacios: escenario.laberinto.espacios.length,
      pasillosActivos,
      pasillosBloqueados,
      existeCamino,
      longitudMinimaTexto,
      cantidadCaminosDisjuntos: analisis.caminosDisjuntos.cantidadMaxima,
      cardinalidadCorteMinimo: analisis.corteMinimo.cardinalidad,
      pasillosCorteTexto: analisis.corteMinimo.pasillosCorte.map(
        (pasillo) => `${pasillo.origen} -> ${pasillo.destino} (${pasillo.id})`
      ),
    };
  });
}
