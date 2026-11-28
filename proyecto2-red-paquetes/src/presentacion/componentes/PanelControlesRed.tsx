import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CAPACIDAD_MAXIMA,
  CAPACIDAD_MINIMA,
} from '../../dominio/constantes';
import type {
  EstrategiaFlujoMaximo,
  FlujoPorRuta,
  NodoLogistico,
  RutaTransporte,
} from '../../dominio/tipos';
import type {
  AccionSimuladorRed,
  EstadoSimuladorRed,
} from '../../aplicacion/reductorRed';

/** Propiedades recibidas por el panel lateral de controles e interacción de la red. */
export interface PanelControlesRedProps {
  /** Estado vigente del simulador de red de distribución. */
  readonly estado: EstadoSimuladorRed;
  /** Función despachadora de acciones hacia el reductor de estado. */
  readonly despachar: React.Dispatch<AccionSimuladorRed>;
}

type PestanaControlRed = 'configurar' | 'rutas' | 'agregar';
type FiltroListaRutas = 'todas' | 'activas' | 'corte';

interface OpcionEstrategia {
  readonly id: EstrategiaFlujoMaximo;
  readonly titulo: string;
  readonly detalle: string;
}

interface PropiedadesSelectorNodo {
  readonly id: string;
  readonly etiqueta: string;
  readonly valor: string;
  readonly nodos: readonly NodoLogistico[];
  readonly alCambiar: (nodoId: string) => void;
  readonly compacto?: boolean;
}

interface PropiedadesInterruptorCapa {
  readonly titulo: string;
  readonly descripcion: string;
  readonly activo: boolean;
  readonly claseActiva: string;
  readonly claseInterruptorActivo: string;
  readonly alAlternar: () => void;
}

interface PropiedadesElementoRuta {
  readonly ruta: RutaTransporte;
  readonly estaSeleccionada: boolean;
  readonly perteneceAlCorte: boolean;
  readonly esInversaTS: boolean;
  readonly pendienteRecalculo: boolean;
  readonly flujoRuta: FlujoPorRuta | undefined;
  readonly asignarReferencia: (elemento: HTMLLIElement | null) => void;
  readonly despachar: React.Dispatch<AccionSimuladorRed>;
}

const OPCIONES_ESTRATEGIA: readonly OpcionEstrategia[] = [
  {
    id: 'edmonds-karp',
    titulo: 'Edmonds-Karp (BFS)',
    detalle: 'Caminos más cortos en arcos',
  },
  {
    id: 'ford-fulkerson-dfs',
    titulo: 'Ford-Fulkerson (DFS)',
    detalle: 'Búsqueda en profundidad',
  },
];

const OPCIONES_CAPACIDAD: readonly number[] = Array.from(
  { length: CAPACIDAD_MAXIMA - CAPACIDAD_MINIMA + 1 },
  (_, indice) => CAPACIDAD_MINIMA + indice
);

const CAPACIDAD_POR_DEFECTO = String(
  Math.min(CAPACIDAD_MAXIMA, Math.max(CAPACIDAD_MINIMA, 4))
);

/**
 * Determina un par de nodos por defecto para el formulario de nueva ruta
 * acorde con los vértices disponibles en la red actual.
 *
 * @param nodos Lista de nodos logísticos presentes en la red.
 * @param origenActualId Identificador del nodo origen vigente.
 * @param destinoActualId Identificador del nodo destino vigente.
 * @returns Par `{ origen, destino }` sugerido para inicializar los selectores.
 */
function obtenerExtremosPorDefectoNuevaRuta(
  nodos: readonly NodoLogistico[],
  origenActualId: string,
  destinoActualId: string
): { readonly origen: string; readonly destino: string } {
  if (nodos.length === 0) {
    return { origen: '', destino: '' };
  }

  const primerNodoId = nodos[0]?.id ?? '';
  const origenSugerido = nodos.some((nodo) => nodo.id === origenActualId)
    ? origenActualId
    : primerNodoId;

  const destinoSugerido =
    nodos.find(
      (nodo) => nodo.id !== origenSugerido && nodo.id !== destinoActualId
    )?.id ??
    nodos.find((nodo) => nodo.id !== origenSugerido)?.id ??
    origenSugerido;

  return {
    origen: origenSugerido,
    destino: destinoSugerido,
  };
}

/**
 * Comprueba si una ruta coincide con el texto ingresado en el buscador rápido.
 *
 * @param ruta Ruta de transporte evaluada.
 * @param consulta Texto de búsqueda ingresado por el usuario.
 * @returns `true` cuando el identificador o alguno de los extremos coincide con la consulta.
 */
