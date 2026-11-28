import type { ResultadoAnalisisLaberinto } from '../../dominio/tipos';

/** Propiedades recibidas por el panel de verificación matemática independiente. */
export interface PropsPanelVerificacion {
  readonly resultado: ResultadoAnalisisLaberinto;
  readonly pendienteRecalculo: boolean;
}

interface ChequeoVerificacionVista {
  readonly id: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly cumple: boolean;
}

/**
 * Muestra el resultado de las 6 comprobaciones independientes del análisis:
 * camino mínimo válido y óptimo, sentido y pasillos activos en las rutas, cero pasillos
 * compartidos, Teorema de Menger (`k* = |C|`), desconexión comprobada por BFS en `G - C`
 * y consistencia en casos sin camino.
 *
 * @param props Resultado completo del análisis y bandera de recálculo pendiente.
 * @returns Vista de verificación matemática para la pestaña `Verificación (G - C)`.
 */
export function PanelVerificacion({
  resultado,
  pendienteRecalculo,
}: PropsPanelVerificacion) {
  const {
    entradaId,
    salidaId,
    caminoMinimo,
    caminosDisjuntos,
    corteMinimo,
    verificacion,
  } = resultado;

  const chequeos: readonly ChequeoVerificacionVista[] = [
    {
      id: 'caminoMinimoValido',
      titulo: 'Camino mínimo válido y óptimo (caminoMinimoValido)',
      descripcion: caminoMinimo.existe
        ? `Recorrido simple desde ${entradaId} hasta ${salidaId} con pasillos activos y longitud mínima (${caminoMinimo.longitud} ${caminoMinimo.longitud === 1 ? 'pasillo' : 'pasillos'}) confirmada por BFS independiente.`
        : `BFS independiente confirma que no existe ningún camino dirigido activo entre ${entradaId} y ${salidaId}.`,
      cumple: verificacion.caminoMinimoValido,
    },
    {
      id: 'caminosRespetanSentidoYActivos',
      titulo:
        'Sentido dirigido y pasillos activos en rutas (caminosRespetanSentidoYActivos)',
      descripcion: `Las ${caminosDisjuntos.cantidadMaxima} rutas reportadas parten en ${entradaId}, finalizan en ${salidaId}, evitan ciclos internos y siguen únicamente pasillos activos en su sentido origen → destino.`,
      cumple: verificacion.caminosRespetanSentidoYActivos,
    },
    {
      id: 'sinPasillosCompartidos',
      titulo: 'Cero pasillos compartidos entre rutas (sinPasillosCompartidos)',
      descripcion: `Ningún pasillo es utilizado por más de una ruta en la familia máxima de ${caminosDisjuntos.cantidadMaxima} trayectorias arista-disjuntas.`,
      cumple: verificacion.sinPasillosCompartidos,
    },
    {
      id: 'cardinalidadCoincideConCorte',
      titulo: 'Teorema de Menger k* = |C| (cardinalidadCoincideConCorte)',
      descripcion: `La partición (S, T) separa ${entradaId} ∈ S de ${salidaId} ∈ T y la cantidad máxima de rutas disjuntas (k* = ${caminosDisjuntos.cantidadMaxima}) coincide con la cardinalidad del corte mínimo (|C| = ${corteMinimo.cardinalidad}).`,
      cumple: verificacion.cardinalidadCoincideConCorte,
    },
    {
      id: 'corteDesconectaLaberinto',
      titulo: 'Desconexión verificada en G − C (corteDesconectaLaberinto)',
      descripcion: `Un BFS independiente ejecutado sobre G − C (removiendo ${corteMinimo.cardinalidad} ${corteMinimo.cardinalidad === 1 ? 'pasillo' : 'pasillos'} de C) comprueba que ${salidaId} queda inalcanzable desde ${entradaId}.`,
      cumple: verificacion.corteDesconectaLaberinto,
    },
    {
      id: 'casoDesconexionConsistente',
      titulo: 'Consistencia en casos de desconexión (casoDesconexionConsistente)',
      descripcion: caminoMinimo.existe
        ? 'Al existir al menos un recorrido activo, se verifica k* ≥ 1 y |C| ≥ 1.'
        : 'Sin camino activo disponible, se verifica k* = 0, familia vacía, C = ∅ y |C| = 0.',
      cumple: verificacion.casoDesconexionConsistente,
    },
  ];

  return (
    <section
      aria-labelledby="titulo-panel-verificacion-laberinto"
      className="space-y-5 p-4 sm:p-5"
    >
      {/* Encabezado del panel */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div>
          <h2
            id="titulo-panel-verificacion-laberinto"
            className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Verificación matemática independiente (G − C)
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Auditoría automática del camino mínimo, rutas arista-disjuntas,
            Teorema de Menger y desconexión por BFS en{' '}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              G − C
            </span>
            .
          </p>
        </div>

        {pendienteRecalculo ? (
          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
            Último cálculo
          </span>
        ) : null}
      </div>

      {/* Banner global de aprobación */}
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
              Las 6 comprobaciones independientes se cumplen sin discrepancias.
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
              Al menos una propiedad formal del análisis no se cumple. Revisa el
              detalle de comprobaciones y errores reportados.
            </p>
          </div>
        </div>
      )}

      {/* Resumen comparativo Menger y bloque explícito de prueba BFS en G - C */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 dark:border-slate-700/80 dark:bg-slate-800/60">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Igualdad de Menger (k* = |C|)
          </p>
          <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-emerald-300">
            k* = {caminosDisjuntos.cantidadMaxima} · |C| ={' '}
            {corteMinimo.cardinalidad}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Partición válida entre{' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
              {entradaId} ∈ S
            </span>{' '}
            y{' '}
            <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
              {salidaId} ∈ T
            </span>
          </p>
        </div>

        <div
          className={`rounded-xl border px-3.5 py-3 ${
            verificacion.corteDesconectaLaberinto
              ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              : 'border-rose-300 bg-rose-50/80 dark:border-rose-500/40 dark:bg-rose-500/10'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Prueba BFS en{' '}
              <span className="font-mono font-semibold">G − C</span> (
              {entradaId} → {salidaId})
            </p>
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                verificacion.corteDesconectaLaberinto
                  ? 'border-emerald-200 bg-white text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-rose-300 bg-white text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
              }`}
            >
              {verificacion.corteDesconectaLaberinto
                ? 'Sin camino en G − C'
                : 'Alcanzable'}
            </span>
          </div>
          <p
            className={`mt-0.5 text-sm font-bold ${
              verificacion.corteDesconectaLaberinto
                ? 'text-emerald-950 dark:text-emerald-300'
                : 'text-rose-950 dark:text-rose-300'
            }`}
          >
            {verificacion.corteDesconectaLaberinto
              ? 'Desconexión confirmada (sin camino)'
              : 'Persiste un camino activo en G − C'}
          </p>
          <p className="mt-1 text-[11px] tabular-nums text-slate-600 dark:text-slate-400">
            {corteMinimo.cardinalidad === 0
              ? 'G − ∅ conserva ausencia total de trayectorias dirigidas activas.'
              : `Al retirar ${corteMinimo.cardinalidad} ${corteMinimo.cardinalidad === 1 ? 'pasillo' : 'pasillos'} de C, BFS no alcanza ${salidaId}.`}
          </p>
        </div>
      </div>

      {/* Tarjetas con los 6 chequeos independientes */}
      <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {chequeos.map((chequeo) => (
          <li
            key={chequeo.id}
            className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 ${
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
        ))}
      </ul>

      {/* Lista de errores si existieran */}
      {verificacion.errores.length > 0 ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-950 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <p className="font-semibold text-rose-950 dark:text-rose-300">
            Errores detectados por el verificador ({verificacion.errores.length}
            ):
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
            {verificacion.errores.map((mensaje, indice) => (
              <li key={`${indice}-${mensaje}`}>{mensaje}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
