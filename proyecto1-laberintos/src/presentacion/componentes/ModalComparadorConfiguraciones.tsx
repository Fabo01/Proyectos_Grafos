import { useEffect } from 'react';
import type {
  IdEscenarioLaberinto,
  ResumenComparacionLaberinto,
} from '../../dominio/tipos';

/** Propiedades recibidas por el modal comparador de las 3 configuraciones del laberinto. */
export interface PropsModalComparadorConfiguraciones {
  readonly abierto: boolean;
  readonly filas: readonly ResumenComparacionLaberinto[];
  readonly escenarioActivoId: IdEscenarioLaberinto;
  readonly alCerrar: () => void;
  readonly alCargarEscenario: (id: IdEscenarioLaberinto) => void;
}

function formatearLongitudMinima(
  existeCamino: boolean,
  longitudMinimaTexto: string
): string {
  if (!existeCamino) {
    return 'Sin camino';
  }
  if (/^\d+$/.test(longitudMinimaTexto)) {
    const cantidad = Number.parseInt(longitudMinimaTexto, 10);
    return `${cantidad} ${cantidad === 1 ? 'pasillo' : 'pasillos'}`;
  }
  return longitudMinimaTexto;
}

/**
 * Diálogo modal accesible que compara en una tabla las tres configuraciones del estudio
 * (laberinto inicial, bloqueo crítico y expansión) manteniendo fijos los extremos `s` y `t`,
 * con botón para cargar cualquiera de ellas en el simulador.
 *
 * @param props Estado de visibilidad, filas comparativas, escenario activo y manejadores.
 * @returns Diálogo modal cuando `abierto` es `true`, o `null` si está cerrado.
 */
export function ModalComparadorConfiguraciones({
  abierto,
  filas,
  escenarioActivoId,
  alCerrar,
  alCargarEscenario,
}: PropsModalComparadorConfiguraciones) {
  useEffect(() => {
    if (!abierto) {
      return;
    }

    function manejarTeclaEscape(evento: globalThis.KeyboardEvent): void {
      if (evento.key === 'Escape') {
        alCerrar();
      }
    }

    window.addEventListener('keydown', manejarTeclaEscape);
    return () => {
      window.removeEventListener('keydown', manejarTeclaEscape);
    };
  }, [abierto, alCerrar]);

  if (!abierto) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-comparador-laberinto"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) {
          alCerrar();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-6"
    >
      <div className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Encabezado del diálogo */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/90 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/95">
          <div>
            <h2
              id="titulo-modal-comparador-laberinto"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Comparación de las 3 configuraciones del laberinto
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Contraste estructural y algorítmico manteniendo fijos los mismos
              extremos de entrada (
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                s
              </span>
              ) y salida (
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                t
              </span>
              ) en las tres configuraciones del estudio.
            </p>
          </div>

          <button
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar comparador"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-slate-100"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>

        {/* Tabla comparativa */}
        <div className="flex-1 overflow-auto p-5">
          {filas.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              No hay configuraciones comparativas disponibles para mostrar.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                <thead className="bg-slate-100/90 text-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
                  <tr>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Configuración
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center font-semibold"
                    >
                      Espacios
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center font-semibold"
                    >
                      Pasillos (act. / bloq.)
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center font-semibold"
                    >
                      Camino s → t
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-right font-semibold"
                    >
                      Longitud mínima d<sub>G</sub>(s, t)
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center font-semibold"
                    >
                      Rutas disjuntas (k*)
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-center font-semibold"
                    >
                      Corte mínimo (|C|)
                    </th>
                    <th scope="col" className="px-3.5 py-2.5 font-semibold">
                      Pasillos del corte C
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2.5 text-right font-semibold"
                    >
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900/60">
                  {filas.map((fila) => {
                    const esActiva = fila.escenarioId === escenarioActivoId;
                    const longitudFormateada = formatearLongitudMinima(
                      fila.existeCamino,
                      fila.longitudMinimaTexto
                    );

                    return (
                      <tr
                        key={fila.escenarioId}
                        className={`transition-colors ${
                          esActiva
                            ? 'bg-sky-50/60 hover:bg-sky-50 dark:bg-sky-500/10 dark:hover:bg-sky-500/15'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="px-3.5 py-3 align-top">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {fila.nombre}
                          </div>
                          {esActiva ? (
                            <span className="mt-1 inline-flex items-center rounded-full border border-sky-200 bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300">
                              Activa en simulador
                            </span>
                          ) : null}
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-center align-top font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                          {fila.cantidadEspacios}
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-center align-top font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {fila.pasillosActivos}
                          </span>{' '}
                          /{' '}
                          <span
                            className={
                              fila.pasillosBloqueados > 0
                                ? 'font-semibold text-amber-700 dark:text-amber-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            {fila.pasillosBloqueados}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-center align-top">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              fila.existeCamino
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                                : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300'
                            }`}
                          >
                            {fila.existeCamino ? 'Existe' : 'Sin camino'}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-right align-top font-mono text-sm font-bold tabular-nums text-amber-800 dark:text-amber-300">
                          {fila.existeCamino ? (
                            longitudFormateada
                          ) : (
                            <span className="text-xs font-semibold text-rose-900 dark:text-rose-300">
                              Sin camino
                            </span>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-center align-top font-mono text-sm font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                          {fila.cantidadCaminosDisjuntos}
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-center align-top font-mono text-sm font-bold tabular-nums text-rose-800 dark:text-rose-300">
                          {fila.cardinalidadCorteMinimo}
                        </td>

                        <td className="min-w-[200px] px-3.5 py-3 align-top">
                          {fila.pasillosCorteTexto.length === 0 ? (
                            <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              C = ∅
                            </span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {fila.pasillosCorteTexto.map((pasillo) => (
                                <span
                                  key={pasillo}
                                  className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300"
                                >
                                  {pasillo}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3.5 py-3 text-right align-top">
                          <button
                            type="button"
                            onClick={() => alCargarEscenario(fila.escenarioId)}
                            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                              esActiva
                                ? 'border border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25'
                                : 'bg-sky-600 text-white hover:bg-sky-700 dark:bg-sky-600 dark:text-white dark:hover:bg-sky-500'
                            }`}
                          >
                            Cargar en simulador
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pie del diálogo */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/90 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/95">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Todas las configuraciones conservan los mismos extremos{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              s
            </span>{' '}
            y{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              t
            </span>{' '}
            y verifican el Teorema de Menger (
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              k* = |C|
            </span>
            ).
          </p>
          <button
            type="button"
            onClick={alCerrar}
            className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
