import type {
  CaminoDirigido,
  ResultadoAnalisisLaberinto,
} from '../../dominio/tipos';

/** Propiedades recibidas por el panel de resultados del análisis del laberinto. */
export interface PropsPanelResultadosLaberinto {
  readonly resultado: ResultadoAnalisisLaberinto;
  readonly pendienteRecalculo: boolean;
  readonly pasilloSeleccionadoId: string | null;
  readonly alSeleccionarPasillo: (pasilloId: string | null) => void;
}

interface EstiloRutaDisjunta {
  readonly clasesPunto: string;
  readonly clasesTarjeta: string;
  readonly clasesBadge: string;
  readonly clasesChip: string;
}

/**
 * Paleta sincronizada con `LienzoLaberintoSvg.tsx`:
 * Ruta 1 = esmeralda, Ruta 2 = azul cielo, Ruta 3 = violeta, Ruta 4 = rosa.
 */
const PALETA_RUTAS_DISJUNTAS: readonly EstiloRutaDisjunta[] = [
  {
    clasesPunto: 'bg-emerald-600 dark:bg-emerald-400',
    clasesTarjeta:
      'border-emerald-200 bg-emerald-50/55 dark:border-emerald-500/30 dark:bg-emerald-500/10',
    clasesBadge:
      'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200',
    clasesChip:
      'border-emerald-200 bg-white text-emerald-950 hover:bg-emerald-100/70 dark:border-emerald-500/35 dark:bg-slate-900/80 dark:text-emerald-200 dark:hover:bg-emerald-500/20',
  },
  {
    clasesPunto: 'bg-sky-600 dark:bg-sky-400',
    clasesTarjeta:
      'border-sky-200 bg-sky-50/55 dark:border-sky-500/30 dark:bg-sky-500/10',
    clasesBadge:
      'border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-500/40 dark:bg-sky-500/20 dark:text-sky-200',
    clasesChip:
      'border-sky-200 bg-white text-sky-950 hover:bg-sky-100/70 dark:border-sky-500/35 dark:bg-slate-900/80 dark:text-sky-200 dark:hover:bg-sky-500/20',
  },
  {
    clasesPunto: 'bg-violet-600 dark:bg-violet-400',
    clasesTarjeta:
      'border-violet-200 bg-violet-50/55 dark:border-violet-500/30 dark:bg-violet-500/10',
    clasesBadge:
      'border-violet-300 bg-violet-100 text-violet-950 dark:border-violet-500/40 dark:bg-violet-500/20 dark:text-violet-200',
    clasesChip:
      'border-violet-200 bg-white text-violet-950 hover:bg-violet-100/70 dark:border-violet-500/35 dark:bg-slate-900/80 dark:text-violet-200 dark:hover:bg-violet-500/20',
  },
  {
    clasesPunto: 'bg-pink-600 dark:bg-pink-400',
    clasesTarjeta:
      'border-pink-200 bg-pink-50/55 dark:border-pink-500/30 dark:bg-pink-500/10',
    clasesBadge:
      'border-pink-300 bg-pink-100 text-pink-950 dark:border-pink-500/40 dark:bg-pink-500/20 dark:text-pink-200',
    clasesChip:
      'border-pink-200 bg-white text-pink-950 hover:bg-pink-100/70 dark:border-pink-500/35 dark:bg-slate-900/80 dark:text-pink-200 dark:hover:bg-pink-500/20',
  },
];

const CLASES_PASILLO_SELECCIONADO =
  'border-slate-900 bg-slate-900 text-white ring-2 ring-slate-900/20 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950 dark:ring-slate-100/25';

function obtenerEstiloRutaDisjunta(indiceRuta: number): EstiloRutaDisjunta {
  const posicion = Math.max(0, indiceRuta - 1) % PALETA_RUTAS_DISJUNTAS.length;
  return PALETA_RUTAS_DISJUNTAS[posicion];
}

function construirTramosCamino(
  nodos: readonly string[],
  pasilloIds: readonly string[]
): readonly {
  readonly pasilloId: string;
  readonly origen: string;
  readonly destino: string;
  readonly orden: number;
}[] {
  return pasilloIds.map((pasilloId, indice) => ({
    pasilloId,
    origen: nodos[indice] ?? '?',
    destino: nodos[indice + 1] ?? '?',
    orden: indice + 1,
  }));
}

