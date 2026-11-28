import { useState } from 'react';
import type { ResultadoSimulacionRed } from '../../dominio/tipos';

/** Propiedades recibidas por el panel de verificación matemática del flujo máximo. */
export interface PropsPanelVerificacion {
  readonly resultado: ResultadoSimulacionRed;
  readonly pendienteRecalculo: boolean;
}

interface ChequeoVerificacionVista {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly cumple: boolean;
}

/**
 * Muestra el resultado de las 5 comprobaciones matemáticas de la simulación:
 * cotas de capacidad, conservación en vértices intermedios, flujo neto en extremos,
 * partición `(S, T)` válida y teorema flujo máximo–corte mínimo.
 *
 * @param props Resultado de simulación actual y bandera de recálculo pendiente.
 * @returns Panel con el estado general, los 5 chequeos y la tabla de balance por nodo.
 */
export function PanelVerificacion({
  resultado,
  pendienteRecalculo,
}: PropsPanelVerificacion) {
  const [mostrarBalanceNodos, setMostrarBalanceNodos] = useState(true);
  const { flujo, verificacion } = resultado;

  const chequeos: readonly ChequeoVerificacionVista[] = [
    {
      id: 'cumpleCapacidades',
      titulo: 'Cotas de capacidad (cumpleCapacidades)',
      descripcion:
        '0 ≤ x(u, v) ≤ c(u, v) en toda ruta activa y flujo nulo en rutas desactivadas.',
      cumple: verificacion.cumpleCapacidades,
    },
    {
      id: 'cumpleConservacion',
      titulo: 'Conservación de flujo (cumpleConservacion)',
      descripcion:
        'Flujo entrante igual al saliente en cada vértice intermedio v ∈ V \\ {s, t}.',
      cumple: verificacion.cumpleConservacion,
    },
    {
      id: 'coincideValorOrigen',
      titulo: 'Consistencia de extremos (coincideValorOrigen)',
      descripcion:
        'Flujo neto saliente del origen y entrante al destino coinciden con |x|.',
      cumple: verificacion.coincideValorOrigen,
    },
    {
      id: 'particionValida',
      titulo: 'Partición válida del corte (particionValida)',
      descripcion:
        'Extremo origen en S, destino en T, S ∩ T = ∅ y S ∪ T = V.',
      cumple: verificacion.particionValida,
    },
    {
      id: 'coincideFlujoYCorte',
      titulo: 'Teorema Flujo Máximo–Corte Mínimo (coincideFlujoYCorte)',
      descripcion: `El flujo máximo |x| (${flujo.valorFlujoMaximo}) coincide con c(S, T) (${flujo.corteMinimo.capacidadCorte}).`,
      cumple: verificacion.coincideFlujoYCorte,
    },
  ];

  return (
    <section
      aria-labelledby="titulo-panel-verificacion"
      className="space-y-4 p-4 sm:p-5"
    >
      {/* Encabezado compacto */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2
            id="titulo-panel-verificacion"
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Verificación matemática independiente
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Auditoría automática de invariantes de flujo y del corte mínimo.
          </p>
        </div>

        {pendienteRecalculo ? (
          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
            Último cálculo
          </span>
        ) : null}
      </div>

      {/* Estado global */}
      {verificacion.todoValido ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-500/10 dark:text-emerald-200"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-300">
              Verificación matemática aprobada
            </p>
            <p className="mt-0.5 text-xs text-emerald-900 dark:text-emerald-200/90">
              Las 5 comprobaciones formales se cumplen sin discrepancias.
            </p>
          </div>
        </div>
      ) : (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-rose-950 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-400"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-rose-950 dark:text-rose-300">
              Alerta: verificación matemática fallida
            </p>
            <p className="mt-0.5 text-xs text-rose-900 dark:text-rose-200/90">
              Al menos una propiedad del flujo máximo o corte mínimo no se
              cumple. Revisa el detalle inferior.
            </p>
          </div>
        </div>
      )}

      {/* Flujo neto en origen y destino */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800/60">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Flujo neto en origen ({flujo.origenId})
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-sky-300">
            {verificacion.flujoNetoOrigen} pq/h
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800/60">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Flujo neto en destino ({flujo.destinoId})
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-emerald-300">
            {verificacion.flujoNetoDestino} pq/h
          </p>
        </div>
      </div>

      {/* 5 chequeos matemáticos */}
      <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {chequeos.map((chequeo, indice) => {
          const esUltimo = indice === chequeos.length - 1;
          return (
            <li
              key={chequeo.id}
              className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 ${
                esUltimo ? 'md:col-span-2' : ''
              } ${
                chequeo.cumple
                  ? 'border-slate-200 bg-slate-50/50 dark:border-slate-700/80 dark:bg-slate-800/60'
                  : 'border-rose-300 bg-rose-50/70 dark:border-rose-500/40 dark:bg-rose-500/10'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {chequeo.titulo}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                  {chequeo.descripcion}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                  chequeo.cumple
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-rose-300 bg-rose-100 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                }`}
              >
                {chequeo.cumple ? 'Cumple' : 'Falla'}
              </span>
            </li>
          );
        })}
      </ul>

      {verificacion.violacionesCapacidad.length > 0 ? (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          <p className="font-semibold text-rose-950 dark:text-rose-300">
            Violaciones de capacidad detectadas:
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
            {verificacion.violacionesCapacidad.map((mensaje, indice) => (
              <li key={`${indice}-${mensaje}`}>{mensaje}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Tabla desplegable de balance de conservación por vértice intermedio */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          aria-expanded={mostrarBalanceNodos}
          onClick={() => setMostrarBalanceNodos((anterior) => !anterior)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-500 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <span>
            Balance de conservación en nodos intermedios (
            {verificacion.detalleConservacion.length})
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
            {mostrarBalanceNodos ? 'Ocultar' : 'Mostrar'}
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`h-4 w-4 transition-transform ${
                mostrarBalanceNodos ? 'rotate-180' : ''
              }`}
            >
              <path
                fillRule="evenodd"
                d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
        </button>

        {mostrarBalanceNodos ? (
          verificacion.detalleConservacion.length === 0 ? (
            <p className="border-t border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              No existen nodos intermedios en V \ {'{'}
              {flujo.origenId}, {flujo.destinoId}
              {'}'}.
            </p>
          ) : (
            <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
                <thead className="bg-slate-100/80 text-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
                  <tr>
                    <th scope="col" className="px-3.5 py-2 font-semibold">
                      Nodo
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2 text-right font-semibold"
                    >
                      Entrante
                    </th>
                    <th
                      scope="col"
                      className="px-3.5 py-2 text-right font-semibold"
                    >
                      Saliente
                    </th>
                    <th scope="col" className="px-3.5 py-2 font-semibold">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900/60">
                  {verificacion.detalleConservacion.map((detalle) => (
                    <tr
                      key={detalle.nodoId}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap px-3.5 py-2 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {detalle.nodoId}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {detalle.flujoEntrante}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {detalle.flujoSaliente}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            detalle.cumple
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                              : 'border-rose-300 bg-rose-100 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                          }`}
                        >
                          {detalle.cumple ? 'Equilibrado' : 'Desbalance'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </div>
    </section>
  );
}
