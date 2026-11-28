import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CapaVisualizacion,
  EspacioLaberinto,
  PasilloDirigido,
} from '../../dominio/tipos';
import type {
  AccionSimuladorLaberinto,
  EstadoSimuladorLaberinto,
} from '../../aplicacion/reductorLaberinto';

/** Propiedades recibidas por el panel lateral de controles e interacción del laberinto. */
export interface PanelControlesLaberintoProps {
  /** Estado vigente del simulador de laberintos. */
  readonly estado: EstadoSimuladorLaberinto;
  /** Función despachadora de acciones hacia el reductor de estado. */
  readonly despachar: React.Dispatch<AccionSimuladorLaberinto>;
}

type PestanaControlLaberinto = 'configurar' | 'pasillos' | 'agregar';
type FiltroListaPasillos = 'todos' | 'activos' | 'corte';

interface OpcionCapaRapida {
  readonly id: CapaVisualizacion;
  readonly etiqueta: string;
  readonly detalle: string;
}

interface PropiedadesSelectorEspacio {
  readonly id: string;
  readonly etiqueta: string;
  readonly valor: string;
  readonly espacios: readonly EspacioLaberinto[];
  readonly alCambiar: (espacioId: string) => void;
  readonly compacto?: boolean;
}

interface PropiedadesElementoPasillo {
  readonly pasillo: PasilloDirigido;
  readonly estaSeleccionado: boolean;
  readonly pendienteRecalculo: boolean;
  readonly enCaminoMinimo: boolean;
  readonly indiceRutaDisjunta: number | null;
  readonly enCorteMinimo: boolean;
  readonly asignarReferencia: (elemento: HTMLLIElement | null) => void;
  readonly despachar: React.Dispatch<AccionSimuladorLaberinto>;
}

const OPCIONES_CAPA_RAPIDA: readonly OpcionCapaRapida[] = [
  {
    id: 'todas',
    etiqueta: 'Todas',
    detalle: 'Capas superpuestas',
  },
  {
    id: 'camino-minimo',
    etiqueta: 'Camino mín.',
    detalle: 'Menor distancia BFS',
  },
  {
    id: 'rutas-disjuntas',
    etiqueta: 'Disjuntas',
    detalle: 'Sin compartir pasillos',
  },
  {
    id: 'corte-minimo',
    etiqueta: 'Corte',
    detalle: 'Cuello de botella C',
  },
];

const CLASES_RUTA_DISJUNTA: readonly string[] = [
  'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300',
  'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300',
  'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300',
  'border-pink-300 bg-pink-50 text-pink-800 dark:border-pink-500/40 dark:bg-pink-500/15 dark:text-pink-300',
];

/**
 * Elige un par origen-destino por defecto para el formulario de nuevo pasillo
 * usando los espacios disponibles en el escenario actual.
 *
 * @param espacios Lista de espacios disponibles en el laberinto.
 * @param entradaActualId Identificador del espacio configurado como entrada.
 * @param salidaActualId Identificador del espacio configurado como salida.
 * @returns Par `{ origen, destino }` válido dentro de los espacios del escenario actual.
 */
function obtenerExtremosPorDefectoNuevoPasillo(
  espacios: readonly EspacioLaberinto[],
  entradaActualId: string,
  salidaActualId: string
): { readonly origen: string; readonly destino: string } {
  if (espacios.length === 0) {
    return { origen: '', destino: '' };
  }

  const primerEspacioId = espacios[0]?.id ?? '';
  const origenSugerido = espacios.some((espacio) => espacio.id === entradaActualId)
    ? entradaActualId
    : primerEspacioId;

  const destinoSugerido =
    espacios.find(
      (espacio) =>
        espacio.id !== origenSugerido && espacio.id !== salidaActualId
    )?.id ??
    espacios.find((espacio) => espacio.id !== origenSugerido)?.id ??
    origenSugerido;

  return {
    origen: origenSugerido,
    destino: destinoSugerido,
  };
}

/**
 * Comprueba si un pasillo coincide con el texto ingresado en el buscador rápido.
 *
 * @param pasillo Pasillo dirigido evaluado.
 * @param consulta Texto de búsqueda ingresado por el usuario.
 * @returns `true` cuando el identificador o alguno de los extremos coincide con la consulta.
 */
