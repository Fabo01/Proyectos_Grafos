import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { compararConfiguracionesLaberinto } from '../aplicacion/comparadorEscenarios';
import {
  descargarPngDesdeSvg,
  descargarSvg,
} from '../aplicacion/exportadorImagen';
import { construirModeloVistaLaberinto } from '../aplicacion/modeloVistaLaberinto';
import {
  crearEstadoInicialLaberinto,
  reductorLaberinto,
} from '../aplicacion/reductorLaberinto';
import { ESCENARIOS_LABERINTO } from '../datos/escenarios';
import type { IdEscenarioLaberinto } from '../dominio/tipos';
import { BarraSuperior } from './componentes/BarraSuperior';
import { LienzoLaberintoSvg } from './componentes/LienzoLaberintoSvg';
import { ModalComparadorConfiguraciones } from './componentes/ModalComparadorConfiguraciones';
import { PanelControlesLaberinto } from './componentes/PanelControlesLaberinto';
import { PanelResultadosLaberinto } from './componentes/PanelResultadosLaberinto';
import { PanelVerificacion } from './componentes/PanelVerificacion';
import { SelectorCapas } from './componentes/SelectorCapas';
import {
  COLOR_FONDO_EXPORTACION,
  TEMA_INICIAL,
  type TemaInterfaz,
} from './tema';

const ESCENARIO_INICIAL_POR_DEFECTO: IdEscenarioLaberinto = 'preset1-inicial';

type PestanaInferiorLaberinto = 'resultados' | 'verificacion';

/**
 * Componente principal del simulador de laberintos y rutas alternativas.
 * Organiza el espacio de trabajo con barra superior (escenarios, tema oscuro/claro y exportación),
 * franja compacta de métricas, selector de capas sobre el grafo SVG, panel inferior con pestañas
 * de resultados y verificación en `G - C`, panel lateral de edición y modal comparador.
 *
 * @returns Interfaz completa de la aplicación en tema oscuro o claro.
 */