/**
 * Muestra los resultados del análisis del laberinto: tarjetas KPI para distancia mínima,
 * rutas disjuntas y corte mínimo, el recorrido mínimo con tramos seleccionables (o aviso
 * `Sin camino` sin valor numérico), la familia máxima de rutas sin pasillos compartidos
 * y la partición `(S, T)` junto con `C`.
 *
 * @param props Resultado del análisis, indicador de recálculo, pasillo seleccionado y callback de selección.
 * @returns Contenido de resultados para la pestaña del panel inferior.
 */
export function PanelResultadosLaberinto({
  resultado,
  pendienteRecalculo,
  pasilloSeleccionadoId,
  alSeleccionarPasillo,
}: PropsPanelResultadosLaberinto) {
  const { entradaId, salidaId, caminoMinimo, caminosDisjuntos, corteMinimo } =
    resultado;

  const sinCamino = !caminoMinimo.existe;

  function manejarAlternarPasillo(pasilloId: string): void {
    alSeleccionarPasillo(pasilloSeleccionadoId === pasilloId ? null : pasilloId);
  }

  return (
    <section
      aria-labelledby="titulo-panel-resultados-laberinto"
      className="space-y-5 p-4 sm:p-5"
    >
      {/* Encabezado compacto integrado */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2
            id="titulo-panel-resultados-laberinto"
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Resultados del análisis del laberinto
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Distancia mínima, rutas arista-disjuntas y corte mínimo entre{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 dark:bg-slate-800 dark:text-emerald-300">
              {entradaId}
            </code>{' '}
            y{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-sky-800 dark:bg-slate-800 dark:text-sky-300">
              {salidaId}
            </code>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pasilloSeleccionadoId !== null ? (
            <button
              type="button"
              onClick={() => alSeleccionarPasillo(null)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Limpiar selección ({pasilloSeleccionadoId})
            </button>
          ) : null}

          {pendienteRecalculo ? (
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
              Último cálculo (pendiente recalcular)
            </span>
          ) : null}
        </div>
      </div>

      {/* Tarjetas KPI principales */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* KPI 1: Longitud mínima d_G(s, t) */}
        <div
          className={`rounded-xl border p-3.5 ${
            caminoMinimo.existe
              ? 'border-amber-200 bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-500/10'
              : 'border-rose-300 bg-rose-50/80 dark:border-rose-500/35 dark:bg-rose-500/10'
          }`}
        >
          <p
            className={`text-xs font-medium ${
              caminoMinimo.existe
                ? 'text-amber-900 dark:text-amber-200'
                : 'text-rose-900 dark:text-rose-200'
            }`}
          >
            Longitud mínima{' '}
            <span className="font-mono font-semibold">
              d<sub>G</sub>({entradaId}, {salidaId})
            </span>
          </p>
          {caminoMinimo.existe ? (
            <>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-950 dark:text-amber-300">
                {caminoMinimo.longitud}{' '}
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-300/85">
                  {caminoMinimo.longitud === 1 ? 'pasillo' : 'pasillos'}
                </span>
              </p>
              <p className="mt-1 text-[11px] text-amber-800/85 dark:text-slate-400">
                Mínimo garantizado mediante BFS sobre pasillos activos
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-xl font-bold text-rose-950 dark:text-rose-300">
                Sin camino
              </p>
              <p className="mt-1 text-[11px] leading-snug text-rose-900/90 dark:text-rose-200/85">
                {caminoMinimo.mensaje}
              </p>
            </>
          )}
        </div>

        {/* KPI 2: Rutas arista-disjuntas (k*) */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-500/25 dark:bg-emerald-500/10">
          <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">
            Rutas arista-disjuntas (
            <span className="font-mono font-semibold">k*</span>)
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-950 dark:text-emerald-300">
            {sinCamino ? 0 : caminosDisjuntos.cantidadMaxima}
          </p>
          <p className="mt-1 text-[11px] text-emerald-800/85 dark:text-slate-400">
            {sinCamino || caminosDisjuntos.cantidadMaxima === 0
              ? 'No existen rutas independientes activas'
              : caminosDisjuntos.cantidadMaxima === 1
                ? '1 recorrido máximo sin compartir pasillos'
                : `${caminosDisjuntos.cantidadMaxima} recorridos máximos sin compartir pasillos`}
          </p>
        </div>

        {/* KPI 3: Corte mínimo (|C|) */}
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-500/25 dark:bg-rose-500/10">
          <p className="text-xs font-medium text-rose-900 dark:text-rose-200">
            Corte mínimo (<span className="font-mono font-semibold">|C|</span>)
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-rose-950 dark:text-rose-300">
            {corteMinimo.cardinalidad}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-rose-800/85 dark:text-slate-400">
            {corteMinimo.cardinalidad === 0 && sinCamino
              ? `El conjunto vacío ∅ ya impide el desplazamiento desde ${entradaId} hasta ${salidaId}.`
              : corteMinimo.cardinalidad === 1
                ? '1 pasillo crítico cuya remoción desconecta el laberinto'
                : `${corteMinimo.cardinalidad} pasillos críticos cuya remoción desconecta el laberinto`}
          </p>
        </div>
      </div>

      {/* Sección: Camino mínimo encontrado */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Camino mínimo encontrado
          </h3>
          {caminoMinimo.existe ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300">
              {caminoMinimo.longitud}{' '}
              {caminoMinimo.longitud === 1 ? 'arco' : 'arcos'}
            </span>
          ) : (
            <span className="rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300">
              Sin camino
            </span>
          )}
        </div>

        {caminoMinimo.existe ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-amber-200/80 bg-white px-3 py-2.5 dark:border-amber-500/25 dark:bg-slate-900/70">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Secuencia de espacios:
              </p>
              <p className="mt-0.5 break-words font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                {caminoMinimo.nodos.join(' → ')}
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Pasillos del recorrido mínimo (haz clic para resaltar en el
                lienzo):
              </p>
              <div className="flex flex-wrap gap-2">
                {construirTramosCamino(
                  caminoMinimo.nodos,
                  caminoMinimo.pasilloIds
                ).map((tramo) => {
                  const estaSeleccionado =
                    pasilloSeleccionadoId === tramo.pasilloId;
                  return (
                    <button
                      key={`min-${tramo.pasilloId}`}
                      type="button"
                      aria-pressed={estaSeleccionado}
                      onClick={() => manejarAlternarPasillo(tramo.pasilloId)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                        estaSeleccionado
                          ? CLASES_PASILLO_SELECCIONADO
                          : 'border-amber-200 bg-white text-amber-950 hover:bg-amber-50 dark:border-amber-500/35 dark:bg-slate-900/80 dark:text-amber-100 dark:hover:bg-amber-500/15'
                      }`}
                    >
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                          estaSeleccionado
                            ? 'bg-amber-400 text-slate-950 dark:bg-amber-500 dark:text-slate-950'
                            : 'bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-950'
                        }`}
                      >
                        #{tramo.orden}
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          estaSeleccionado
                            ? 'text-current'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {tramo.pasilloId}
                      </span>
                      <span className="font-mono">
                        {tramo.origen} → {tramo.destino}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div
            role="status"
            className="rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200"
          >
            <p className="font-semibold text-rose-950 dark:text-rose-300">
              Sin camino disponible desde {entradaId} hasta {salidaId}
            </p>
            <p className="mt-1 leading-relaxed text-rose-900 dark:text-rose-200/90">
              {caminoMinimo.mensaje} Los pasillos bloqueados u orientaciones
              vigentes no forman ninguna trayectoria dirigida continua hacia la
              salida.
            </p>
          </div>
        )}
      </div>

      {/* Sección: Familia máxima de rutas sin pasillos compartidos */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Familia máxima de rutas sin pasillos compartidos
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Rutas arista-disjuntas obtenidas por flujo máximo unitario (pueden
              compartir espacios intermedios sin repetir pasillos).
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-950 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300">
            k* = {caminosDisjuntos.cantidadMaxima}
          </span>
        </div>

        {caminosDisjuntos.caminos.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300">
            No se encontraron rutas independientes entre{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {entradaId}
            </span>{' '}
            y{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {salidaId}
            </span>{' '}
            (<span className="font-mono font-semibold">k* = 0</span>).
          </p>
        ) : (
          <ul className="space-y-2.5">
            {caminosDisjuntos.caminos.map((camino: CaminoDirigido) => {
              const estilo = obtenerEstiloRutaDisjunta(camino.indice);
              const tramos = construirTramosCamino(
                camino.nodos,
                camino.pasilloIds
              );

              return (
                <li
                  key={`ruta-disjunta-${camino.indice}`}
                  className={`rounded-xl border p-3 ${estilo.clasesTarjeta}`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${estilo.clasesBadge}`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 rounded-full ${estilo.clasesPunto}`}
                        />
                        Ruta {camino.indice}
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {camino.nodos.join(' → ')}
                      </span>
                    </div>

                    <span className="rounded-md border border-slate-200/80 bg-white px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-200">
                      {camino.longitud}{' '}
                      {camino.longitud === 1 ? 'arco' : 'arcos'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {tramos.map((tramo) => {
                      const estaSeleccionado =
                        pasilloSeleccionadoId === tramo.pasilloId;
                      return (
                        <button
                          key={`ruta-${camino.indice}-${tramo.pasilloId}`}
                          type="button"
                          aria-pressed={estaSeleccionado}
                          onClick={() => manejarAlternarPasillo(tramo.pasilloId)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                            estaSeleccionado
                              ? CLASES_PASILLO_SELECCIONADO
                              : estilo.clasesChip
                          }`}
                        >
                          <span className="font-semibold">
                            {tramo.pasilloId}:
                          </span>
                          <span>
                            {tramo.origen} → {tramo.destino}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Sección: Corte mínimo de pasillos (C) y partición (S, T) */}
      <div className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Corte mínimo de pasillos (C) y partición (S, T)
          </h3>
          <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300">
            |C| = {corteMinimo.cardinalidad}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-sky-200 bg-white p-3 dark:border-sky-500/25 dark:bg-slate-900/70">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-900 dark:text-sky-300">
                Conjunto S (alcanzables desde {entradaId} en residual)
              </span>
              <span className="rounded-md bg-sky-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-sky-900 dark:bg-sky-500/15 dark:text-sky-300">
                |S| = {corteMinimo.conjuntoS.length}
              </span>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              aria-label={`Conjunto S: ${corteMinimo.conjuntoS.join(', ')}`}
            >
              {corteMinimo.conjuntoS.map((espacioId) => {
                const esEntrada = espacioId === entradaId;
                return (
                  <span
                    key={espacioId}
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                      esEntrada
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-950 dark:border-emerald-400/50 dark:bg-emerald-500/25 dark:text-emerald-200'
                        : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300'
                    }`}
                  >
                    {espacioId}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-orange-200 bg-white p-3 dark:border-orange-500/25 dark:bg-slate-900/70">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-orange-900 dark:text-orange-300">
                Conjunto T (lado de salida {salidaId})
              </span>
              <span className="rounded-md bg-orange-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-orange-900 dark:bg-orange-500/15 dark:text-orange-300">
                |T| = {corteMinimo.conjuntoT.length}
              </span>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              aria-label={`Conjunto T: ${corteMinimo.conjuntoT.join(', ')}`}
            >
              {corteMinimo.conjuntoT.map((espacioId) => {
                const esSalida = espacioId === salidaId;
                return (
                  <span
                    key={espacioId}
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${
                      esSalida
                        ? 'border-sky-300 bg-sky-100 text-sky-950 dark:border-sky-400/50 dark:bg-sky-500/25 dark:text-sky-200'
                        : 'border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300'
                    }`}
                  >
                    {espacioId}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
            Pasillos del corte mínimo C (S → T):
          </p>
          {corteMinimo.pasillosCorte.length === 0 ? (
            <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-300">
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                C = ∅
              </span>
              . No existe ningún camino dirigido activo entre{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {entradaId}
              </span>{' '}
              y{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {salidaId}
              </span>
              , por lo que el conjunto vacío ya impide el desplazamiento (
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                |C| = 0
              </span>
              ).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {corteMinimo.pasillosCorte.map((pasillo) => {
                const estaSeleccionado = pasilloSeleccionadoId === pasillo.id;
                return (
                  <button
                    key={`corte-${pasillo.id}`}
                    type="button"
                    aria-pressed={estaSeleccionado}
                    onClick={() => manejarAlternarPasillo(pasillo.id)}
                    title={`Seleccionar pasillo ${pasillo.id} en el simulador`}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 ${
                      estaSeleccionado
                        ? CLASES_PASILLO_SELECCIONADO
                        : 'border-rose-200 bg-rose-50 text-rose-950 hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] font-bold ${
                        estaSeleccionado
                          ? 'text-current'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {pasillo.id}
                    </span>
                    <span className="font-mono font-semibold">
                      {pasillo.origen} → {pasillo.destino}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
