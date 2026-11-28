import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { compararConfiguracionesRed } from '../aplicacion/comparadorEscenarios';
import {
  descargarPngDesdeSvg,
  descargarSvg,
} from '../aplicacion/exportadorImagen';
import { construirModeloVistaRed } from '../aplicacion/modeloVistaRed';
import {
  crearEstadoInicialRed,
  reductorRed,
} from '../aplicacion/reductorRed';
import { ESCENARIOS_RED } from '../datos/escenarios';
import type { IdEscenarioRed } from '../dominio/tipos';
import { BarraSuperior } from './componentes/BarraSuperior';
import { LienzoRedSvg } from './componentes/LienzoRedSvg';
import { ModalComparadorConfiguraciones } from './componentes/ModalComparadorConfiguraciones';
import { PanelControlesRed } from './componentes/PanelControlesRed';
import { PanelPasosAumento } from './componentes/PanelPasosAumento';
import { PanelResultadosFlujo } from './componentes/PanelResultadosFlujo';
import { PanelVerificacion } from './componentes/PanelVerificacion';
import {
  COLOR_FONDO_EXPORTACION,
  TEMA_INICIAL,
  type TemaInterfaz,
} from './tema';

const ESCENARIO_INICIAL_POR_DEFECTO: IdEscenarioRed = 'preset1-inicial';

type PestanaInferiorRed = 'resultados' | 'pasos' | 'verificacion';

/**
 * Componente principal de la aplicación web del simulador de red de paquetes.
 * Reúne la barra superior, el resumen del escenario con sus métricas clave, el diagrama SVG,
 * el panel inferior con pestañas de resultados, pasos y verificación, los controles laterales
 * y el modal comparador de configuraciones.
 *
 * @returns Interfaz completa del simulador con soporte para tema oscuro y claro.
 */