function coincideBusquedaPasillo(
  pasillo: PasilloDirigido,
  consulta: string
): boolean {
  const termino = consulta.trim().toLowerCase();
  if (termino.length === 0) {
    return true;
  }

  const arcoTexto = `${pasillo.origen}->${pasillo.destino}`.toLowerCase();
  const arcoFlecha = `${pasillo.origen} -> ${pasillo.destino}`.toLowerCase();
  return (
    pasillo.id.toLowerCase().includes(termino) ||
    pasillo.origen.toLowerCase().includes(termino) ||
    pasillo.destino.toLowerCase().includes(termino) ||
    arcoTexto.includes(termino) ||
    arcoFlecha.includes(termino)
  );
}

/**
 * Obtiene las clases de color coherentes con el lienzo SVG para identificar una ruta disjunta.
 *
 * @param indiceRuta Número ordinal de la ruta arista-disjunta (`1`, `2`, `3`, ...).
 * @returns Clases Tailwind compatibles con tema claro y oscuro para el badge `Rk`.
 */
function obtenerClasesBadgeRutaDisjunta(indiceRuta: number): string {
  const posicion = Math.max(0, indiceRuta - 1) % CLASES_RUTA_DISJUNTA.length;
  return CLASES_RUTA_DISJUNTA[posicion];
}

/**
 * Construye el texto de estado secundario mostrado en el pie de cada tarjeta de pasillo.
 *
 * @param activo Indica si el pasillo está habilitado para transitar.
 * @param pendienteRecalculo Indica si existen cambios pendientes sin recalcular.
 * @param tienePertenencia Indica si el pasillo integra alguna capa de la solución vigente.
 * @returns Descripción breve sobre el estado operativo del pasillo.
 */
function construirEstadoPiePasillo(
  activo: boolean,
  pendienteRecalculo: boolean,
  tienePertenencia: boolean
): string {
  if (!activo) {
    return 'Sin tránsito permitido';
  }
  if (pendienteRecalculo) {
    return 'Habilitado (pendiente de recálculo)';
  }
  return tienePertenencia ? 'Incluido en el análisis actual' : 'Tránsito disponible';
}

/**
 * Renderiza el indicador visual compacto asociado a cada capa del diagrama.
 *
 * @param capa Identificador de la capa de visualización.
 * @returns Icono decorativo alineado con la paleta del lienzo SVG.
 */
