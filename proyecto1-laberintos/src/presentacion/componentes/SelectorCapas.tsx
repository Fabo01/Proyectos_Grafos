import { useRef, type KeyboardEvent } from 'react';
import type { CapaVisualizacion } from '../../dominio/tipos';

/** Propiedades del selector de capas visuales del laberinto. */
export interface SelectorCapasProps {
  readonly capaActiva: CapaVisualizacion;
  readonly alCambiarCapa: (capa: CapaVisualizacion) => void;
}

interface DefinicionCapa {
  readonly id: CapaVisualizacion;
  readonly etiqueta: string;
  readonly descripcion: string;
}

const OPCIONES_CAPA: readonly DefinicionCapa[] = [
  {
    id: 'todas',
    etiqueta: 'Todas las soluciones',
    descripcion:
      'Superpone simultáneamente rutas disjuntas, camino mínimo (#k), corte mínimo (C //) y pasillos bloqueados.',
  },
  {
    id: 'camino-minimo',
    etiqueta: 'Camino mínimo',
    descripcion:
      'Destaca en ámbar la trayectoria más corta en cantidad de pasillos d_G(s, t) con el orden de cada paso.',
  },
  {
    id: 'rutas-disjuntas',
    etiqueta: 'Rutas disjuntas',
    descripcion:
      'Distingue por color la familia máxima de k* recorridos de entrada a salida sin compartir ningún pasillo.',
  },
  {
    id: 'corte-minimo',
    etiqueta: 'Corte mínimo',
    descripcion:
      'Resalta los pasillos críticos del corte C con marcas transversales (//) y muestra la partición (S, T).',
  },
];

function renderizarIndicadorCapa(capa: CapaVisualizacion) {
  switch (capa) {
    case 'todas':
      return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          <span className="h-2 w-2 rounded-full bg-amber-600 dark:bg-amber-400" />
          <span className="h-2 w-2 rounded-full bg-red-600 dark:bg-red-400" />
        </span>
      );
    case 'camino-minimo':
      return (
        <span
          className="h-2.5 w-2.5 rounded-full bg-amber-600 dark:bg-amber-400"
          aria-hidden="true"
        />
      );
    case 'rutas-disjuntas':
      return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="h-2.5 w-1.5 rounded-xs bg-emerald-600 dark:bg-emerald-400" />
          <span className="h-2.5 w-1.5 rounded-xs bg-sky-600 dark:bg-sky-400" />
          <span className="h-2.5 w-1.5 rounded-xs bg-violet-600 dark:bg-violet-400" />
        </span>
      );
    case 'corte-minimo':
      return (
        <span
          className="inline-block w-3.5 border-t-2 border-dashed border-red-600 dark:border-red-400"
          aria-hidden="true"
        />
      );
    default: {
      const capaNoContemplada: never = capa;
      void capaNoContemplada;
      return null;
    }
  }
}

/**
 * Barra segmentada en una fila para cambiar entre las cuatro capas visuales del grafo:
 * todas las soluciones superpuestas, camino mínimo, rutas arista-disjuntas o corte mínimo.
 *
 * @param props Capa activa y manejador para cambiar de capa.
 * @returns Barra de pestañas accesible y compatible con tema oscuro o claro.
 */
export function SelectorCapas({
  capaActiva,
  alCambiarCapa,
}: SelectorCapasProps) {
  const referenciasBotones = useRef<Array<HTMLButtonElement | null>>([]);
  const definicionActiva =
    OPCIONES_CAPA.find((opcion) => opcion.id === capaActiva) ??
    OPCIONES_CAPA[0];

  const manejarTecla = (
    indiceActual: number,
    evento: KeyboardEvent<HTMLButtonElement>
  ) => {
    let siguienteIndice: number | null = null;

    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
      siguienteIndice = (indiceActual + 1) % OPCIONES_CAPA.length;
    } else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
      siguienteIndice =
        (indiceActual - 1 + OPCIONES_CAPA.length) % OPCIONES_CAPA.length;
    } else if (evento.key === 'Home') {
      siguienteIndice = 0;
    } else if (evento.key === 'End') {
      siguienteIndice = OPCIONES_CAPA.length - 1;
    }

    if (siguienteIndice !== null) {
      evento.preventDefault();
      const opcionDestino = OPCIONES_CAPA[siguienteIndice];
      alCambiarCapa(opcionDestino.id);
      referenciasBotones.current[siguienteIndice]?.focus();
    }
  };

  return (
    <section
      aria-label="Selector de capas de visualización"
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900/95 sm:flex-nowrap"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="hidden shrink-0 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400 sm:inline">
          Capa visual
        </span>

        <div
          role="tablist"
          aria-label="Capas de visualización del laberinto"
          className="inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 dark:border-slate-800 dark:bg-slate-950/70"
        >
          {OPCIONES_CAPA.map((opcion, indice) => {
            const estaActiva = opcion.id === capaActiva;
            return (
              <button
                key={opcion.id}
                ref={(elemento) => {
                  referenciasBotones.current[indice] = elemento;
                }}
                type="button"
                role="tab"
                id={`capa-tab-${opcion.id}`}
                aria-selected={estaActiva}
                tabIndex={estaActiva ? 0 : -1}
                title={opcion.descripcion}
                onClick={() => alCambiarCapa(opcion.id)}
                onKeyDown={(evento) => manejarTecla(indice, evento)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:focus-visible:outline-sky-400 ${
                  estaActiva
                    ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                }`}
              >
                {renderizarIndicadorCapa(opcion.id)}
                <span className="whitespace-nowrap">{opcion.etiqueta}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p
        title={definicionActiva.descripcion}
        className="hidden min-w-0 truncate text-xs text-slate-500 dark:text-slate-400 2xl:block 2xl:max-w-xs"
      >
        {definicionActiva.descripcion}
      </p>
    </section>
  );
}