export function App() {
  const [estado, despachar] = useReducer(
    reductorRed,
    ESCENARIO_INICIAL_POR_DEFECTO,
    crearEstadoInicialRed
  );
  const [tema, setTema] = useState<TemaInterfaz>(TEMA_INICIAL);
  const [pestanaInferior, setPestanaInferior] =
    useState<PestanaInferiorRed>('resultados');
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
      construirModeloVistaRed(estado.red, estado.resultado, {
        mostrarRedResidual: estado.mostrarRedResidual,
        mostrarCorteMinimo: estado.mostrarCorteMinimo,
        rutaSeleccionadaId: estado.rutaSeleccionadaId,
      }),
    [
      estado.red,
      estado.resultado,
      estado.mostrarRedResidual,
      estado.mostrarCorteMinimo,
      estado.rutaSeleccionadaId,
    ]
  );

  const filasComparacion = useMemo(() => compararConfiguracionesRed(), []);

  const escenarioActual = useMemo(
    () =>
      ESCENARIOS_RED.find((item) => item.id === estado.escenarioActualId) ??
      ESCENARIOS_RED[0],
    [estado.escenarioActualId]
  );

  const { flujo, verificacion } = estado.resultado;
  const etiquetaAlgoritmo =
    flujo.estrategia === 'edmonds-karp' ? 'BFS' : 'DFS';

  const chequeosAprobados = [
    verificacion.cumpleCapacidades,
    verificacion.cumpleConservacion,
    verificacion.coincideValorOrigen,
    verificacion.particionValida,
    verificacion.coincideFlujoYCorte,
  ].filter(Boolean).length;
  const verificacionAprobada =
    verificacion.todoValido && chequeosAprobados === 5;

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
        `proyecto2-${estado.escenarioActualId}`,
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
      `proyecto2-${estado.escenarioActualId}`,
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
        escenarios={ESCENARIOS_RED}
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
                    |V| = {estado.red.nodos.length}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono tabular-nums dark:border-slate-700/80 dark:bg-slate-800/80">
                    |E| = {estado.red.rutas.length}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono dark:border-slate-700/80 dark:bg-slate-800/80">
                    {estado.red.origenId} → {estado.red.destinoId}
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
                <div className="flex items-baseline gap-1.5 rounded-xl border border-sky-200/80 bg-sky-50/70 px-2.5 py-1 dark:border-sky-500/25 dark:bg-sky-500/10">
                  <span className="text-[11px] font-medium text-sky-900/85 dark:text-sky-200/85">
                    Flujo |x|
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-sky-950 dark:text-sky-300">
                    {flujo.valorFlujoMaximo}
                  </span>
                  <span className="text-[10px] font-semibold text-sky-700 dark:text-sky-300/80">
                    pq/h
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/70 px-2.5 py-1 dark:border-rose-500/25 dark:bg-rose-500/10">
                  <span className="text-[11px] font-medium text-rose-900/85 dark:text-rose-200/85">
                    Corte c(S,T)
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-rose-950 dark:text-rose-300">
                    {flujo.corteMinimo.capacidadCorte}
                  </span>
                  <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300/80">
                    pq/h
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700/80 dark:bg-slate-800/70">
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Iteraciones
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                    {flujo.pasosAumento.length}
                  </span>
                  <span className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                    {etiquetaAlgoritmo}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={manejarIrAVerificacion}
                  title="Ir a la pestaña Verificación Matemática"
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
                      ? `${chequeosAprobados}/5 ✓`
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
          {/* Columna izquierda: diagrama SVG y panel inferior con pestañas */}
          <div className="flex min-w-0 flex-col gap-5">
            <LienzoRedSvg
              modeloVista={modeloVista}
              pendienteRecalculo={estado.pendienteRecalculo}
              tema={tema}
              svgRef={svgRef}
              alSeleccionarRuta={(rutaId) =>
                despachar({ tipo: 'SELECCIONAR_RUTA', rutaId })
              }
              alMoverNodo={(nodoId, x, y) =>
                despachar({ tipo: 'MOVER_NODO', nodoId, x, y })
              }
            />

            <section
              ref={panelInferiorRef}
              aria-label="Resultados, pasos de aumento y verificación matemática"
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors dark:border-slate-800 dark:bg-slate-900/95"
            >
              <div className="border-b border-slate-200 bg-slate-50/80 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/95 sm:px-4">
                <div
                  role="tablist"
                  aria-label="Vistas de análisis de la simulación"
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
                    <span>Resultados y Corte</span>
                  </button>

                  <button
                    id="tab-inferior-pasos"
                    type="button"
                    role="tab"
                    aria-selected={pestanaInferior === 'pasos'}
                    aria-controls="panel-inferior-pasos"
                    onClick={() => setPestanaInferior('pasos')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      pestanaInferior === 'pasos'
                        ? 'bg-white text-slate-900 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-sky-300 dark:ring-slate-700'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>Pasos de Aumento</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums ${
                        pestanaInferior === 'pasos'
                          ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200'
                          : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {flujo.pasosAumento.length}
                    </span>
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
                    <span>Verificación Matemática</span>
                    <span
                      className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold tabular-nums ${
                        verificacionAprobada
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300'
                      }`}
                    >
                      {verificacionAprobada
                        ? `${chequeosAprobados}/5 ✓`
                        : `${chequeosAprobados}/5`}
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
                  <PanelResultadosFlujo
                    resultado={estado.resultado}
                    pendienteRecalculo={estado.pendienteRecalculo}
                    rutaSeleccionadaId={estado.rutaSeleccionadaId}
                    alSeleccionarRuta={(rutaId) =>
                      despachar({ tipo: 'SELECCIONAR_RUTA', rutaId })
                    }
                  />
                </div>
              )}

              {pestanaInferior === 'pasos' && (
                <div
                  id="panel-inferior-pasos"
                  role="tabpanel"
                  aria-labelledby="tab-inferior-pasos"
                >
                  <PanelPasosAumento
                    pasos={flujo.pasosAumento}
                    nombreEstrategia={flujo.nombreEstrategia}
                    pendienteRecalculo={estado.pendienteRecalculo}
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
            <PanelControlesRed estado={estado} despachar={despachar} />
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