function renderizarIndicadorCapa(capa: CapaVisualizacion): React.JSX.Element | null {
  switch (capa) {
    case 'todas':
      return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-amber-400" />
          <span className="h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400" />
        </span>
      );
    case 'camino-minimo':
      return (
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 rounded-full bg-amber-500 dark:bg-amber-400"
        />
      );
    case 'rutas-disjuntas':
      return (
        <span className="inline-flex items-center gap-0.5" aria-hidden="true">
          <span className="h-2.5 w-1 rounded-xs bg-emerald-600 dark:bg-emerald-400" />
          <span className="h-2.5 w-1 rounded-xs bg-sky-600 dark:bg-sky-400" />
          <span className="h-2.5 w-1 rounded-xs bg-violet-600 dark:bg-violet-400" />
        </span>
      );
    case 'corte-minimo':
      return (
        <span
          aria-hidden="true"
          className="inline-block w-3.5 border-t-2 border-dashed border-rose-600 dark:border-rose-400"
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
 * Selector desplegable reutilizable para elegir un espacio o intersección del laberinto.
 *
 * @param props Identificador HTML, etiqueta visible, valor actual, lista de espacios y callback de cambio.
 * @returns Campo con etiqueta asociada y lista desplegable compatible con tema oscuro y claro.
 */
function SelectorEspacio({
  id,
  etiqueta,
  valor,
  espacios,
  alCambiar,
  compacto = false,
}: PropiedadesSelectorEspacio): React.JSX.Element {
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
        {espacios.map((espacio) => (
          <option
            key={espacio.id}
            value={espacio.id}
            className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
          >
            {espacio.id} — {espacio.descripcion}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Tarjeta individual de un pasillo dentro de la lista de edición.
 * Permite seleccionarlo, bloquearlo o restablecerlo, y eliminarlo solo si fue creado por el usuario.
 *
 * @param props Datos del pasillo, indicadores de pertenencia, referencia DOM y función `despachar`.
 * @returns Elemento de lista con etiquetas de rol y botones de acción.
 */
function ElementoPasilloLista({
  pasillo,
  estaSeleccionado,
  pendienteRecalculo,
  enCaminoMinimo,
  indiceRutaDisjunta,
  enCorteMinimo,
  asignarReferencia,
  despachar,
}: PropiedadesElementoPasillo): React.JSX.Element {
  const esUsuario = pasillo.agregadoPorUsuario === true;
  const tienePertenencia =
    pasillo.activo &&
    (enCaminoMinimo || indiceRutaDisjunta !== null || enCorteMinimo);
  const textoEstadoPie = construirEstadoPiePasillo(
    pasillo.activo,
    pendienteRecalculo,
    tienePertenencia
  );
  const textoEstadoCabecera = !pasillo.activo
    ? 'Bloqueado'
    : pendienteRecalculo
      ? 'Pendiente'
      : 'Activo';

  return (
    <li
      ref={asignarReferencia}
      className={`rounded-xl border p-3 transition-all ${
        estaSeleccionado
          ? 'border-sky-500 bg-sky-50/85 ring-2 ring-sky-500/25 dark:border-sky-400 dark:bg-sky-500/12 dark:ring-sky-400/30'
          : pasillo.activo
            ? 'border-slate-200 bg-slate-50/80 hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-800/60 dark:hover:border-slate-600'
            : 'border-dashed border-slate-300 bg-slate-100/70 opacity-85 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800/30 dark:hover:border-slate-600'
      }`}
    >
      <button
        type="button"
        onClick={() =>
          despachar({
            tipo: 'SELECCIONAR_PASILLO',
            pasilloId: estaSeleccionado ? null : pasillo.id,
          })
        }
        aria-pressed={estaSeleccionado}
        className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-md text-left focus:outline-none focus:ring-2 focus:ring-sky-600/30 dark:focus:ring-sky-400/35"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {pasillo.id}
          </span>
          <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
            {pasillo.origen} → {pasillo.destino}
          </span>
          {estaSeleccionado && (
            <span className="inline-flex items-center rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-sky-400 dark:text-slate-950">
              Seleccionado
            </span>
          )}
          {pasillo.activo && enCaminoMinimo && (
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
              Camino mín.
            </span>
          )}
          {pasillo.activo && indiceRutaDisjunta !== null && (
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${obtenerClasesBadgeRutaDisjunta(
                indiceRutaDisjunta
              )}`}
            >
              Ruta R{indiceRutaDisjunta}
            </span>
          )}
          {pasillo.activo && enCorteMinimo && (
            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300">
              Corte C
            </span>
          )}
          {esUsuario && (
            <span className="inline-flex items-center rounded-full border border-indigo-300 bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300">
              Usuario
            </span>
          )}
          {!pasillo.activo && (
            <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-700/70 dark:text-slate-300">
              Bloqueado
            </span>
          )}
        </div>

        <span
          className={`shrink-0 pt-0.5 font-mono text-[11px] font-medium ${
            !pasillo.activo
              ? 'text-slate-500 dark:text-slate-400'
              : pendienteRecalculo
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {textoEstadoCabecera}
        </span>
      </button>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700/70">
        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
          {textoEstadoPie}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title={
              pasillo.activo
                ? `Bloquear pasillo ${pasillo.id} (${pasillo.origen} → ${pasillo.destino})`
                : `Restablecer pasillo ${pasillo.id} (${pasillo.origen} → ${pasillo.destino})`
            }
            onClick={() =>
              despachar({
                tipo: 'ALTERNAR_ACTIVO_PASILLO',
                pasilloId: pasillo.id,
              })
            }
            className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-sky-600/25 ${
              pasillo.activo
                ? 'border-amber-300 bg-white text-amber-900 hover:bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20'
                : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
            }`}
          >
            {pasillo.activo ? 'Bloquear' : 'Restablecer'}
          </button>

          {esUsuario && (
            <button
              type="button"
              title={`Eliminar pasillo ${pasillo.id} (${pasillo.origen} → ${pasillo.destino})`}
              onClick={() =>
                despachar({
                  tipo: 'ELIMINAR_PASILLO_USUARIO',
                  pasilloId: pasillo.id,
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
 * Panel lateral para editar el laberinto en tres pestañas (`Configurar`, `Pasillos` y `Agregar`).
 * Incluye cambio de extremos, atajo de capas, lista filtrable con foco automático al elegir
 * un pasillo en el grafo, formulario de nuevas conexiones y alertas de validación.
 *
 * @param props Estado actual del simulador de laberintos y función `despachar`.
 * @returns Panel lateral con pestañas y controles del laberinto.
 */
export function PanelControlesLaberinto({
  estado,
  despachar,
}: PanelControlesLaberintoProps): React.JSX.Element {
  const extremosPorDefecto = obtenerExtremosPorDefectoNuevoPasillo(
    estado.laberinto.espacios,
    estado.laberinto.entradaId,
    estado.laberinto.salidaId
  );

  const [pestanaActiva, setPestanaActiva] =
    useState<PestanaControlLaberinto>('configurar');
  const [filtroPasillos, setFiltroPasillos] =
    useState<FiltroListaPasillos>('todos');
  const [busquedaPasillo, setBusquedaPasillo] = useState<string>('');
  const [nuevoOrigen, setNuevoOrigen] = useState<string>(
    extremosPorDefecto.origen
  );
  const [nuevoDestino, setNuevoDestino] = useState<string>(
    extremosPorDefecto.destino
  );
  const [pasilloRecienAgregado, setPasilloRecienAgregado] =
    useState<PasilloDirigido | null>(null);

  const escenarioPrevioRef = useRef(estado.escenarioActualId);
  const referenciasPasillosRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const pasilloSeleccionadoPrevioRef = useRef<string | null>(
    estado.pasilloSeleccionadoId
  );
  const pendienteScrollPasilloRef = useRef<string | null>(null);
  const conteoPasillosAlEnviarRef = useRef<number | null>(null);

  const pasillosCaminoMinimo = useMemo(() => {
    if (!estado.resultado.caminoMinimo.existe) {
      return new Set<string>();
    }
    return new Set<string>(estado.resultado.caminoMinimo.pasilloIds);
  }, [estado.resultado.caminoMinimo]);

  const mapaRutaDisjuntaPorPasillo = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const camino of estado.resultado.caminosDisjuntos.caminos) {
      for (const pasilloId of camino.pasilloIds) {
        mapa.set(pasilloId, camino.indice);
      }
    }
    return mapa;
  }, [estado.resultado.caminosDisjuntos.caminos]);

  const pasillosCorteMinimo = useMemo(
    () =>
      new Set<string>(
        estado.resultado.corteMinimo.pasillosCorte.map((pasillo) => pasillo.id)
      ),
    [estado.resultado.corteMinimo.pasillosCorte]
  );

  const contextoFiltroRef = useRef({
    filtroPasillos,
    busquedaPasillo,
    pasillos: estado.laberinto.pasillos,
    pasillosCorteMinimo,
  });

  useEffect(() => {
    contextoFiltroRef.current = {
      filtroPasillos,
      busquedaPasillo,
      pasillos: estado.laberinto.pasillos,
      pasillosCorteMinimo,
    };
  }, [
    filtroPasillos,
    busquedaPasillo,
    estado.laberinto.pasillos,
    pasillosCorteMinimo,
  ]);

  useEffect(() => {
    const idsEspacios = new Set(
      estado.laberinto.espacios.map((espacio) => espacio.id)
    );
    const cambioEscenario =
      escenarioPrevioRef.current !== estado.escenarioActualId;

    if (
      cambioEscenario ||
      !idsEspacios.has(nuevoOrigen) ||
      !idsEspacios.has(nuevoDestino)
    ) {
      escenarioPrevioRef.current = estado.escenarioActualId;
      const sugeridos = obtenerExtremosPorDefectoNuevoPasillo(
        estado.laberinto.espacios,
        estado.laberinto.entradaId,
        estado.laberinto.salidaId
      );
      setNuevoOrigen(sugeridos.origen);
      setNuevoDestino(sugeridos.destino);
      if (cambioEscenario) {
        setFiltroPasillos('todos');
        setBusquedaPasillo('');
        setPasilloRecienAgregado(null);
      }
    }
  }, [
    estado.escenarioActualId,
    estado.laberinto.espacios,
    estado.laberinto.entradaId,
    estado.laberinto.salidaId,
    nuevoOrigen,
    nuevoDestino,
  ]);

  // Detecta cuando un nuevo pasillo enviado desde el formulario se incorporó con éxito.
  useEffect(() => {
    const conteoPrevio = conteoPasillosAlEnviarRef.current;
    if (conteoPrevio === null) {
      return;
    }

    conteoPasillosAlEnviarRef.current = null;
    if (
      estado.ultimoError === null &&
      estado.laberinto.pasillos.length > conteoPrevio
    ) {
      const ultimoPasillo =
        estado.laberinto.pasillos[estado.laberinto.pasillos.length - 1] ?? null;
      setPasilloRecienAgregado(ultimoPasillo);
    } else {
      setPasilloRecienAgregado(null);
    }
  }, [estado.laberinto.pasillos, estado.ultimoError]);

  // Al cambiar el pasillo seleccionado (ej. clic en una flecha del SVG), salta a Pasillos y enfoca el ítem.
  useEffect(() => {
    const previo = pasilloSeleccionadoPrevioRef.current;
    const actual = estado.pasilloSeleccionadoId;
    pasilloSeleccionadoPrevioRef.current = actual;

    if (actual === null || actual === previo) {
      return;
    }

    const {
      filtroPasillos: filtroActual,
      busquedaPasillo: busquedaActual,
      pasillos,
      pasillosCorteMinimo: corteActual,
    } = contextoFiltroRef.current;

    const pasilloObjetivo = pasillos.find((pasillo) => pasillo.id === actual);
    if (pasilloObjetivo !== undefined) {
      if (
        (filtroActual === 'activos' && !pasilloObjetivo.activo) ||
        (filtroActual === 'corte' &&
          (!pasilloObjetivo.activo || !corteActual.has(actual)))
      ) {
        setFiltroPasillos('todos');
      }
      if (
        busquedaActual.trim().length > 0 &&
        !coincideBusquedaPasillo(pasilloObjetivo, busquedaActual)
      ) {
        setBusquedaPasillo('');
      }
    }

    pendienteScrollPasilloRef.current = actual;
    setPestanaActiva('pasillos');
  }, [estado.pasilloSeleccionadoId]);

  const { pasillosActivos, pasillosBloqueados, cantidadEnCorte } = useMemo(() => {
    let activos = 0;
    let bloqueados = 0;
    let enCorte = 0;
    for (const pasillo of estado.laberinto.pasillos) {
      if (pasillo.activo) {
        activos += 1;
        if (pasillosCorteMinimo.has(pasillo.id)) {
          enCorte += 1;
        }
      } else {
        bloqueados += 1;
      }
    }
    return {
      pasillosActivos: activos,
      pasillosBloqueados: bloqueados,
      cantidadEnCorte: enCorte,
    };
  }, [estado.laberinto.pasillos, pasillosCorteMinimo]);

  const pasillosFiltrados = useMemo(() => {
    return estado.laberinto.pasillos.filter((pasillo) => {
      if (filtroPasillos === 'activos' && !pasillo.activo) {
        return false;
      }
      if (
        filtroPasillos === 'corte' &&
        (!pasillo.activo || !pasillosCorteMinimo.has(pasillo.id))
      ) {
        return false;
      }
      return coincideBusquedaPasillo(pasillo, busquedaPasillo);
    });
  }, [
    estado.laberinto.pasillos,
    filtroPasillos,
    pasillosCorteMinimo,
    busquedaPasillo,
  ]);

  // Ejecuta el desplazamiento suave una vez que la pestaña Pasillos montó el elemento destino.
  useEffect(() => {
    if (pestanaActiva !== 'pasillos') {
      return;
    }

    const pasilloObjetivoId = pendienteScrollPasilloRef.current;
    if (pasilloObjetivoId === null) {
      return;
    }

    const elementoPasillo =
      referenciasPasillosRef.current.get(pasilloObjetivoId);
    if (elementoPasillo !== undefined) {
      pendienteScrollPasilloRef.current = null;
      elementoPasillo.scrollIntoView?.({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [pestanaActiva, estado.pasilloSeleccionadoId, pasillosFiltrados]);

  const pasilloSeleccionado = useMemo(
    () =>
      estado.pasilloSeleccionadoId !== null
        ? (estado.laberinto.pasillos.find(
            (pasillo) => pasillo.id === estado.pasilloSeleccionadoId
          ) ?? null)
        : null,
    [estado.laberinto.pasillos, estado.pasilloSeleccionadoId]
  );

  const manejarIrAEditarPasillo = (pasilloObjetivo: PasilloDirigido): void => {
    if (
      (filtroPasillos === 'activos' && !pasilloObjetivo.activo) ||
      (filtroPasillos === 'corte' &&
        (!pasilloObjetivo.activo || !pasillosCorteMinimo.has(pasilloObjetivo.id)))
    ) {
      setFiltroPasillos('todos');
    }
    if (
      busquedaPasillo.trim().length > 0 &&
      !coincideBusquedaPasillo(pasilloObjetivo, busquedaPasillo)
    ) {
      setBusquedaPasillo('');
    }
    pendienteScrollPasilloRef.current = pasilloObjetivo.id;
    setPestanaActiva('pasillos');
  };

  const manejarAgregarPasillo = (
    evento: React.FormEvent<HTMLFormElement>
  ): void => {
    evento.preventDefault();
    conteoPasillosAlEnviarRef.current = estado.laberinto.pasillos.length;
    setPasilloRecienAgregado(null);

    despachar({
      tipo: 'AGREGAR_PASILLO',
      origen: nuevoOrigen,
      destino: nuevoDestino,
    });
  };

  return (
    <aside
      aria-label="Controles y edición interactiva del laberinto"
      className="flex flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900/95"
    >
      {/* Cabecera compacta del sidebar */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
            Controles del laberinto
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Extremos, capas, pasillos y nuevas conexiones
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
        aria-label="Secciones de control del laberinto"
        className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950/70"
      >
        <button
          id="tab-laberinto-configurar"
          type="button"
          role="tab"
          aria-selected={pestanaActiva === 'configurar'}
          aria-controls="panel-laberinto-configurar"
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
          id="tab-laberinto-pasillos"
          type="button"
          role="tab"
          aria-selected={pestanaActiva === 'pasillos'}
          aria-controls="panel-laberinto-pasillos"
          onClick={() => setPestanaActiva('pasillos')}
          className={`flex cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            pestanaActiva === 'pasillos'
              ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <span className="truncate">Pasillos</span>
          <span
            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums ${
              pestanaActiva === 'pasillos'
                ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200'
                : 'bg-slate-200/90 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {estado.laberinto.pasillos.length}
          </span>
        </button>

        <button
          id="tab-laberinto-agregar"
          type="button"
          role="tab"
          aria-selected={pestanaActiva === 'agregar'}
          aria-controls="panel-laberinto-agregar"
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
          id="panel-laberinto-configurar"
          role="tabpanel"
          aria-labelledby="tab-laberinto-configurar"
          className="space-y-4"
        >
          {/* Selectores Entrada (s) y Salida (t) */}
          <section
            aria-labelledby="subtitulo-extremos-laberinto"
            className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700/80 dark:bg-slate-800/60"
          >
            <h3
              id="subtitulo-extremos-laberinto"
              className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Extremos del recorrido
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <SelectorEspacio
                id="selector-entrada-laberinto"
                etiqueta="Entrada (s)"
                valor={estado.laberinto.entradaId}
                espacios={estado.laberinto.espacios}
                alCambiar={(entradaId) =>
                  despachar({
                    tipo: 'CAMBIAR_EXTREMOS',
                    entradaId,
                    salidaId: estado.laberinto.salidaId,
                  })
                }
              />
              <SelectorEspacio
                id="selector-salida-laberinto"
                etiqueta="Salida (t)"
                valor={estado.laberinto.salidaId}
                espacios={estado.laberinto.espacios}
                alCambiar={(salidaId) =>
                  despachar({
                    tipo: 'CAMBIAR_EXTREMOS',
                    entradaId: estado.laberinto.entradaId,
                    salidaId,
                  })
                }
              />
            </div>
          </section>

          {/* Selector rápido de capa visual */}
          <section
            aria-labelledby="subtitulo-capa-rapida-laberinto"
            className="space-y-2"
          >
            <h3
              id="subtitulo-capa-rapida-laberinto"
              className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
            >
              Capa visual
            </h3>
            <div
              role="radiogroup"
              aria-label="Selector rápido de capa visual"
              className="grid grid-cols-2 gap-2"
            >
              {OPCIONES_CAPA_RAPIDA.map((opcion) => {
                const seleccionada = estado.capaActiva === opcion.id;
                return (
                  <button
                    key={opcion.id}
                    type="button"
                    role="radio"
                    aria-checked={seleccionada}
                    onClick={() =>
                      despachar({
                        tipo: 'CAMBIAR_CAPA',
                        capa: opcion.id,
                      })
                    }
                    className={`flex cursor-pointer flex-col items-start justify-between gap-1 rounded-xl border px-3 py-2 text-left transition-all focus:outline-none focus:ring-2 focus:ring-sky-600/30 dark:focus:ring-sky-400/35 ${
                      seleccionada
                        ? 'border-sky-600 bg-sky-50/90 text-sky-950 ring-1 ring-sky-600/35 shadow-xs dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-100 dark:ring-1 dark:ring-sky-400/45 dark:shadow-[0_0_16px_-4px_rgba(56,189,248,0.45)]'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100/80 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold">
                        {opcion.etiqueta}
                      </span>
                      {renderizarIndicadorCapa(opcion.id)}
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

          {/* Resumen rápido del estado del laberinto */}
          <section
            aria-labelledby="subtitulo-resumen-laberinto"
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-700/80 dark:bg-slate-800/50"
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                id="subtitulo-resumen-laberinto"
                className="text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"
              >
                Estado del laberinto
              </h3>
              {estado.pendienteRecalculo && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                  Último cálculo
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-700/80 dark:bg-slate-900/70">
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  Espacios
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {estado.laberinto.espacios.length} ({estado.laberinto.entradaId}{' '}
                  → {estado.laberinto.salidaId})
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-700/80 dark:bg-slate-900/70">
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  Pasillos
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {pasillosActivos} act. · {pasillosBloqueados} bloq.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-700/80 dark:bg-slate-900/70">
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  Camino mínimo
                </p>
                <p
                  className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                    estado.resultado.caminoMinimo.existe
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {estado.resultado.caminoMinimo.existe
                    ? `${estado.resultado.caminoMinimo.longitud} ${
                        estado.resultado.caminoMinimo.longitud === 1
                          ? 'paso'
                          : 'pasos'
                      }`
                    : 'Sin camino'}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 dark:border-slate-700/80 dark:bg-slate-900/70">
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  Disjuntas y corte
                </p>
                <p className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  k* = {estado.resultado.caminosDisjuntos.cantidadMaxima} · |C| ={' '}
                  {estado.resultado.corteMinimo.cardinalidad}
                </p>
              </div>
            </div>
          </section>

          {/* Mini-tarjeta rápida del pasillo seleccionado */}
          {pasilloSeleccionado !== null && (
            <section
              aria-label="Pasillo seleccionado en el diagrama"
              className="space-y-2.5 rounded-xl border border-sky-300 bg-sky-50/80 p-3 dark:border-sky-500/40 dark:bg-sky-500/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-sky-800 dark:text-sky-300">
                    Pasillo seleccionado
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-sky-300/80 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-900 dark:border-sky-500/35 dark:bg-slate-900 dark:text-slate-100">
                      {pasilloSeleccionado.id}
                    </span>
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {pasilloSeleccionado.origen} → {pasilloSeleccionado.destino}
                    </span>
                  </div>
                </div>

                <span className="shrink-0 rounded-md border border-sky-300/80 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 dark:border-sky-500/35 dark:bg-slate-900 dark:text-slate-200">
                  {pasilloSeleccionado.activo ? 'Activo' : 'Bloqueado'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    despachar({
                      tipo: 'SELECCIONAR_PASILLO',
                      pasilloId: null,
                    })
                  }
                  className="cursor-pointer rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-xs font-medium text-sky-900 transition-colors hover:bg-sky-100/70 focus:outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-sky-500/35 dark:bg-slate-900/70 dark:text-sky-200 dark:hover:bg-slate-800"
                >
                  Deseleccionar
                </button>
                <button
                  type="button"
                  onClick={() => manejarIrAEditarPasillo(pasilloSeleccionado)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                >
                  <span>Ir a editar en Pasillos</span>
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

      {/* Pestaña 2: Pasillos (N) */}
      {pestanaActiva === 'pasillos' && (
        <div
          id="panel-laberinto-pasillos"
          role="tabpanel"
          aria-labelledby="tab-laberinto-pasillos"
          className="space-y-3"
        >
          {/* Resumen y deselección rápida */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {pasillosActivos}
              </span>{' '}
              activos ·{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {pasillosBloqueados}
              </span>{' '}
              bloqueados
            </p>

            {estado.pasilloSeleccionadoId !== null && (
              <button
                type="button"
                onClick={() =>
                  despachar({ tipo: 'SELECCIONAR_PASILLO', pasilloId: null })
                }
                className="cursor-pointer rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-600/25 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Deseleccionar ({estado.pasilloSeleccionadoId})
              </button>
            )}
          </div>

          {/* Filtros (Todos | Activos | Corte) + buscador rápido */}
          <div className="space-y-2">
            <div
              role="group"
              aria-label="Filtrar pasillos"
              className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700/80 dark:bg-slate-800/60"
            >
              {(
                [
                  {
                    id: 'todos',
                    etiqueta: `Todos (${estado.laberinto.pasillos.length})`,
                  },
                  { id: 'activos', etiqueta: `Activos (${pasillosActivos})` },
                  { id: 'corte', etiqueta: `Corte (${cantidadEnCorte})` },
                ] as const
              ).map((opcionFiltro) => {
                const activo = filtroPasillos === opcionFiltro.id;
                return (
                  <button
                    key={opcionFiltro.id}
                    type="button"
                    aria-pressed={activo}
                    onClick={() => setFiltroPasillos(opcionFiltro.id)}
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
              <label htmlFor="buscador-pasillos-laberinto" className="sr-only">
                Buscar pasillo por identificador o espacio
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
                id="buscador-pasillos-laberinto"
                type="text"
                value={busquedaPasillo}
                onChange={(evento) => setBusquedaPasillo(evento.target.value)}
                placeholder="Buscar por pasillo o espacio (ej. a10, P1)..."
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/20 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-slate-800"
              />
              {busquedaPasillo.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBusquedaPasillo('')}
                  aria-label="Limpiar búsqueda de pasillos"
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

          {/* Lista de pasillos */}
          <ul
            aria-label="Lista de pasillos del laberinto"
            className="max-h-[28rem] space-y-2.5 overflow-y-auto pr-1"
          >
            {pasillosFiltrados.length === 0 ? (
              <li className="space-y-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-5 text-center text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
                <p>
                  {estado.laberinto.pasillos.length === 0
                    ? 'No hay pasillos registrados en el laberinto actual.'
                    : 'No hay pasillos que coincidan con el filtro aplicado.'}
                </p>
                {estado.laberinto.pasillos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFiltroPasillos('todos');
                      setBusquedaPasillo('');
                    }}
                    className="cursor-pointer rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Mostrar todos los pasillos
                  </button>
                )}
              </li>
            ) : (
              pasillosFiltrados.map((pasillo) => (
                <ElementoPasilloLista
                  key={pasillo.id}
                  pasillo={pasillo}
                  estaSeleccionado={estado.pasilloSeleccionadoId === pasillo.id}
                  pendienteRecalculo={estado.pendienteRecalculo}
                  enCaminoMinimo={pasillosCaminoMinimo.has(pasillo.id)}
                  indiceRutaDisjunta={
                    mapaRutaDisjuntaPorPasillo.get(pasillo.id) ?? null
                  }
                  enCorteMinimo={pasillosCorteMinimo.has(pasillo.id)}
                  asignarReferencia={(nodoDom) => {
                    if (nodoDom !== null) {
                      referenciasPasillosRef.current.set(pasillo.id, nodoDom);
                    } else {
                      referenciasPasillosRef.current.delete(pasillo.id);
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
          id="panel-laberinto-agregar"
          role="tabpanel"
          aria-labelledby="tab-laberinto-agregar"
          className="space-y-3.5"
        >
          <form
            onSubmit={manejarAgregarPasillo}
            noValidate
            className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700/80 dark:bg-slate-800/60"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                Agregar nuevo pasillo dirigido
              </h3>
              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                u → v
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <SelectorEspacio
                id="nuevo-pasillo-origen"
                etiqueta="Desde"
                valor={nuevoOrigen}
                espacios={estado.laberinto.espacios}
                alCambiar={(valor) => {
                  setNuevoOrigen(valor);
                  setPasilloRecienAgregado(null);
                }}
                compacto
              />
              <SelectorEspacio
                id="nuevo-pasillo-destino"
                etiqueta="Hacia"
                valor={nuevoDestino}
                espacios={estado.laberinto.espacios}
                alCambiar={(valor) => {
                  setNuevoDestino(valor);
                  setPasilloRecienAgregado(null);
                }}
                compacto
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
              <span>Agregar pasillo</span>
            </button>
          </form>

          {pasilloRecienAgregado !== null && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-100"
            >
              <p>
                Pasillo{' '}
                <span className="font-mono font-semibold">
                  {pasilloRecienAgregado.id} ({pasilloRecienAgregado.origen} →{' '}
                  {pasilloRecienAgregado.destino})
                </span>{' '}
                agregado.
              </p>
              <button
                type="button"
                onClick={() => {
                  despachar({
                    tipo: 'SELECCIONAR_PASILLO',
                    pasilloId: pasilloRecienAgregado.id,
                  });
                  manejarIrAEditarPasillo(pasilloRecienAgregado);
                }}
                className="cursor-pointer rounded-md border border-emerald-400/70 bg-white px-2 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-slate-900/60 dark:text-emerald-200 dark:hover:bg-slate-800"
              >
                Ver en Pasillos
              </button>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Reglas de validez:
            </span>{' '}
            Sin lazos, sin repetidos y sin arcos recíprocos, incluso contra
            pasillos bloqueados.
          </div>
        </div>
      )}
    </aside>
  );
}
