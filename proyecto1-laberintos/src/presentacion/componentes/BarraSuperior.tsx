import type { ChangeEvent } from 'react';
import type {
  EscenarioLaberinto,
  IdEscenarioLaberinto,
} from '../../dominio/tipos';
import type { TemaInterfaz } from '../tema';

/** Propiedades de la barra superior de control, tema y exportación del simulador de laberintos. */
export interface BarraSuperiorProps {
  readonly escenarioActualId: IdEscenarioLaberinto;
  readonly escenarios: readonly EscenarioLaberinto[];
  readonly pendienteRecalculo: boolean;
  readonly recalculoAutomatico: boolean;
  readonly tema: TemaInterfaz;
  readonly alCambiarEscenario: (id: IdEscenarioLaberinto) => void;
  readonly alRestaurarEscenario: () => void;
  readonly alRecalcular: () => void;
  readonly alAlternarRecalculoAutomatico: () => void;
  readonly alAbrirComparador: () => void;
  readonly alExportarSvg: () => void;
  readonly alExportarPng: () => void;
  readonly alAlternarTema: () => void;
}

/**
 * Barra superior fija del simulador en una sola fila de herramientas:
 * incluye selector de escenario, botón para restaurar, estado y recálculo manual o automático,
 * comparador de configuraciones, exportación SVG/PNG y cambio entre tema oscuro y claro.
 *
 * @param props Estado actual de la barra y manejadores de interacción.
 * @returns Encabezado fijo con los controles principales de la aplicación.
 */