function coincideBusquedaRuta(
  ruta: RutaTransporte,
  consulta: string
): boolean {
  const termino = consulta.trim().toLowerCase();
  if (termino.length === 0) {
    return true;
  }

  const arcoTexto = `${ruta.origen}->${ruta.destino}`.toLowerCase();
  const arcoFlecha = `${ruta.origen} -> ${ruta.destino}`.toLowerCase();
  return (
    ruta.id.toLowerCase().includes(termino) ||
    ruta.origen.toLowerCase().includes(termino) ||
    ruta.destino.toLowerCase().includes(termino) ||
    arcoTexto.includes(termino) ||
    arcoFlecha.includes(termino)
  );
}

/**
 * Selector desplegable reutilizable para elegir un nodo de la red logística.
 *
 * @param props Identificador HTML, etiqueta visible, valor actual, lista de nodos y callback de cambio.
 * @returns Campo de etiqueta y lista desplegable accesible compatible con tema oscuro y claro.
 */
function SelectorNodo({
  id,
  etiqueta,
  valor,
  nodos,
  alCambiar,
  compacto = false,
}: PropiedadesSelectorNodo): React.JSX.Element {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
      >
        {etiqueta}
      </label>
      <select
        id={id}
        value={valor}
        onChange={(evento) => alCambiar(evento.target.value)}
        className={`w-full border border-slate-300 bg-white text-slate-900 shadow-2xs transition-colors [color-scheme:light] focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400 dark:focus:ring-sky-400/25 ${
          compacto
            ? 'rounded-lg px-2.5 py-1.5 text-xs font-medium'
            : 'rounded-lg px-2.5 py-2 text-xs font-medium sm:text-sm'
        }`}
      >
        {nodos.map((nodo) => (
          <option
            key={nodo.id}
            value={nodo.id}
            className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
          >
            {nodo.id} — {nodo.descripcion}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Interruptor accesible para alternar capas visuales en el lienzo SVG.
 *
 * @param props Título de la capa, descripción breve, estado activo, clases visuales y manejador.
 * @returns Tarjeta interactiva tipo interruptor con indicador visual de estado.
 */
function InterruptorCapa({
  titulo,
  descripcion,
  activo,
  claseActiva,
  claseInterruptorActivo,
  alAlternar,
}: PropiedadesInterruptorCapa): React.JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={alAlternar}
      className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-sky-600/30 dark:focus:ring-sky-400/35 ${
        activo
          ? claseActiva
          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
      }`}
    >
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {titulo}
          </span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
              activo
                ? 'bg-white/80 text-slate-800 dark:bg-slate-950/50 dark:text-slate-200'
                : 'bg-slate-200/80 text-slate-600 dark:bg-slate-700/80 dark:text-slate-400'
            }`}
          >
            {activo ? 'Visible' : 'Oculta'}
          </span>
        </div>
        <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400">
          {descripcion}
        </p>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          activo ? claseInterruptorActivo : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
            activo ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

/**
 * Tarjeta individual de una ruta dentro de la lista desplazable de edición.
 *
 * @param props Datos de la ruta, estado de selección y flujo, referencia DOM y función `despachar`.
 * @returns Elemento de lista con selección, editor de capacidad y botones de estado.
 */
function ElementoRutaLista({
  ruta,
  estaSeleccionada,
  perteneceAlCorte,
  esInversaTS,
  pendienteRecalculo,
  flujoRuta,
  asignarReferencia,
  despachar,
}: PropiedadesElementoRuta): React.JSX.Element {
  const esUsuario = ruta.agregadaPorUsuario === true;
  const textoMetrica = !ruta.activa
    ? `Inactiva · c=${ruta.capacidad}`
    : pendienteRecalculo
      ? `c=${ruta.capacidad} pq/h`
      : `${flujoRuta?.flujo ?? 0}/${ruta.capacidad} pq/h`;

  return (
    <li
      ref={asignarReferencia}
      className={`rounded-xl border p-3 transition-all ${
        estaSeleccionada
          ? 'border-amber-500 bg-amber-50/85 ring-2 ring-amber-500/25 dark:border-amber-400 dark:bg-amber-500/12 dark:ring-amber-400/30'
          : ruta.activa
            ? 'border-slate-200 bg-slate-50/80 hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-800/60 dark:hover:border-slate-600'
            : 'border-dashed border-slate-300 bg-slate-100/70 opacity-85 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/30 dark:hover:border-slate-600'
      }`}
    >
      <button
        type="button"
        onClick={() =>
          despachar({
            tipo: 'SELECCIONAR_RUTA',
            rutaId: estaSeleccionada ? null : ruta.id,
          })
        }
        aria-pressed={estaSeleccionada}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-sky-600/30 dark:focus:ring-sky-400/35"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {ruta.id}
          </span>
          <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
            {ruta.origen} → {ruta.destino}
          </span>
          {estaSeleccionada && (
            <span className="inline-flex items-center rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-semibold text-slate-950 dark:bg-amber-400 dark:text-slate-950">
              Seleccionada
            </span>
          )}
          {perteneceAlCorte && ruta.activa && (
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300">
              Corte
            </span>
          )}
          {esInversaTS && ruta.activa && (
            <span className="inline-flex items-center rounded-full border border-violet-300 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-800 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300">
              T→S
            </span>
          )}
          {esUsuario && (
            <span className="inline-flex items-center rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300">
              Usuario
            </span>
          )}
          {!ruta.activa && (
            <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-700/70 dark:text-slate-300">
              Desactivada
            </span>
          )}
        </div>

        <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-slate-700 dark:text-slate-300">
          {textoMetrica}
        </span>
      </button>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700/70">
        <div className="flex items-center gap-1">
          <span className="mr-1 text-[11px] font-medium text-slate-600 dark:text-slate-400">
            Cap.
          </span>
          <button
            type="button"
            disabled={ruta.capacidad <= CAPACIDAD_MINIMA}
            onClick={() =>
              despachar({
                tipo: 'CAMBIAR_CAPACIDAD_RUTA',
                rutaId: ruta.id,
                capacidad: ruta.capacidad - 1,
              })
            }
            aria-label={`Disminuir capacidad de ruta ${ruta.id}`}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-600/25 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            −
          </button>

          <select
            aria-label={`Capacidad de la ruta ${ruta.id} (${ruta.origen} hacia ${ruta.destino})`}
            value={ruta.capacidad}
            onChange={(evento) =>
              despachar({
                tipo: 'CAMBIAR_CAPACIDAD_RUTA',
                rutaId: ruta.id,
                capacidad: Number(evento.target.value),
              })
            }
            className="h-7 rounded-md border border-slate-300 bg-white px-1.5 text-xs font-semibold tabular-nums text-slate-900 [color-scheme:light] focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400"
          >
            {OPCIONES_CAPACIDAD.map((valor) => (
              <option
                key={valor}
                value={valor}
                className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
              >
                {valor}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={ruta.capacidad >= CAPACIDAD_MAXIMA}
            onClick={() =>
              despachar({
                tipo: 'CAMBIAR_CAPACIDAD_RUTA',
                rutaId: ruta.id,
                capacidad: ruta.capacidad + 1,
              })
            }
            aria-label={`Aumentar capacidad de ruta ${ruta.id}`}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-sky-600/25 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              despachar({
                tipo: 'ALTERNAR_ACTIVA_RUTA',
                rutaId: ruta.id,
              })
            }
            className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-sky-600/25 ${
              ruta.activa
                ? 'border-amber-300 bg-white text-amber-900 hover:bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
            }`}
          >
            {ruta.activa ? 'Desactivar' : 'Reactivar'}
          </button>

          {esUsuario && (
            <button
              type="button"
              onClick={() =>
                despachar({
                  tipo: 'ELIMINAR_RUTA_USUARIO',
                  rutaId: ruta.id,
                })
              }
              className="cursor-pointer rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-600/25 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
            >
              Eliminar
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Panel lateral para editar la red de distribución y sus parámetros.
 * Agrupa las opciones en tres pestañas (`Configurar`, `Rutas` y `Agregar`),
 * enfoca la ruta seleccionada desde el diagrama SVG y muestra errores de validación.
 *
 * @param props Estado actual del simulador y función `despachar`.
 * @returns Panel lateral con pestañas para configurar extremos, editar rutas y agregar conexiones.
 */
export function PanelControlesRed({
  estado,
  despachar,
}: PanelControlesRedProps): React.JSX.Element {
  const extremosPorDefecto = obtenerExtremosPorDefectoNuevaRuta(
    estado.red.nodos,
    estado.red.origenId,
    estado.red.destinoId
  );

  const [pestanaActiva, setPestanaActiva] =
    useState<PestanaControlRed>('configurar');
  const [filtroRutas, setFiltroRutas] = useState<FiltroListaRutas>('todas');
  const [busquedaRuta, setBusquedaRuta] = useState<string>('');
  const [nuevoOrigen, setNuevoOrigen] = useState<string>(
    extremosPorDefecto.origen
  );
  const [nuevoDestino, setNuevoDestino] = useState<string>(
    extremosPorDefecto.destino
  );
  const [nuevaCapacidadTexto, setNuevaCapacidadTexto] = useState<string>(
    CAPACIDAD_POR_DEFECTO
  );
  const [rutaRecienAgregada, setRutaRecienAgregada] =
    useState<RutaTransporte | null>(null);

  const escenarioPrevioRef = useRef(estado.escenarioActualId);
  const referenciasRutasRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const rutaSeleccionadaPreviaRef = useRef<string | null>(
    estado.rutaSeleccionadaId
  );
  const pendienteScrollRutaRef = useRef<string | null>(null);
  const conteoRutasAlEnviarRef = useRef<number | null>(null);

  const idsRutasCorte = useMemo(
    () =>
      new Set(
        estado.resultado.flujo.corteMinimo.rutasCorte.map((ruta) => ruta.id)
      ),
    [estado.resultado.flujo.corteMinimo.rutasCorte]
  );

  const idsRutasInversasTS = useMemo(
    () =>
      new Set(
        estado.resultado.flujo.corteMinimo.rutasInversasTS.map(
          (ruta) => ruta.id
        )
      ),
    [estado.resultado.flujo.corteMinimo.rutasInversasTS]
  );

  const contextoFiltroRef = useRef({
    filtroRutas,
    busquedaRuta,
    rutas: estado.red.rutas,
    idsRutasCorte,
  });

  useEffect(() => {
    contextoFiltroRef.current = {
      filtroRutas,
      busquedaRuta,
      rutas: estado.red.rutas,
      idsRutasCorte,
    };
  }, [filtroRutas, busquedaRuta, estado.red.rutas, idsRutasCorte]);

  useEffect(() => {
    const idsNodos = new Set(estado.red.nodos.map((nodo) => nodo.id));
    const cambioEscenario =
      escenarioPrevioRef.current !== estado.escenarioActualId;

    if (
      cambioEscenario ||
      !idsNodos.has(nuevoOrigen) ||
      !idsNodos.has(nuevoDestino)
    ) {
      escenarioPrevioRef.current = estado.escenarioActualId;
      const sugeridos = obtenerExtremosPorDefectoNuevaRuta(
        estado.red.nodos,
        estado.red.origenId,
        estado.red.destinoId
      );
      setNuevoOrigen(sugeridos.origen);
      setNuevoDestino(sugeridos.destino);
      if (cambioEscenario) {
        setNuevaCapacidadTexto(CAPACIDAD_POR_DEFECTO);
        setFiltroRutas('todas');
        setBusquedaRuta('');
        setRutaRecienAgregada(null);
      }
    }
  }, [
    estado.escenarioActualId,
    estado.red.nodos,
    estado.red.origenId,
    estado.red.destinoId,
    nuevoOrigen,
    nuevoDestino,
  ]);

  // Detecta cuando una nueva ruta enviada desde el formulario se incorporó con éxito.
  useEffect(() => {
    const conteoPrevio = conteoRutasAlEnviarRef.current;
    if (conteoPrevio === null) {
      return;
    }

    conteoRutasAlEnviarRef.current = null;
    if (
      estado.ultimoError === null &&
      estado.red.rutas.length > conteoPrevio
    ) {
      const ultimaRuta =
        estado.red.rutas[estado.red.rutas.length - 1] ?? null;
      setRutaRecienAgregada(ultimaRuta);
    } else {
      setRutaRecienAgregada(null);
    }
  }, [estado.red.rutas, estado.ultimoError]);

  // Al cambiar la ruta seleccionada (ej. clic en una flecha del SVG), abre la pestaña Rutas y enfoca el ítem.
  useEffect(() => {
    const previa = rutaSeleccionadaPreviaRef.current;
    const actual = estado.rutaSeleccionadaId;
    rutaSeleccionadaPreviaRef.current = actual;

    if (actual === null || actual === previa) {
      return;
    }

    const {
      filtroRutas: filtroActual,
      busquedaRuta: busquedaActual,
      rutas,
      idsRutasCorte: corteActual,
    } = contextoFiltroRef.current;

    const rutaObjetivo = rutas.find((ruta) => ruta.id === actual);
    if (rutaObjetivo !== undefined) {
      if (
        (filtroActual === 'activas' && !rutaObjetivo.activa) ||
        (filtroActual === 'corte' && !corteActual.has(actual))
      ) {
        setFiltroRutas('todas');
      }
      if (
        busquedaActual.trim().length > 0 &&
        !coincideBusquedaRuta(rutaObjetivo, busquedaActual)
      ) {
        setBusquedaRuta('');
      }
    }

    pendienteScrollRutaRef.current = actual;
    setPestanaActiva('rutas');
  }, [estado.rutaSeleccionadaId]);

  const mapaFlujosPorRuta = useMemo(() => {
    const mapa = new Map<string, FlujoPorRuta>();
    for (const flujoRuta of estado.resultado.flujo.flujosPorRuta) {
      mapa.set(flujoRuta.rutaId, flujoRuta);
    }
    return mapa;
  }, [estado.resultado.flujo.flujosPorRuta]);

  const { rutasActivas, rutasDesactivadas, cantidadEnCorte } = useMemo(() => {
    let activas = 0;
    let desactivadas = 0;
    let enCorte = 0;
    for (const ruta of estado.red.rutas) {
      if (ruta.activa) {
        activas += 1;
        if (idsRutasCorte.has(ruta.id)) {
          enCorte += 1;
        }
      } else {
        desactivadas += 1;
      }
    }
    return {
      rutasActivas: activas,
      rutasDesactivadas: desactivadas,
      cantidadEnCorte: enCorte,
    };
  }, [estado.red.rutas, idsRutasCorte]);

  const rutasFiltradas = useMemo(() => {
    return estado.red.rutas.filter((ruta) => {
      if (filtroRutas === 'activas' && !ruta.activa) {
        return false;
      }
      if (filtroRutas === 'corte' && (!ruta.activa || !idsRutasCorte.has(ruta.id))) {
        return false;
      }
      return coincideBusquedaRuta(ruta, busquedaRuta);
    });
  }, [estado.red.rutas, filtroRutas, idsRutasCorte, busquedaRuta]);

  // Ejecuta el desplazamiento suave una vez que la pestaña Rutas montó el elemento destino.
  useEffect(() => {
    if (pestanaActiva !== 'rutas') {
      return;
    }

    const rutaObjetivoId = pendienteScrollRutaRef.current;
    if (rutaObjetivoId === null) {
      return;
    }

    const elementoRuta = referenciasRutasRef.current.get(rutaObjetivoId);
    if (elementoRuta !== undefined) {
      pendienteScrollRutaRef.current = null;
      elementoRuta.scrollIntoView?.({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [pestanaActiva, estado.rutaSeleccionadaId, rutasFiltradas]);

  const rutaSeleccionada = useMemo(
    () =>
      estado.rutaSeleccionadaId !== null
        ? (estado.red.rutas.find(
            (ruta) => ruta.id === estado.rutaSeleccionadaId
          ) ?? null)
        : null,
    [estado.red.rutas, estado.rutaSeleccionadaId]
  );

  const manejarIrAEditarRuta = (rutaObjetivo: RutaTransporte): void => {
    if (
      (filtroRutas === 'activas' && !rutaObjetivo.activa) ||
      (filtroRutas === 'corte' && !idsRutasCorte.has(rutaObjetivo.id))
    ) {
      setFiltroRutas('todas');
    }
    if (
      busquedaRuta.trim().length > 0 &&
      !coincideBusquedaRuta(rutaObjetivo, busquedaRuta)
    ) {
      setBusquedaRuta('');
    }
    pendienteScrollRutaRef.current = rutaObjetivo.id;
    setPestanaActiva('rutas');
  };

  const manejarAgregarRuta = (evento: React.FormEvent<HTMLFormElement>): void => {
    evento.preventDefault();
    const textoLimpio = nuevaCapacidadTexto.trim();
    const capacidadNumerica =
      textoLimpio.length === 0 ? Number.NaN : Number(textoLimpio);

    conteoRutasAlEnviarRef.current = estado.red.rutas.length;
    setRutaRecienAgregada(null);

    despachar({
      tipo: 'AGREGAR_RUTA',
      origen: nuevoOrigen,
      destino: nuevoDestino,
      capacidad: capacidadNumerica,
    });
  };

  const flujoRutaSeleccionada =
    rutaSeleccionada !== null
      ? mapaFlujosPorRuta.get(rutaSeleccionada.id)
      : undefined;

  return (
    <aside
      aria-label="Controles y edición interactiva de la red"
      className="flex flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900/95"
    >
      {/* Encabezado del panel lateral */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
            Controles de la red
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Parámetros, rutas y nuevas conexiones
          </p>
        </div>
        {estado.pendienteRecalculo && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-amber-400"
            />
            Pendiente
          </span>
        )}
      </div>

      {/* Alerta de error global siempre visible sobre las pestañas */}
      {estado.ultimoError !== null && estado.ultimoError.trim().length > 0 && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start justify-between gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-rose-950 dark:border-rose-500/40 dark:bg-rose-950/60 dark:text-rose-100"
        >
          <div className="flex min-w-0 items-start gap-2.5">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-11a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 7Zm0 7.25a.875.875 0 1 0 0-1.75.875.875 0 0 0 0 1.75Z"
                clipRule="evenodd"
              />
            </svg>
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-800 dark:text-rose-300">
                Error de validación
              </p>
              <p className="text-xs leading-relaxed text-rose-900 dark:text-rose-100">
                {estado.ultimoError}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => despachar({ tipo: 'LIMPIAR_ERROR' })}
            aria-label="Cerrar alerta de validación"
            title="Cerrar alerta"
            className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-rose-300 bg-white text-rose-700 transition-colors hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-600/30 dark:border-rose-500/40 dark:bg-rose-900/50 dark:text-rose-200 dark:hover:bg-rose-900"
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
      )}

      {/* Barra segmentada de 3 pestañas */}
      <div
        role="tablist"
        aria-label="Secciones de control de la red"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950/70"
      >
        <button
          id="tab-red-configurar"
          type="button"
          role="tab"
          aria-selected={pestanaActiva === 'configurar'}
          aria-controls="panel-red-configurar"
          onClick={() => setPestanaActiva('configurar')}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            pestanaActiva === 'configurar'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5 shrink-0"
          >
            <path d="M4 6h8M15 6h1M4 14h2M9 14h7" />
            <circle cx="13.5" cy="6" r="1.5" />
            <circle cx="7.5" cy="14" r="1.5" />
          </svg>
          <span className="truncate">Configurar</span>
        </button>

        <button
          id="tab-red-rutas"
          type="button"
          role="tab"
          aria-selected={pestanaActiva === 'rutas'}
          aria-controls="panel-red-rutas"
          onClick={() => setPestanaActiva('rutas')}
          className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            pestanaActiva === 'rutas'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <span className="truncate">Rutas</span>
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums ${
              pestanaActiva === 'rutas'
                ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200'
                : 'bg-slate-200/90 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {estado.red.rutas.length}
          </span>
        </button>

        <button
          id="tab-red-agregar"
          type="button"
          role="tab"
          aria-selected={pestanaActiva === 'agregar'}
          aria-controls="panel-red-agregar"
          onClick={() => setPestanaActiva('agregar')}
          className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            pestanaActiva === 'agregar'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="h-3.5 w-3.5 shrink-0"
          >
            <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
          </svg>
          <span className="truncate">Agregar</span>
        </button>
      </div>

      {/* Pestaña 1: Configurar */}
      {pestanaActiva === 'configurar' && (
        <div
          id="panel-red-configurar"
          role="tabpanel"
          aria-labelledby="tab-red-configurar"
          className="space-y-4"
        >
          {/* Selectores Origen (s) y Destino (t) */}
          <section
            aria-labelledby="subtitulo-extremos-red"
            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-800/60"
          >
            <h3
              id="subtitulo-extremos-red"
              className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Extremos de flujo
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <SelectorNodo
                id="selector-origen-red"
                etiqueta="Origen (s)"
                valor={estado.red.origenId}
                nodos={estado.red.nodos}
                alCambiar={(origenId) =>
                  despachar({
                    tipo: 'CAMBIAR_EXTREMOS',
                    origenId,
                    destinoId: estado.red.destinoId,
                  })
                }
              />
              <SelectorNodo
                id="selector-destino-red"
                etiqueta="Destino (t)"
                valor={estado.red.destinoId}
                nodos={estado.red.nodos}
                alCambiar={(destinoId) =>
                  despachar({
                    tipo: 'CAMBIAR_EXTREMOS',
                    origenId: estado.red.origenId,
                    destinoId,
                  })
                }
              />
            </div>
          </section>

          {/* Selector de estrategia */}
          <section
            aria-labelledby="subtitulo-estrategia-red"
            className="space-y-2"
          >
            <h3
              id="subtitulo-estrategia-red"
              className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Estrategia de flujo máximo
            </h3>
            <div
              role="radiogroup"
              aria-label="Estrategia de flujo máximo"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              {OPCIONES_ESTRATEGIA.map((opcion) => {
                const seleccionada = estado.estrategia === opcion.id;
                return (
                  <button
                    key={opcion.id}
                    type="button"
                    role="radio"
                    aria-checked={seleccionada}
                    onClick={() =>
                      despachar({
                        tipo: 'CAMBIAR_ESTRATEGIA',
                        estrategia: opcion.id,
                      })
                    }
                    className={`flex cursor-pointer flex-col items-start justify-between gap-1 rounded-xl border px-3 py-2.5 text-left transition-all focus:outline-none focus:ring-2 focus:ring-sky-600/30 dark:focus:ring-sky-400/35 ${
                      seleccionada
                        ? 'border-sky-600 bg-sky-50/90 text-sky-950 ring-1 ring-sky-600/35 shadow-xs dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-100 dark:ring-1 dark:ring-sky-400/45 dark:shadow-[0_0_16px_-4px_rgba(56,189,248,0.45)]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold">
                        {opcion.titulo}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          seleccionada
                            ? 'bg-sky-600 ring-2 ring-sky-500/30 dark:bg-sky-400 dark:ring-sky-400/35'
                            : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[11px] leading-snug ${
                        seleccionada
                          ? 'text-sky-800 dark:text-sky-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {opcion.detalle}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Interruptores visuales */}
          <section
            aria-labelledby="subtitulo-capas-red"
            className="space-y-2"
          >
            <h3
              id="subtitulo-capas-red"
              className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Capas visuales del diagrama
            </h3>
            <div className="space-y-2">
              <InterruptorCapa
                titulo="Corte mínimo (S, T)"
                descripcion="Resalta partición S / T y arcos saturados del cuello de botella."
                activo={estado.mostrarCorteMinimo}
                claseActiva="border-rose-300 bg-rose-50/80 text-slate-900 dark:border-rose-500/45 dark:bg-rose-500/12 dark:text-slate-100"
                claseInterruptorActivo="bg-rose-600 dark:bg-rose-500"
                alAlternar={() => despachar({ tipo: 'ALTERNAR_CORTE_MINIMO' })}
              />
              <InterruptorCapa
                titulo="Red residual"
                descripcion="Muestra capacidades sobrantes y arcos de retorno en el grafo."
                activo={estado.mostrarRedResidual}
                claseActiva="border-teal-300 bg-teal-50/80 text-slate-900 dark:border-teal-500/45 dark:bg-teal-500/12 dark:text-slate-100"
                claseInterruptorActivo="bg-teal-600 dark:bg-teal-500"
                alAlternar={() => despachar({ tipo: 'ALTERNAR_RED_RESIDUAL' })}
              />
            </div>
          </section>

          {/* Mini-tarjeta rápida de la ruta seleccionada */}
          {rutaSeleccionada !== null && (
            <section
              aria-label="Ruta seleccionada en el diagrama"
              className="space-y-2.5 rounded-xl border border-amber-300 bg-amber-50/80 p-3 dark:border-amber-500/40 dark:bg-amber-500/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    Ruta seleccionada
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-amber-300/80 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-900 dark:border-amber-500/35 dark:bg-slate-900 dark:text-slate-100">
                      {rutaSeleccionada.id}
                    </span>
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {rutaSeleccionada.origen} → {rutaSeleccionada.destino}
                    </span>
                  </div>
                </div>

                <span className="shrink-0 rounded-md border border-amber-300/80 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-800 dark:border-amber-500/35 dark:bg-slate-900 dark:text-slate-200">
                  {!rutaSeleccionada.activa
                    ? `Inactiva · c=${rutaSeleccionada.capacidad}`
                    : estado.pendienteRecalculo
                      ? `c=${rutaSeleccionada.capacidad} pq/h`
                      : `${flujoRutaSeleccionada?.flujo ?? 0}/${rutaSeleccionada.capacidad} pq/h`}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    despachar({ tipo: 'SELECCIONAR_RUTA', rutaId: null })
                  }
                  className="cursor-pointer rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100/70 focus:outline-none focus:ring-2 focus:ring-amber-500/30 dark:border-amber-500/35 dark:bg-slate-900/70 dark:text-amber-200 dark:hover:bg-slate-800"
                >
                  Deseleccionar
                </button>
                <button
                  type="button"
                  onClick={() => manejarIrAEditarRuta(rutaSeleccionada)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-2xs transition-colors hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40 dark:bg-amber-400 dark:hover:bg-amber-300"
                >
                  <span>Ir a editar en Rutas</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-3.5 w-3.5"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Pestaña 2: Rutas (N) */}
      {pestanaActiva === 'rutas' && (
        <div
          id="panel-red-rutas"
          role="tabpanel"
          aria-labelledby="tab-red-rutas"
          className="space-y-3"
        >
          {/* Resumen y acciones rápidas */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {rutasActivas}
              </span>{' '}
              activas ·{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {rutasDesactivadas}
              </span>{' '}
              inactivas
            </p>

            {estado.rutaSeleccionadaId !== null && (
              <button
                type="button"
                onClick={() =>
                  despachar({ tipo: 'SELECCIONAR_RUTA', rutaId: null })
                }
                className="cursor-pointer rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-600/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Deseleccionar ({estado.rutaSeleccionadaId})
              </button>
            )}
          </div>

          {/* Filtro rápido + buscador liviano */}
          <div className="space-y-2">
            <div
              role="group"
              aria-label="Filtrar rutas"
              className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700/80 dark:bg-slate-800/60"
            >
              {(
                [
                  {
                    id: 'todas',
                    etiqueta: `Todas (${estado.red.rutas.length})`,
                  },
                  { id: 'activas', etiqueta: `Activas (${rutasActivas})` },
                  { id: 'corte', etiqueta: `Corte (${cantidadEnCorte})` },
                ] as const
              ).map((opcionFiltro) => {
                const activo = filtroRutas === opcionFiltro.id;
                return (
                  <button
                    key={opcionFiltro.id}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setFiltroRutas(opcionFiltro.id)}
                    className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      activo
                        ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200 dark:bg-slate-900 dark:text-sky-300 dark:ring-slate-700'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {opcionFiltro.etiqueta}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <label htmlFor="buscador-rutas-red" className="sr-only">
                Buscar ruta por identificador o nodo
              </label>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.7}
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              >
                <circle cx="8.5" cy="8.5" r="5" />
                <path d="m12.5 12.5 4 4" strokeLinecap="round" />
              </svg>
              <input
                id="buscador-rutas-red"
                type="text"
                value={busquedaRuta}
                onChange={(evento) => setBusquedaRuta(evento.target.value)}
                placeholder="Buscar por ruta o nodo (ej. r10, C4)..."
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-800"
              />
              {busquedaRuta.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBusquedaRuta('')}
                  aria-label="Limpiar búsqueda de rutas"
                  className="absolute top-1/2 right-1.5 inline-flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-3.5 w-3.5"
                  >
                    <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Lista de rutas */}
          <ul
            aria-label="Lista de rutas de la red"
            className="max-h-[28rem] space-y-2.5 overflow-y-auto pr-1"
          >
            {rutasFiltradas.length === 0 ? (
              <li className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-center text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
                <p>
                  {estado.red.rutas.length === 0
                    ? 'No hay rutas registradas en la red actual.'
                    : 'No hay rutas que coincidan con el filtro aplicado.'}
                </p>
                {estado.red.rutas.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFiltroRutas('todas');
                      setBusquedaRuta('');
                    }}
                    className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Mostrar todas las rutas
                  </button>
                )}
              </li>
            ) : (
              rutasFiltradas.map((ruta) => (
                <ElementoRutaLista
                  key={ruta.id}
                  ruta={ruta}
                  estaSeleccionada={estado.rutaSeleccionadaId === ruta.id}
                  perteneceAlCorte={idsRutasCorte.has(ruta.id)}
                  esInversaTS={idsRutasInversasTS.has(ruta.id)}
                  pendienteRecalculo={estado.pendienteRecalculo}
                  flujoRuta={mapaFlujosPorRuta.get(ruta.id)}
                  asignarReferencia={(nodoDom) => {
                    if (nodoDom !== null) {
                      referenciasRutasRef.current.set(ruta.id, nodoDom);
                    } else {
                      referenciasRutasRef.current.delete(ruta.id);
                    }
                  }}
                  despachar={despachar}
                />
              ))
            )}
          </ul>
        </div>
      )}

      {/* Pestaña 3: Agregar */}
      {pestanaActiva === 'agregar' && (
        <div
          id="panel-red-agregar"
          role="tabpanel"
          aria-labelledby="tab-red-agregar"
          className="space-y-3.5"
        >
          <form
            onSubmit={manejarAgregarRuta}
            noValidate
            className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/60"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                Agregar nueva conexión
              </h3>
              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {CAPACIDAD_MINIMA}–{CAPACIDAD_MAXIMA} pq/h
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <SelectorNodo
                id="nueva-ruta-origen"
                etiqueta="Desde"
                valor={nuevoOrigen}
                nodos={estado.red.nodos}
                alCambiar={(valor) => {
                  setNuevoOrigen(valor);
                  setRutaRecienAgregada(null);
                }}
                compacto
              />
              <SelectorNodo
                id="nueva-ruta-destino"
                etiqueta="Hacia"
                valor={nuevoDestino}
                nodos={estado.red.nodos}
                alCambiar={(valor) => {
                  setNuevoDestino(valor);
                  setRutaRecienAgregada(null);
                }}
                compacto
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="nueva-ruta-capacidad"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Capacidad ({CAPACIDAD_MINIMA}–{CAPACIDAD_MAXIMA} pq/h)
              </label>
              <input
                id="nueva-ruta-capacidad"
                type="number"
                min={CAPACIDAD_MINIMA}
                max={CAPACIDAD_MAXIMA}
                step={1}
                value={nuevaCapacidadTexto}
                onChange={(evento) => {
                  setNuevaCapacidadTexto(evento.target.value);
                  setRutaRecienAgregada(null);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium tabular-nums text-slate-900 shadow-2xs [color-scheme:light] focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark] dark:focus:border-sky-400 dark:focus:ring-sky-400/25"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-600/40 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="h-4 w-4"
              >
                <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
              </svg>
              <span>Agregar ruta</span>
            </button>
          </form>

          {rutaRecienAgregada !== null && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-100"
            >
              <p>
                Ruta{' '}
                <span className="font-mono font-semibold">
                  {rutaRecienAgregada.id} ({rutaRecienAgregada.origen} →{' '}
                  {rutaRecienAgregada.destino}, {rutaRecienAgregada.capacidad}{' '}
                  pq/h)
                </span>{' '}
                agregada.
              </p>
              <button
                type="button"
                onClick={() => {
                  despachar({
                    tipo: 'SELECCIONAR_RUTA',
                    rutaId: rutaRecienAgregada.id,
                  });
                  manejarIrAEditarRuta(rutaRecienAgregada);
                }}
                className="cursor-pointer rounded-md border border-emerald-400/70 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-slate-900/60 dark:text-emerald-200 dark:hover:bg-slate-800"
              >
                Ver en Rutas
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Reglas de validez:
            </span>{' '}
            Sin lazos, sin repetidos y sin arcos recíprocos, incluso contra
            rutas desactivadas.
          </div>
        </div>
      )}
    </aside>
  );
}
