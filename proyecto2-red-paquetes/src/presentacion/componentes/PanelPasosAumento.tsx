import { useState } from 'react';
import type { PasoAumento } from '../../dominio/tipos';

/** Propiedades recibidas por el panel de pasos de aumento. */
export interface PropsPanelPasosAumento {
  readonly pasos: readonly PasoAumento[];
  readonly nombreEstrategia: string;
  readonly pendienteRecalculo: boolean;
}

/**
 * Muestra paso a paso los caminos aumentantes encontrados en la red residual,
 * indicando el cuello de botella Δ y el flujo acumulado en cada iteración.
 * Inicia expandido por defecto para mostrar la tabla apenas se abre la pestaña.
 *
 * @param props Lista de pasos de aumento, nombre de la estrategia y bandera de recálculo pendiente.
 * @returns Sección desplegable con la tabla de iteraciones o un aviso si no hay caminos activos.
 */
export function PanelPasosAumento({
  pasos,
  nombreEstrategia,
  pendienteRecalculo,
}: PropsPanelPasosAumento) {
  const [abierto, setAbierto] = useState(true);

  return (
    <section
      aria-labelledby="titulo-panel-pasos"
      className="space-y-4 p-4 sm:p-5"
    >
      {/* Encabezado del panel */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="titulo-panel-pasos"
              className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
            >
              Traza de caminos aumentantes
            </h2>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {nombreEstrategia}
            </span>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300">
              {pasos.length} {pasos.length === 1 ? 'iteración' : 'iteraciones'}
            </span>
            {pendienteRecalculo ? (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
                Último cálculo
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Secuencia paso a paso de caminos en la red residual, cuello de
            botella Δ y flujo acumulado.
          </p>
        </div>

        <button
          type="button"
          aria-expanded={abierto}
          onClick={() => setAbierto((anterior) => !anterior)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <span>{abierto ? 'Contraer' : 'Expandir'}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className={`h-4 w-4 text-slate-500 transition-transform dark:text-slate-400 ${
              abierto ? 'rotate-180' : ''
            }`}
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {abierto ? (
        pasos.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-xs text-slate-700 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              Sin caminos aumentantes activos (|x| = 0 pq/h)
            </p>
            <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">
              No existe ningún camino dirigido compuesto por rutas activas con
              capacidad positiva desde el nodo origen hasta el nodo destino. El
              flujo máximo resultante es{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                0 pq/h
              </span>
              .
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
              <thead className="bg-slate-100/80 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                <tr>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    #
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">
                    Camino aumentante
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold"
                  >
                    Cuello de botella Δ
                  </th>
                  <th
                    scope="col"
                    className="px-3.5 py-2.5 text-right font-semibold"
                  >
                    Flujo acumulado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900/60">
                {pasos.map((paso) => (
                  <tr
                    key={paso.iteracion}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="whitespace-nowrap px-3.5 py-2.5 font-mono font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                      {paso.iteracion}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {paso.caminoNodos.map((nodoId, indice) => (
                          <span
                            key={`${paso.iteracion}-${indice}-${nodoId}`}
                            className="inline-flex items-center gap-1"
                          >
                            {indice > 0 ? (
                              <span
                                aria-hidden="true"
                                className="text-slate-400 dark:text-slate-500"
                              >
                                →
                              </span>
                            ) : null}
                            <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                              {nodoId}
                            </span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                      +{paso.cuelloBotella} pq/h
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-sky-800 dark:text-sky-300">
                      {paso.flujoAcumulado} pq/h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : null}
    </section>
  );
}