export function BarraSuperior({
  escenarioActualId,
  escenarios,
  pendienteRecalculo,
  recalculoAutomatico,
  tema,
  alCambiarEscenario,
  alRestaurarEscenario,
  alRecalcular,
  alAlternarRecalculoAutomatico,
  alAbrirComparador,
  alExportarSvg,
  alExportarPng,
  alAlternarTema,
}: BarraSuperiorProps) {
  const manejarCambioEscenario = (evento: ChangeEvent<HTMLSelectElement>) => {
    alCambiarEscenario(evento.target.value as IdEscenarioLaberinto);
  };

  const esOscuro = tema === 'oscuro';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-2.5 px-4 py-2 sm:px-6 xl:flex-nowrap">
        {/* Título e identificador del ramo */}
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="M7 8h6v4H9v4h8" />
              <circle cx="7" cy="8" r="1.3" fill="currentColor" stroke="none" />
              <circle cx="17" cy="16" r="1.3" fill="currentColor" stroke="none" />
            </svg>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
              Laberintos y Rutas
            </h1>
            <span className="shrink-0 rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              INFO1158
            </span>
          </div>
        </div>

        {/* Selector de escenario y restauración */}
        <div className="flex min-w-0 items-center gap-1.5">
          <label
            htmlFor="selector-escenario-laberinto"
            className="hidden text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400 sm:inline"
          >
            Escenario
          </label>
          <select
            id="selector-escenario-laberinto"
            value={escenarioActualId}
            onChange={manejarCambioEscenario}
            className="w-48 truncate rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 shadow-xs transition-colors focus:border-sky-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400 sm:w-56 xl:w-52 2xl:w-64"
          >
            {escenarios.map((escenario) => (
              <option
                key={escenario.id}
                value={escenario.id}
                title={escenario.subtitulo}
                className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
              >
                {escenario.nombre}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={alRestaurarEscenario}
            title="Restaurar espacios, pasillos y coordenadas originales del escenario"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700/80"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3.5 10a6.5 6.5 0 1 0 1.9-4.6L3.5 7.3" />
              <path d="M3.5 3.5v3.8h3.8" />
            </svg>
            <span>Restaurar</span>
          </button>
        </div>

        {/* Estado de cálculo, simulación, comparación, exportación y tema */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {pendienteRecalculo ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Sin recalcular</span>
            </span>
          ) : (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Actualizado</span>
            </span>
          )}

          <label
            title="Recalcular automáticamente ante cada cambio en el laberinto"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-700 select-none transition-colors hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-600"
          >
            <input
              type="checkbox"
              role="switch"
              aria-checked={recalculoAutomatico}
              checked={recalculoAutomatico}
              onChange={alAlternarRecalculoAutomatico}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky-600 ${
                recalculoAutomatico
                  ? 'border-sky-600 bg-sky-600 dark:border-sky-500 dark:bg-sky-500'
                  : 'border-slate-300 bg-slate-200 dark:border-slate-600 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                  recalculoAutomatico ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </span>
            <span className="whitespace-nowrap">Auto</span>
          </label>

          <button
            type="button"
            onClick={alRecalcular}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
              pendienteRecalculo
                ? 'border-amber-600 bg-amber-500 text-slate-950 hover:bg-amber-400 focus-visible:outline-amber-500 dark:border-amber-400/70 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400'
                : 'border-sky-700 bg-sky-600 text-white hover:bg-sky-700 focus-visible:outline-sky-600 dark:border-sky-500/50 dark:bg-sky-600 dark:hover:bg-sky-500'
            }`}
          >
            <svg
              viewBox="0 0 20 20"
              className="h-3.5 w-3.5"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6 4.75a.75.75 0 0 1 1.14-.64l8 4.85a.75.75 0 0 1 0 1.28l-8 4.85A.75.75 0 0 1 6 14.45V4.75z" />
            </svg>
            <span className="whitespace-nowrap">Recalcular</span>
          </button>

          <button
            type="button"
            onClick={alAbrirComparador}
            title="Comparar las 3 configuraciones del estudio"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700/80"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2.5" y="3.5" width="15" height="13" rx="1.5" />
              <path d="M2.5 8h15" />
              <path d="M7.5 8v8.5" />
              <path d="M12.5 8v8.5" />
            </svg>
            <span className="whitespace-nowrap">Comparar</span>
          </button>

          <div
            role="group"
            aria-label="Exportar diagrama"
            className="inline-flex divide-x divide-slate-300 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xs dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-800"
          >
            <button
              type="button"
              onClick={alExportarSvg}
              title="Exportar diagrama vectorial en formato SVG"
              className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-600 dark:text-slate-200 dark:hover:bg-slate-700/80"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 3v9" />
                <path d="M6.5 8.5L10 12l3.5-3.5" />
                <path d="M3.5 14.5v1a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-1" />
              </svg>
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={alExportarPng}
              title="Exportar imagen PNG de alta resolución (cambia a modo Claro para capturas en PDF)"
              className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-600 dark:text-slate-200 dark:hover:bg-slate-700/80"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="14" height="12" rx="1.5" />
                <circle cx="7.2" cy="8.2" r="1.1" fill="currentColor" />
                <path d="M4.5 14l3.6-3.4a1 1 0 0 1 1.4 0l2.1 2 1.7-1.6a1 1 0 0 1 1.4 0L16 12.3" />
              </svg>
              <span>PNG</span>
            </button>
          </div>

          <button
            type="button"
            onClick={alAlternarTema}
            aria-label={
              esOscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'
            }
            title={
              esOscuro
                ? 'Cambiar a modo Claro (recomendado también para capturas e informes en PDF)'
                : 'Cambiar a modo Oscuro para trabajo en pantalla; usa modo Claro para capturas en PDF'
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-200/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
          >
            {esOscuro ? (
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="10" cy="10" r="3.5" />
                <path d="M10 2.5v1.8M10 15.7v1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M2.5 10h1.8M15.7 10h1.8M4.7 15.3l1.3-1.3M14 6l1.3-1.3" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5 text-slate-700"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16.2 12.6A6.5 6.5 0 0 1 7.4 3.8a6.5 6.5 0 1 0 8.8 8.8z" />
              </svg>
            )}
            <span className="whitespace-nowrap">
              {esOscuro ? 'Claro' : 'Oscuro'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
