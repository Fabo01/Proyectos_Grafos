import { obtenerEscenarioRedPorId } from '../datos/escenarios';
import { ejecutarSimulacionFlujo } from '../dominio/simulador';
import type {
  IdEscenarioRed,
  ResumenComparacionConfiguracion,
} from '../dominio/tipos';

const ESCENARIOS_COMPARADOS: readonly IdEscenarioRed[] = [
  'preset1-inicial',
  'preset2-disrupcion',
  'preset3-expansion',
];

/**
 * Ejecuta Edmonds-Karp sobre las tres configuraciones comparadas del estudio
 * (`preset1-inicial`, `preset2-disrupcion` y `preset3-expansion`) y arma un resumen
 * con flujo máximo, capacidad de corte, partición y diferencia respecto a la red inicial.
 *
 * @returns Arreglo ordenado con las métricas comparativas de las tres configuraciones.
 */
export function compararConfiguracionesRed(): readonly ResumenComparacionConfiguracion[] {
  // Simulamos las 3 configuraciones con Edmonds-Karp usando copias limpias de cada preset.
  const simulaciones = ESCENARIOS_COMPARADOS.map((escenarioId) => {
    const escenario = obtenerEscenarioRedPorId(escenarioId);
    const simulacion = ejecutarSimulacionFlujo(escenario.red, 'edmonds-karp');
    return { escenario, simulacion };
  });

  // Usamos el flujo inicial como base para calcular las diferencias (-4 y +5 pq/h).
  const flujoInicial =
    simulaciones[0]?.simulacion.flujo.valorFlujoMaximo ?? 0;

  return simulaciones.map(({ escenario, simulacion }) => {
    const { flujo } = simulacion;
    const rutasActivas = escenario.red.rutas.filter(
      (ruta) => ruta.activa
    ).length;
    const rutasDesactivadas = escenario.red.rutas.length - rutasActivas;

    return {
      escenarioId: escenario.id,
      nombre: escenario.nombre,
      cantidadNodos: escenario.red.nodos.length,
      rutasActivas,
      rutasDesactivadas,
      valorFlujoMaximo: flujo.valorFlujoMaximo,
      capacidadCorte: flujo.corteMinimo.capacidadCorte,
      iteracionesBfs: flujo.pasosAumento.length,
      conjuntoS: flujo.corteMinimo.conjuntoS,
      conjuntoT: flujo.corteMinimo.conjuntoT,
      arcosCorteTexto: flujo.corteMinimo.rutasCorte.map(
        (ruta) => `${ruta.origen} -> ${ruta.destino} (${ruta.capacidad})`
      ),
      diferenciaRespectoInicial: flujo.valorFlujoMaximo - flujoInicial,
    };
  });
}