export function App() {
  const [estado, despachar] = useReducer(
    reductorLaberinto,
    ESCENARIO_INICIAL_POR_DEFECTO,
    crearEstadoInicialLaberinto
  );
  const [tema, setTema] = useState<TemaInterfaz>(TEMA_INICIAL);
  const [pestanaInferior, setPestanaInferior] =
    useState<PestanaInferiorLaberinto>('resultados');
  const [detalleEscenarioAbierto, setDetalleEscenarioAbierto] = useState(false);
  const [comparadorAbierto, setComparadorAbierto] = useState(false);
  const [errorExportacion, setErrorExportacion] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const panelInferiorRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const raizDocumento = document.documentElement;
    raizDocumento.classList.toggle('dark', tema === 'oscuro');
    raizDocumento.style.colorScheme = tema === 'oscuro' ? 'dark' : 'light';

    return () => {
      raizDocumento.classList.remove('dark');
      raizDocumento.style.colorScheme = '';
    };
  }, [tema]);

  const modeloVista = useMemo(
    () =>
      construirModeloVistaLaberinto(
        estado.laberinto,
        estado.resultado,
        estado.capaActiva,
        estado.pasilloSeleccionadoId
      ),
    [
      estado.laberinto,
      estado.resultado,
      estado.capaActiva,
      estado.pasilloSeleccionadoId,
    ]
  );

  const filasComparacion = useMemo(() => compararConfiguracionesLaberinto(), []);

  const escenarioActual = useMemo(
    () =>
      ESCENARIOS_LABERINTO.find(
        (item) => item.id === estado.escenarioActualId
      ) ?? ESCENARIOS_LABERINTO[0],
    [estado.escenarioActualId]
  );

  const pasillosActivosCount = useMemo(
    () => estado.laberinto.pasillos.filter((pasillo) => pasillo.activo).length,
    [estado.laberinto.pasillos]
  );

  const { caminoMinimo, caminosDisjuntos, corteMinimo, verificacion } =
    estado.resultado;

  const chequeosAprobados = [
    verificacion.caminoMinimoValido,
    verificacion.caminosRespetanSentidoYActivos,
    verificacion.sinPasillosCompartidos,
    verificacion.cardinalidadCoincideConCorte,
    verificacion.corteDesconectaLaberinto,
    verificacion.casoDesconexionConsistente,
  ].filter(Boolean).length;
  const verificacionAprobada =
    verificacion.todoValido && chequeosAprobados === 6;

  const manejarExportarSvg = (): void => {
    if (svgRef.current === null) {
      setErrorExportacion(
        'No se encontró el diagrama SVG en pantalla para exportar.'
      );
      return;
    }

    try {
      setErrorExportacion(null);
      descargarSvg(
        svgRef.current,
        `proyecto1-${estado.escenarioActualId}-${estado.capaActiva}`,
        COLOR_FONDO_EXPORTACION[tema]
      );
    } catch (error) {
      setErrorExportacion(
        error instanceof Error
          ? error.message
          : 'No fue posible exportar el diagrama en formato SVG.'
      );
    }
  };

  const manejarExportarPng = (): void => {
    if (svgRef.current === null) {
      setErrorExportacion(
        'No se encontró el diagrama SVG en pantalla para exportar.'
      );
      return;
    }

    setErrorExportacion(null);
    void descargarPngDesdeSvg(
      svgRef.current,
      `proyecto1-${estado.escenarioActualId}-${estado.capaActiva}`,
      2,
      COLOR_FONDO_EXPORTACION[tema]
    ).catch((error: unknown) => {
      setErrorExportacion(
        error instanceof Error
          ? error.message
          : 'No fue posible exportar el diagrama en formato PNG.'
      );
    });
  };

  const manejarIrAVerificacion = (): void => {
    setPestanaInferior('verificacion');
    panelInferiorRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      block: 'nearest',
    });
  };

  return (
    <div
      className={`${
        tema === 'oscuro' ? 'dark ' : ''
      }min-h-screen bg-slate-100 text-slate-900 transition-colors dark:bg-[#0b1120] dark:text-slate-100`}
    >
      <BarraSuperior
        escenarioActualId={estado.escenarioActualId}
        escenarios={ESCENARIOS_LABERINTO}
        pendienteRecalculo={estado.pendienteRecalculo}
        recalculoAutomatico={estado.recalculoAutomatico}
        tema={tema}
        alCambiarEscenario={(escenarioId) =>
          despachar({ tipo: 'CARGAR_ESCENARIO', escenarioId })
        }
        alRestaurarEscenario={() => despachar({ tipo: 'RESTAURAR_ESCENARIO' })}
        alRecalcular={() => despachar({ tipo: 'RECALCULAR' })}
        alAlternarRecalculoAutomatico={() =>
          despachar({ tipo: 'ALTERNAR_RECALCULO_AUTOMATICO' })
        }
        alAbrirComparador={() => setComparadorAbierto(true)}
        alExportarSvg={manejarExportarSvg}
        alExportarPng={manejarExportarPng}
        alAlternarTema={() =>
          setTema((temaActual) =>
            temaActual === 'oscuro' ? 'claro' : 'oscuro'
          )
        }
      />

      <main className="mx-auto max-w-[1680px] px-4 py-4 sm:px-6">
        {errorExportacion !== null && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-950 dark:border-rose-500/40 dark:bg-rose-950/60 dark:text-rose-100 sm:text-sm"
          >
            <span>{errorExportacion}</span>
            <button
              type="button"
              onClick={() => setErrorExportacion(null)}
              className="shrink-0 cursor-pointer rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-900 transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 dark:border-rose-500/40 dark:bg-rose-900/50 dark:text-rose-100 dark:hover:bg-rose-900"
            >
              Cerrar
            </button>
          </div>
        )}

        {escenarioActual !== undefined && (
          <section
            aria-label="Resumen del escenario activo y métricas clave"
            className="mb-4 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900/95"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Información compacta del escenario + detalle desplegable */}
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="shrink-0 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-900 dark:border-sky-500/35 dark:bg-sky-500/15 dark:text-sky-300">
                  {escenarioActual.nombre}
                </span>
                <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {escenarioActual.subtitulo}
                </h2>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono tabular-nums dark:border-slate-700/80 dark:bg-slate-800/80">
                    |V| = {estado.laberinto.espacios.length}
                  </span>
                  <span
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono tabular-nums dark:border-slate-700/80 dark:bg-slate-800/80"
                    title={`${pasillosActivosCount} activos de ${estado.laberinto.pasillos.length} totales`}
                  >
                    |E| = {estado.laberinto.pasillos.length} (
                    {pasillosActivosCount} activos)
                  </span>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono dark:border-slate-700/80 dark:bg-slate-800/80">
                    {estado.laberinto.entradaId} → {estado.laberinto.salidaId}
                  </span>
                </div>

                <button
                  type="button"
                  aria-expanded={detalleEscenarioAbierto}
                  aria-controls="detalle-escenario-activo"
                  onClick={() =>
                    setDetalleEscenarioAbierto((anterior) => !anterior)
                  }
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <span aria-hidden="true" className="font-mono font-semibold">
                    ?
                  </span>
                  <span>Detalle</span>
                </button>
              </div>

              {/* Métricas principales del escenario */}
              <div className="flex flex-wrap items-center gap-2">
                {caminoMinimo.existe ? (
                  <div className="flex items-baseline gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-2.5 py-1 dark:border-amber-500/25 dark:bg-amber-500/10">
                    <span className="text-[11px] font-medium text-amber-900/85 dark:text-amber-200/85">
                      Camino d<sub>G</sub>
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-amber-950 dark:text-amber-300">
                      {caminoMinimo.longitud}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300/80">
                      {caminoMinimo.longitud === 1 ? 'arco' : 'arcos'}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1.5 rounded-xl border border-rose-300/80 bg-rose-50/80 px-2.5 py-1 dark:border-rose-500/35 dark:bg-rose-500/10">
                    <span className="text-[11px] font-medium text-rose-900/85 dark:text-rose-200/85">
                      Camino d<sub>G</sub>
                    </span>
                    <span className="text-xs font-bold text-rose-950 dark:text-rose-300">
                      Sin camino
                    </span>
                  </div>
                )}

                <div className="flex items-baseline gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-1 dark:border-emerald-500/25 dark:bg-emerald-500/10">
                  <span className="text-[11px] font-medium text-emerald-900/85 dark:text-emerald-200/85">
                    Disjuntas k*
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-emerald-950 dark:text-emerald-300">
                    {caminosDisjuntos.cantidadMaxima}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/70 px-2.5 py-1 dark:border-rose-500/25 dark:bg-rose-500/10">
                  <span className="text-[11px] font-medium text-rose-900/85 dark:text-rose-200/85">
                    Corte |C|
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-rose-950 dark:text-rose-300">
                    {corteMinimo.cardinalidad}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={manejarIrAVerificacion}
                  title="Ir a la pestaña Verificación (G − C)"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    verificacionAprobada
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 focus-visible:outline-emerald-500 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
                      : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 focus-visible:outline-rose-500 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25'
                  }`}
                >
                  <span className="text-[11px] font-medium opacity-85">
                    Verificación
                  </span>
                  <span className="font-mono font-bold tabular-nums">
                    {verificacionAprobada
                      ? `${chequeosAprobados}/6 ✓`
                      : 'Alerta'}
                  </span>
                </button>
              </div>
            </div>

            {detalleEscenarioAbierto && (
              <p
                id="detalle-escenario-activo"
                className="mt-2.5 border-t border-slate-200 pt-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300"
              >
                {escenarioActual.descripcion}
              </p>
            )}
          </section>
        )}

        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
          {/* Columna izquierda: selector de capas, grafo SVG y panel inferior con pestañas */}
          <div className="flex min-w-0 flex-col gap-4">
            <SelectorCapas
              capaActiva={estado.capaActiva}
              alCambiarCapa={(capa) => despachar({ tipo: 'CAMBIAR_CAPA', capa })}
            />

            <LienzoLaberintoSvg
              modeloVista={modeloVista}
              pendienteRecalculo={estado.pendienteRecalculo}
              tema={tema}
              svgRef={svgRef}
              alSeleccionarPasillo={(pasilloId) =>
                despachar({ tipo: 'SELECCIONAR_PASILLO', pasilloId })
              }
              alMoverEspacio={(espacioId, x, y) =>
                despachar({ tipo: 'MOVER_ESPACIO', espacioId, x, y })
              }
            />

            <section
              ref={panelInferiorRef}
              aria-label="Resultados, rutas disjuntas y verificación en G menos C"
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900/95"
            >
              <div className="border-b border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/95 sm:px-4">
                <div
                  role="tablist"
                  aria-label="Vistas de análisis del laberinto"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <button
                    id="tab-inferior-resultados"
                    type="button"
                    role="tab"
                    aria-selected={pestanaInferior === 'resultados'}
                    aria-controls="panel-inferior-resultados"
                    onClick={() => setPestanaInferior('resultados')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      pestanaInferior === 'resultados'
                        ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>Resultados y Rutas</span>
                  </button>

                  <button
                    id="tab-inferior-verificacion"
                    type="button"
                    role="tab"
                    aria-selected={pestanaInferior === 'verificacion'}
                    aria-controls="panel-inferior-verificacion"
                    onClick={() => setPestanaInferior('verificacion')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      pestanaInferior === 'verificacion'
                        ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>Verificación (G − C)</span>
                    <span
                      className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold tabular-nums ${
                        verificacionAprobada
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                      }`}
                    >
                      {verificacionAprobada
                        ? `${chequeosAprobados}/6 ✓`
                        : `${chequeosAprobados}/6`}
                    </span>
                  </button>
                </div>
              </div>

              {pestanaInferior === 'resultados' && (
                <div
                  id="panel-inferior-resultados"
                  role="tabpanel"
                  aria-labelledby="tab-inferior-resultados"
                >
                  <PanelResultadosLaberinto
                    resultado={estado.resultado}
                    pendienteRecalculo={estado.pendienteRecalculo}
                    pasilloSeleccionadoId={estado.pasilloSeleccionadoId}
                    alSeleccionarPasillo={(pasilloId) =>
                      despachar({ tipo: 'SELECCIONAR_PASILLO', pasilloId })
                    }
                  />
                </div>
              )}

              {pestanaInferior === 'verificacion' && (
                <div
                  id="panel-inferior-verificacion"
                  role="tabpanel"
                  aria-labelledby="tab-inferior-verificacion"
                >
                  <PanelVerificacion
                    resultado={estado.resultado}
                    pendienteRecalculo={estado.pendienteRecalculo}
                  />
                </div>
              )}
            </section>
          </div>

          {/* Columna derecha: panel lateral de controles con 3 pestañas */}
          <div className="xl:sticky xl:top-16 xl:max-h-[calc(100vh-5rem)] xl:overflow-y-auto">
            <PanelControlesLaberinto estado={estado} despachar={despachar} />
          </div>
        </div>
      </main>

      <ModalComparadorConfiguraciones
        abierto={comparadorAbierto}
        filas={filasComparacion}
        escenarioActivoId={estado.escenarioActualId}
        alCerrar={() => setComparadorAbierto(false)}
        alCargarEscenario={(escenarioId) => {
          despachar({ tipo: 'CARGAR_ESCENARIO', escenarioId });
          setComparadorAbierto(false);
        }}
      />
    </div>
  );
}

export default App;
