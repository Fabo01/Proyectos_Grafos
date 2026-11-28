import type { KeyboardEvent } from 'react';
import type { ResultadoSimulacionRed } from '../../dominio/tipos';

/** Propiedades recibidas por el panel de resultados del flujo máximo y corte mínimo. */
export interface PropsPanelResultadosFlujo {
  readonly resultado: ResultadoSimulacionRed;
  readonly pendienteRecalculo: boolean;
  readonly rutaSeleccionadaId: string | null;
  readonly alSeleccionarRuta: (rutaId: string | null) => void;
}

/**
 * Muestra el resumen del flujo máximo, los conjuntos S y T del corte mínimo,
 * las rutas que cruzan de S a T, la aclaración sobre arcos inversos `T -> S`
 * y la tabla interactiva de flujos por ruta.
 *
 * @param props Resultado de la simulación, estado de recálculo y selección de ruta.
 * @returns Panel con métricas de flujo, detalle del corte mínimo y tabla de rutas.
 */
export function PanelResultadosFlujo({
  resultado,
  pendienteRecalculo,
  rutaSeleccionadaId,
  alSeleccionarRuta,
}: PropsPanelResultadosFlujo) {
  const { flujo } = resultado;
  const { corteMinimo, flujosPorRuta, pasosAumento } = flujo;

  const rutasCorteIds = new Set(corteMinimo.rutasCorte.map((ruta) => ruta.id));
  const rutasInversasIds = new Set(
    corteMinimo.rutasInversasTS.map((ruta) => ruta.id)
  );

  const cantidadSaturadas = flujosPorRuta.filter(
    (item) => item.activa && item.saturada
  ).length;
  const cantidadInactivas = flujosPorRuta.filter((item) => !item.activa).length;
  const cantidadConHolgura =
    flujosPorRuta.length - cantidadSaturadas - cantidadInactivas;

  const sumaCorteTexto =
    corteMinimo.rutasCorte.length > 0
      ? `${corteMinimo.rutasCorte.map((ruta) => ruta.capacidad).join(' + ')} = ${corteMinimo.capacidadCorte} pq/h`
      : '0 pq/h';

  function manejarAlternarRuta(rutaId: string): void {
    alSeleccionarRuta(rutaSeleccionadaId === rutaId ? null : rutaId);
  }

  function manejarTeclaFila(
    evento: KeyboardEvent<HTMLTableRowElement>,
    rutaId: string
  ): void {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      manejarAlternarRuta(rutaId);
    }
  }

  return (
    <section
      aria-labelledby="titulo-panel-resultados"
      className="space-y-5 p-4 sm:p-5"
    >
      {/* Encabezado del panel */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2
            id="titulo-panel-resultados"
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Resultados de flujo máximo y corte mínimo
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Resumen cuantitativo entre el origen{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-sky-300">
              {flujo.origenId}
            </code>{' '}
            y el destino{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:bg-slate-800 dark:text-emerald-300">
              {flujo.destinoId}
            </code>
            .
          </p>
        </div>

        {pendienteRecalculo ? (
          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
            Último cálculo (pendiente recalcular)
          </span>
        ) : null}
      </div>

      {/* Métricas resumen */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-500/25 dark:bg-sky-500/10">
          <p className="text-xs font-medium text-sky-900 dark:text-sky-200">
            Flujo máximo |x|
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-sky-950 dark:text-sky-300">
            {flujo.valorFlujoMaximo}{' '}
            <span className="text-xs font-semibold text-sky-700 dark:text-sky-300/80">
              pq/h
            </span>
          </p>
          <p className="mt-1 text-[11px] text-sky-800/80 dark:text-slate-400">
            Flujo neto de {flujo.origenId} hacia {flujo.destinoId}
          </p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-500/25 dark:bg-rose-500/10">
          <p className="text-xs font-medium text-rose-900 dark:text-rose-200">
            Capacidad corte c(S, T)
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-rose-950 dark:text-rose-300">
            {corteMinimo.capacidadCorte}{' '}
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-300/80">
              pq/h
            </span>
          </p>
          <p className="mt-1 text-[11px] text-rose-800/80 dark:text-slate-400">
            {corteMinimo.rutasCorte.length}{' '}
            {corteMinimo.rutasCorte.length === 1
              ? 'arco en S → T'
              : 'arcos en S → T'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/60">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Estrategia aplicada
          </p>
          <p className="mt-1.5 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100">
            {flujo.nombreEstrategia}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Búsqueda sobre red residual
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/60">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Iteraciones
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pasosAumento.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {pasosAumento.length === 1
              ? 'camino aumentante aplicado'
              : 'caminos aumentantes aplicados'}
          </p>
        </div>
      </div>

      {/* Partición y detalle del corte mínimo (S, T) */}
      <div className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Partición del corte mínimo (S, T)
          </h3>
          <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300">
            c(S, T) = {sumaCorteTexto}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-sky-200 bg-white p-3 dark:border-sky-500/25 dark:bg-slate-900/70">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-900 dark:text-sky-300">
                Conjunto S (alcanzables en residual)
              </span>
              <span className="rounded-md bg-sky-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sky-900 dark:bg-sky-500/15 dark:text-sky-300">
                |S| = {corteMinimo.conjuntoS.length}
              </span>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              aria-label={`Conjunto S: ${corteMinimo.conjuntoS.join(', ')}`}
            >
              {corteMinimo.conjuntoS.map((nodoId) => {
                const esOrigen = nodoId === flujo.origenId;
                return (
                  <span
                    key={nodoId}
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                      esOrigen
                        ? 'border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-400/50 dark:bg-sky-500/25 dark:text-sky-200'
                        : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300'
                    }`}
                  >
                    {nodoId}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-500/25 dark:bg-slate-900/70">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                Conjunto T (lado destino)
              </span>
              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-amber-900 dark:bg-amber-500/15 dark:text-amber-300">
                |T| = {corteMinimo.conjuntoT.length}
              </span>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              aria-label={`Conjunto T: ${corteMinimo.conjuntoT.join(', ')}`}
            >
              {corteMinimo.conjuntoT.map((nodoId) => {
                const esDestino = nodoId === flujo.destinoId;
                return (
                  <span
                    key={nodoId}
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                      esDestino
                        ? 'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-400/50 dark:bg-amber-500/25 dark:text-amber-200'
                        : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
                    }`}
                  >
                    {nodoId}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            Arcos del corte directo (S → T):
          </p>
          {corteMinimo.rutasCorte.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300">
              No existen rutas activas dirigidas desde S hacia T; por lo tanto,{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                c(S, T) = 0 pq/h
              </span>
              .
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {corteMinimo.rutasCorte.map((ruta) => {
                const estaSeleccionada = rutaSeleccionadaId === ruta.id;
                return (
                  <button
                    key={ruta.id}
                    type="button"
                    onClick={() => manejarAlternarRuta(ruta.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                      estaSeleccionada
                        ? 'border-amber-500 bg-amber-100 text-amber-950 ring-1 ring-amber-400 dark:border-amber-400 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/50'
                        : 'border-rose-200 bg-rose-50 text-rose-950 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20'
                    }`}
                    title={`Seleccionar ruta ${ruta.id} en el simulador`}
                  >
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        estaSeleccionada
                          ? 'text-amber-800 dark:text-amber-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {ruta.id}
                    </span>
                    <span className="font-mono">
                      {ruta.origen} → {ruta.destino}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        estaSeleccionada
                          ? 'bg-white text-amber-950 dark:bg-slate-900/90 dark:text-amber-200'
                          : 'bg-white text-slate-900 dark:bg-slate-900/90 dark:text-rose-300'
                      }`}
                    >
                      {ruta.capacidad} pq/h
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {corteMinimo.rutasInversasTS.length > 0 ? (
          <div className="rounded-lg border border-violet-300 bg-violet-50 p-3.5 text-xs text-violet-950 dark:border-violet-500/35 dark:bg-violet-500/10 dark:text-violet-200">
            <p className="font-semibold text-violet-950 dark:text-violet-300">
              Nota sobre arcos en sentido inverso (T → S): no suman en c(S, T)
            </p>
            <p className="mt-1 leading-relaxed text-violet-900 dark:text-violet-200/90">
              Se detectaron{' '}
              <span className="font-semibold text-violet-950 dark:text-violet-100">
                {corteMinimo.rutasInversasTS.length}
              </span>{' '}
              {corteMinimo.rutasInversasTS.length === 1
                ? 'ruta activa orientada desde T hacia S'
                : 'rutas activas orientadas desde T hacia S'}
              :{' '}
              <span className="font-mono font-semibold text-violet-950 dark:text-violet-100">
                {corteMinimo.rutasInversasTS
                  .map(
                    (ruta) =>
                      `${ruta.id}: ${ruta.origen} → ${ruta.destino} (cap. ${ruta.capacidad} pq/h)`
                  )
                  .join(', ')}
              </span>
              . Por definición de corte dirigido s–t, la capacidad{' '}
              <span className="font-mono font-semibold text-violet-950 dark:text-violet-100">
                c(S, T)
              </span>{' '}
              suma únicamente los arcos dirigidos de S hacia T; los arcos de T
              hacia S no aportan capacidad al corte y mantienen flujo nulo en la
              solución óptima.
            </p>
          </div>
        ) : null}
      </div>

      {/* Tabla de flujos por ruta */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Detalle de flujo por ruta ({flujosPorRuta.length} rutas)
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              {cantidadSaturadas} saturadas · {cantidadConHolgura} con holgura ·{' '}
              {cantidadInactivas} inactivas. Haz clic en una fila para
              resaltarla en el lienzo.
            </p>
          </div>

          {rutaSeleccionadaId !== null ? (
            <button
              type="button"
              onClick={() => alSeleccionarRuta(null)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Limpiar selección ({rutaSeleccionadaId})
            </button>
          ) : null}
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
            <thead className="bg-slate-100/80 text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Ruta
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-2.5 text-right font-semibold"
                >
                  Flujo x(u,v)
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-2.5 text-right font-semibold"
                >
                  Capacidad c(u,v)
                </th>
                <th scope="col" className="px-3.5 py-2.5 font-semibold">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-900/60">
              {flujosPorRuta.map((item) => {
                const esSeleccionada = rutaSeleccionadaId === item.rutaId;
                const esCorte = rutasCorteIds.has(item.rutaId);
                const esInversaTS = rutasInversasIds.has(item.rutaId);

                let etiquetaEstado = 'Con holgura';
                let clasesBadgeEstado =
                  'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300';

                if (!item.activa) {
                  etiquetaEstado = 'Inactiva';
                  clasesBadgeEstado =
                    'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400';
                } else if (item.saturada) {
                  etiquetaEstado = 'Saturada';
                  clasesBadgeEstado =
                    'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300';
                }

                return (
                  <tr
                    key={item.rutaId}
                    tabIndex={0}
                    aria-selected={esSeleccionada}
                    onClick={() => manejarAlternarRuta(item.rutaId)}
                    onKeyDown={(evento) =>
                      manejarTeclaFila(evento, item.rutaId)
                    }
                    className={`cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 ${
                      esSeleccionada
                        ? 'bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-500/15 dark:hover:bg-amber-500/20'
                        : !item.activa
                          ? 'bg-slate-50/70 text-slate-500 hover:bg-slate-100 dark:bg-slate-900/30 dark:text-slate-500 dark:hover:bg-slate-800/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="whitespace-nowrap px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {item.rutaId}
                        </span>
                        <span
                          className={`font-mono font-semibold ${
                            item.activa
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {item.origen} → {item.destino}
                        </span>
                        {esCorte ? (
                          <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-300">
                            Corte S→T
                          </span>
                        ) : null}
                        {esInversaTS ? (
                          <span className="rounded border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800 dark:border-violet-500/35 dark:bg-violet-500/15 dark:text-violet-300">
                            Inversa T→S
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {item.flujo} pq/h
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-400">
                      {item.capacidad} pq/h
                    </td>
                    <td className="whitespace-nowrap px-3.5 py-2.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${clasesBadgeEstado}`}
                      >
                        {etiquetaEstado}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
