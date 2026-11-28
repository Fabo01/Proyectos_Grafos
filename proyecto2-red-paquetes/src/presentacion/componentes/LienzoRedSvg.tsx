import {
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import type {
  ModeloVistaRed,
  VistaAristaResidualSvg,
  VistaAristaSvg,
  VistaNodoSvg,
} from '../../aplicacion/modeloVistaRed';
import type { TemaInterfaz } from '../tema';

/** Propiedades del lienzo SVG interactivo de la red de distribución. */
export interface LienzoRedSvgProps {
  readonly modeloVista: ModeloVistaRed;
  readonly pendienteRecalculo: boolean;
  readonly tema: TemaInterfaz;
  readonly svgRef: RefObject<SVGSVGElement | null>;
  readonly alSeleccionarRuta: (rutaId: string | null) => void;
  readonly alMoverNodo: (nodoId: string, x: number, y: number) => void;
}

interface EstadoArrastreNodo {
  readonly nodoId: string;
  readonly pointerId: number;
  readonly desfaseX: number;
  readonly desfaseY: number;
}

interface CajaPastilla {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

interface GeometriaRectaArista {
  readonly sx: number;
  readonly sy: number;
  readonly ex: number;
  readonly ey: number;
  readonly ux: number;
  readonly uy: number;
  readonly distancia: number;
}

interface GeometriaCurvaResidual {
  readonly sx: number;
  readonly sy: number;
  readonly cx: number;
  readonly cy: number;
  readonly ex: number;
  readonly ey: number;
}

interface EstiloVisualArista {
  readonly colorTrazo: string;
  readonly anchoTrazo: number;
  readonly guion?: string;
  readonly idMarcador: string;
  readonly rellenoPastilla: string;
  readonly bordePastilla: string;
  readonly colorTextoPastilla: string;
  readonly textoPastilla: string;
  readonly descripcionEstado: string;
}

interface PaletaLienzo {
  readonly fondoLienzo: string;
  readonly puntoCuadricula: string;
  readonly seleccion: string;
  readonly seleccionBordePastilla: string;
  readonly haloCorte: string;
  readonly flechaSaturada: string;
  readonly flechaParcial: string;
  readonly flechaSinFlujo: string;
  readonly flechaCorte: string;
  readonly flechaInversaTS: string;
  readonly flechaInactiva: string;
  readonly residualDirecta: string;
  readonly residualDirectaRelleno: string;
  readonly residualDirectaTexto: string;
  readonly residualInversa: string;
  readonly residualInversaRelleno: string;
  readonly residualInversaTexto: string;
  readonly pastillaSaturadaRelleno: string;
  readonly pastillaSaturadaTexto: string;
  readonly pastillaParcialRelleno: string;
  readonly pastillaParcialBorde: string;
  readonly pastillaParcialTexto: string;
  readonly pastillaSinFlujoRelleno: string;
  readonly pastillaSinFlujoBorde: string;
  readonly pastillaSinFlujoTexto: string;
  readonly pastillaInactivaRelleno: string;
  readonly pastillaInactivaBorde: string;
  readonly pastillaInactivaTexto: string;
  readonly pastillaCorteRelleno: string;
  readonly pastillaCorteTexto: string;
  readonly pastillaInversaRelleno: string;
  readonly pastillaInversaTexto: string;
  readonly nodoOrigenRelleno: string;
  readonly nodoOrigenBorde: string;
  readonly nodoOrigenTexto: string;
  readonly nodoDestinoRelleno: string;
  readonly nodoDestinoBorde: string;
  readonly nodoDestinoTexto: string;
  readonly nodoSRelleno: string;
  readonly nodoSBorde: string;
  readonly nodoSTexto: string;
  readonly nodoTRelleno: string;
  readonly nodoTBorde: string;
  readonly nodoTTexto: string;
  readonly nodoNeutroRelleno: string;
  readonly nodoNeutroBorde: string;
  readonly nodoNeutroTexto: string;
  readonly badgeSBg: string;
  readonly badgeTBg: string;
  readonly badgeContorno: string;
}

const PALETAS_LIENZO: Record<TemaInterfaz, PaletaLienzo> = {
  oscuro: {
    fondoLienzo: '#0f172a',
    puntoCuadricula: '#1e293b',
    seleccion: '#fbbf24',
    seleccionBordePastilla: '#f59e0b',
    haloCorte: '#f87171',
    flechaSaturada: '#38bdf8',
    flechaParcial: '#94a3b8',
    flechaSinFlujo: '#475569',
    flechaCorte: '#f87171',
    flechaInversaTS: '#c084fc',
    flechaInactiva: '#334155',
    residualDirecta: '#2dd4bf',
    residualDirectaRelleno: '#0f172a',
    residualDirectaTexto: '#99f6e4',
    residualInversa: '#f472b6',
    residualInversaRelleno: '#0f172a',
    residualInversaTexto: '#fbcfe8',
    pastillaSaturadaRelleno: '#0f172a',
    pastillaSaturadaTexto: '#e0f2fe',
    pastillaParcialRelleno: '#1e293b',
    pastillaParcialBorde: '#64748b',
    pastillaParcialTexto: '#f1f5f9',
    pastillaSinFlujoRelleno: '#0f172a',
    pastillaSinFlujoBorde: '#334155',
    pastillaSinFlujoTexto: '#94a3b8',
    pastillaInactivaRelleno: '#0f172a',
    pastillaInactivaBorde: '#334155',
    pastillaInactivaTexto: '#64748b',
    pastillaCorteRelleno: '#1e293b',
    pastillaCorteTexto: '#fecaca',
    pastillaInversaRelleno: '#0f172a',
    pastillaInversaTexto: '#e9d5ff',
    nodoOrigenRelleno: '#0c4a6e',
    nodoOrigenBorde: '#38bdf8',
    nodoOrigenTexto: '#f8fafc',
    nodoDestinoRelleno: '#064e3b',
    nodoDestinoBorde: '#34d399',
    nodoDestinoTexto: '#f8fafc',
    nodoSRelleno: '#1e293b',
    nodoSBorde: '#60a5fa',
    nodoSTexto: '#f8fafc',
    nodoTRelleno: '#292524',
    nodoTBorde: '#fbbf24',
    nodoTTexto: '#f8fafc',
    nodoNeutroRelleno: '#1e293b',
    nodoNeutroBorde: '#64748b',
    nodoNeutroTexto: '#f8fafc',
    badgeSBg: '#2563eb',
    badgeTBg: '#d97706',
    badgeContorno: '#0f172a',
  },
  claro: {
    fondoLienzo: '#ffffff',
    puntoCuadricula: '#e2e8f0',
    seleccion: '#f59e0b',
    seleccionBordePastilla: '#d97706',
    haloCorte: '#fecaca',
    flechaSaturada: '#0284c7',
    flechaParcial: '#475569',
    flechaSinFlujo: '#94a3b8',
    flechaCorte: '#dc2626',
    flechaInversaTS: '#7c3aed',
    flechaInactiva: '#cbd5e1',
    residualDirecta: '#0d9488',
    residualDirectaRelleno: '#f0fdfa',
    residualDirectaTexto: '#115e59',
    residualInversa: '#be185d',
    residualInversaRelleno: '#fdf2f8',
    residualInversaTexto: '#9d174d',
    pastillaSaturadaRelleno: '#f0f9ff',
    pastillaSaturadaTexto: '#075985',
    pastillaParcialRelleno: '#ffffff',
    pastillaParcialBorde: '#94a3b8',
    pastillaParcialTexto: '#1e293b',
    pastillaSinFlujoRelleno: '#ffffff',
    pastillaSinFlujoBorde: '#cbd5e1',
    pastillaSinFlujoTexto: '#475569',
    pastillaInactivaRelleno: '#f8fafc',
    pastillaInactivaBorde: '#94a3b8',
    pastillaInactivaTexto: '#475569',
    pastillaCorteRelleno: '#fef2f2',
    pastillaCorteTexto: '#991b1b',
    pastillaInversaRelleno: '#f5f3ff',
    pastillaInversaTexto: '#5b21b6',
    nodoOrigenRelleno: '#e0f2fe',
    nodoOrigenBorde: '#0284c7',
    nodoOrigenTexto: '#0c4a6e',
    nodoDestinoRelleno: '#d1fae5',
    nodoDestinoBorde: '#059669',
    nodoDestinoTexto: '#064e3b',
    nodoSRelleno: '#eff6ff',
    nodoSBorde: '#2563eb',
    nodoSTexto: '#0f172a',
    nodoTRelleno: '#fffbeb',
    nodoTBorde: '#d97706',
    nodoTTexto: '#0f172a',
    nodoNeutroRelleno: '#ffffff',
    nodoNeutroBorde: '#475569',
    nodoNeutroTexto: '#0f172a',
    badgeSBg: '#2563eb',
    badgeTBg: '#d97706',
    badgeContorno: '#ffffff',
  },
};

const ANCHO_LIENZO = 820;
const ALTO_LIENZO = 460;
const RADIO_NODO = 24;
const HOLGURA_PUNTA_FLECHA = 2;
const X_MIN_NODO = 40;
const X_MAX_NODO = 780;
const Y_MIN_NODO = 40;
const Y_MAX_NODO = 420;
const FUENTE_SVG =
  '"Inter", "Segoe UI", system-ui, -apple-system, Arial, sans-serif';

function acotar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function convertirClienteAPuntoSvg(
  svgElemento: SVGSVGElement,
  clientX: number,
  clientY: number
): { readonly x: number; readonly y: number } | null {
  const matriz = svgElemento.getScreenCTM();
  if (matriz !== null) {
    const punto = new DOMPoint(clientX, clientY).matrixTransform(
      matriz.inverse()
    );
    return { x: punto.x, y: punto.y };
  }

  const rect = svgElemento.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  return {
    x: ((clientX - rect.left) / rect.width) * ANCHO_LIENZO,
    y: ((clientY - rect.top) / rect.height) * ALTO_LIENZO,
  };
}

function calcularGeometriaRecta(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): GeometriaRectaArista | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distancia = Math.hypot(dx, dy);
  if (distancia < 1) {
    return null;
  }

  const ux = dx / distancia;
  const uy = dy / distancia;
  const inicioRecorte = Math.min(RADIO_NODO, distancia * 0.35);
  const finRecorte = Math.min(
    RADIO_NODO + HOLGURA_PUNTA_FLECHA,
    distancia * 0.4
  );

  return {
    sx: x1 + ux * inicioRecorte,
    sy: y1 + uy * inicioRecorte,
    ex: x2 - ux * finRecorte,
    ey: y2 - uy * finRecorte,
    ux,
    uy,
    distancia,
  };
}

function calcularGeometriaCurvaResidual(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): GeometriaCurvaResidual | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distancia = Math.hypot(dx, dy);
  if (distancia < 1) {
    return null;
  }

  const ux = dx / distancia;
  const uy = dy / distancia;
  // Normal a la izquierda del sentido origen -> destino: separa arcos directos y de retorno.
  const nx = uy;
  const ny = -ux;

  const desplazamientoControl = Math.min(54, Math.max(30, distancia * 0.25));
  const cx = acotar(
    (x1 + x2) / 2 + nx * desplazamientoControl,
    18,
    ANCHO_LIENZO - 18
  );
  const cy = acotar(
    (y1 + y2) / 2 + ny * desplazamientoControl,
    18,
    ALTO_LIENZO - 18
  );

  const d1x = cx - x1;
  const d1y = cy - y1;
  const len1 = Math.hypot(d1x, d1y) || 1;
  const inicioRecorte = Math.min(RADIO_NODO, len1 * 0.45);
  const sx = x1 + (d1x / len1) * inicioRecorte;
  const sy = y1 + (d1y / len1) * inicioRecorte;

  const d2x = x2 - cx;
  const d2y = y2 - cy;
  const len2 = Math.hypot(d2x, d2y) || 1;
  const finRecorte = Math.min(RADIO_NODO + HOLGURA_PUNTA_FLECHA, len2 * 0.45);
  const ex = x2 - (d2x / len2) * finRecorte;
  const ey = y2 - (d2y / len2) * finRecorte;

  return { sx, sy, cx, cy, ex, ey };
}

function calcularPenalizacionPastilla(
  candidata: CajaPastilla,
  nodos: readonly VistaNodoSvg[],
  cajasOcupadas: readonly CajaPastilla[]
): number {
  let penalizacion = 0;
  const mediaW = candidata.ancho / 2;
  const mediaH = candidata.alto / 2;
  const radioSeguridad = RADIO_NODO + 8;

  for (const nodo of nodos) {
    const cercanoX = acotar(
      nodo.x,
      candidata.x - mediaW,
      candidata.x + mediaW
    );
    const cercanoY = acotar(
      nodo.y,
      candidata.y - mediaH,
      candidata.y + mediaH
    );
    const dist = Math.hypot(nodo.x - cercanoX, nodo.y - cercanoY);
    if (dist < radioSeguridad) {
      penalizacion += 1000 + (radioSeguridad - dist) * 20;
    }
  }

  const margen = 4;
  for (const ocupada of cajasOcupadas) {
    const solapeX =
      mediaW +
      ocupada.ancho / 2 +
      margen -
      Math.abs(candidata.x - ocupada.x);
    const solapeY =
      mediaH +
      ocupada.alto / 2 +
      margen -
      Math.abs(candidata.y - ocupada.y);

    if (solapeX > 0 && solapeY > 0) {
      penalizacion += 100 + solapeX * solapeY;
    }
  }

  return penalizacion;
}

function ubicarPastillaSinSolapamiento(
  evaluarPunto: (t: number) => { readonly x: number; readonly y: number },
  texto: string,
  nodos: readonly VistaNodoSvg[],
  cajasOcupadas: CajaPastilla[]
): CajaPastilla {
  const ancho = Math.max(38, Math.round(texto.length * 6.9 + 14));
  const alto = 20;
  const factores = [0.5, 0.37, 0.63, 0.28, 0.72];

  let mejorCaja: CajaPastilla | null = null;
  let menorPenalizacion = Number.POSITIVE_INFINITY;

  for (const t of factores) {
    const punto = evaluarPunto(t);
    const candidata: CajaPastilla = {
      x: acotar(punto.x, ancho / 2 + 6, ANCHO_LIENZO - ancho / 2 - 6),
      y: acotar(punto.y, alto / 2 + 6, ALTO_LIENZO - alto / 2 - 6),
      ancho,
      alto,
    };

    const penalizacion = calcularPenalizacionPastilla(
      candidata,
      nodos,
      cajasOcupadas
    );
    if (penalizacion < menorPenalizacion) {
      menorPenalizacion = penalizacion;
      mejorCaja = candidata;
    }
    if (penalizacion === 0) {
      break;
    }
  }

  const elegida = mejorCaja ?? {
    x: ANCHO_LIENZO / 2,
    y: ALTO_LIENZO / 2,
    ancho,
    alto,
  };
  cajasOcupadas.push(elegida);
  return elegida;
}

function obtenerEstiloArista(
  arista: VistaAristaSvg,
  mostrarCorteMinimo: boolean,
  paleta: PaletaLienzo
): EstiloVisualArista {
  if (!arista.activa) {
    return {
      colorTrazo: paleta.flechaInactiva,
      anchoTrazo: 2,
      guion: '6 4',
      idMarcador: 'url(#p2-flecha-inactiva)',
      rellenoPastilla: paleta.pastillaInactivaRelleno,
      bordePastilla: paleta.pastillaInactivaBorde,
      colorTextoPastilla: paleta.pastillaInactivaTexto,
      textoPastilla: `Inactiva (${arista.capacidad})`,
      descripcionEstado: 'desactivada',
    };
  }

  if (arista.esCorteMinimo && mostrarCorteMinimo) {
    return {
      colorTrazo: paleta.flechaCorte,
      anchoTrazo: 3.4,
      idMarcador: 'url(#p2-flecha-corte)',
      rellenoPastilla: paleta.pastillaCorteRelleno,
      bordePastilla: paleta.flechaCorte,
      colorTextoPastilla: paleta.pastillaCorteTexto,
      textoPastilla: `${arista.flujo}/${arista.capacidad}`,
      descripcionEstado: 'saturada en el corte mínimo',
    };
  }

  if (arista.esInversaTS && mostrarCorteMinimo) {
    return {
      colorTrazo: paleta.flechaInversaTS,
      anchoTrazo: 2.4,
      guion: '5 4',
      idMarcador: 'url(#p2-flecha-inversa-ts)',
      rellenoPastilla: paleta.pastillaInversaRelleno,
      bordePastilla: paleta.flechaInversaTS,
      colorTextoPastilla: paleta.pastillaInversaTexto,
      textoPastilla: `${arista.flujo}/${arista.capacidad} · T→S`,
      descripcionEstado: 'activa en sentido T hacia S (excluida de c(S, T))',
    };
  }

  if (arista.flujo > 0) {
    const anchoProporcional = Number(
      (1.9 + Math.min(1.4, arista.flujo * 0.12)).toFixed(2)
    );
    if (arista.saturada) {
      return {
        colorTrazo: paleta.flechaSaturada,
        anchoTrazo: Math.max(2.6, anchoProporcional),
        idMarcador: 'url(#p2-flecha-saturada)',
        rellenoPastilla: paleta.pastillaSaturadaRelleno,
        bordePastilla: paleta.flechaSaturada,
        colorTextoPastilla: paleta.pastillaSaturadaTexto,
        textoPastilla: `${arista.flujo}/${arista.capacidad}`,
        descripcionEstado: 'con flujo saturado',
      };
    }

    return {
      colorTrazo: paleta.flechaParcial,
      anchoTrazo: anchoProporcional,
      idMarcador: 'url(#p2-flecha-parcial)',
      rellenoPastilla: paleta.pastillaParcialRelleno,
      bordePastilla: paleta.pastillaParcialBorde,
      colorTextoPastilla: paleta.pastillaParcialTexto,
      textoPastilla: `${arista.flujo}/${arista.capacidad}`,
      descripcionEstado: 'con flujo parcial',
    };
  }

  return {
    colorTrazo: paleta.flechaSinFlujo,
    anchoTrazo: 1.8,
    idMarcador: 'url(#p2-flecha-sin-flujo)',
    rellenoPastilla: paleta.pastillaSinFlujoRelleno,
    bordePastilla: paleta.pastillaSinFlujoBorde,
    colorTextoPastilla: paleta.pastillaSinFlujoTexto,
    textoPastilla: `0/${arista.capacidad}`,
    descripcionEstado: 'activa sin flujo',
  };
}

function obtenerEstiloNodo(
  nodo: VistaNodoSvg,
  mostrarCorteMinimo: boolean,
  paleta: PaletaLienzo
): {
  readonly relleno: string;
  readonly borde: string;
  readonly grosorBorde: number;
  readonly colorTexto: string;
} {
  if (nodo.rol === 'origen') {
    return {
      relleno: paleta.nodoOrigenRelleno,
      borde: paleta.nodoOrigenBorde,
      grosorBorde: 2.8,
      colorTexto: paleta.nodoOrigenTexto,
    };
  }

  if (nodo.rol === 'destino') {
    return {
      relleno: paleta.nodoDestinoRelleno,
      borde: paleta.nodoDestinoBorde,
      grosorBorde: 2.8,
      colorTexto: paleta.nodoDestinoTexto,
    };
  }

  if (mostrarCorteMinimo) {
    return nodo.ladoCorte === 'S'
      ? {
          relleno: paleta.nodoSRelleno,
          borde: paleta.nodoSBorde,
          grosorBorde: 2.3,
          colorTexto: paleta.nodoSTexto,
        }
      : {
          relleno: paleta.nodoTRelleno,
          borde: paleta.nodoTBorde,
          grosorBorde: 2.3,
          colorTexto: paleta.nodoTTexto,
        };
  }

  return {
    relleno: paleta.nodoNeutroRelleno,
    borde: paleta.nodoNeutroBorde,
    grosorBorde: 2.1,
    colorTexto: paleta.nodoNeutroTexto,
  };
}

/**
 * Dibuja el diagrama SVG interactivo de la red con nodos, rutas dirigidas,
 * partición del corte mínimo y capa opcional de red residual. Permite seleccionar rutas
 * y arrastrar nodos en el lienzo, adaptando los colores al tema oscuro o claro.
 *
 * @param props Modelo visual de la red, aviso de recálculo, tema actual, referencia SVG y manejadores.
 * @returns Tarjeta con el encabezado del diagrama, el lienzo SVG y su leyenda inferior.
 */
export function LienzoRedSvg({
  modeloVista,
  pendienteRecalculo,
  tema,
  svgRef,
  alSeleccionarRuta,
  alMoverNodo,
}: LienzoRedSvgProps) {
  const [arrastreActivo, setArrastreActivo] =
    useState<EstadoArrastreNodo | null>(null);

  const paleta = PALETAS_LIENZO[tema];

  const manejarInicioArrastre = (
    nodo: VistaNodoSvg,
    evento: PointerEvent<SVGGElement>
  ) => {
    if (evento.pointerType === 'mouse' && evento.button !== 0) {
      return;
    }

    evento.stopPropagation();
    const svgElemento =
      svgRef.current ?? evento.currentTarget.ownerSVGElement;
    if (svgElemento === null) {
      return;
    }

    const punto = convertirClienteAPuntoSvg(
      svgElemento,
      evento.clientX,
      evento.clientY
    );
    if (punto === null) {
      return;
    }

    if (typeof evento.currentTarget.setPointerCapture === 'function') {
      evento.currentTarget.setPointerCapture(evento.pointerId);
    }

    setArrastreActivo({
      nodoId: nodo.id,
      pointerId: evento.pointerId,
      desfaseX: nodo.x - punto.x,
      desfaseY: nodo.y - punto.y,
    });
  };

  const manejarMovimientoArrastre = (
    nodo: VistaNodoSvg,
    evento: PointerEvent<SVGGElement>
  ) => {
    if (
      arrastreActivo === null ||
      arrastreActivo.nodoId !== nodo.id ||
      arrastreActivo.pointerId !== evento.pointerId
    ) {
      return;
    }

    const svgElemento =
      svgRef.current ?? evento.currentTarget.ownerSVGElement;
    if (svgElemento === null) {
      return;
    }

    const punto = convertirClienteAPuntoSvg(
      svgElemento,
      evento.clientX,
      evento.clientY
    );
    if (punto === null) {
      return;
    }

    const nuevaX = Math.round(
      acotar(punto.x + arrastreActivo.desfaseX, X_MIN_NODO, X_MAX_NODO)
    );
    const nuevaY = Math.round(
      acotar(punto.y + arrastreActivo.desfaseY, Y_MIN_NODO, Y_MAX_NODO)
    );

    alMoverNodo(nodo.id, nuevaX, nuevaY);
  };

  const manejarFinArrastre = (
    nodo: VistaNodoSvg,
    evento: PointerEvent<SVGGElement>
  ) => {
    if (
      arrastreActivo === null ||
      arrastreActivo.nodoId !== nodo.id ||
      arrastreActivo.pointerId !== evento.pointerId
    ) {
      return;
    }

    if (
      typeof evento.currentTarget.hasPointerCapture === 'function' &&
      evento.currentTarget.hasPointerCapture(evento.pointerId) &&
      typeof evento.currentTarget.releasePointerCapture === 'function'
    ) {
      evento.currentTarget.releasePointerCapture(evento.pointerId);
    }

    setArrastreActivo(null);
  };

  const manejarTeclaArista = (
    arista: VistaAristaSvg,
    evento: KeyboardEvent<SVGGElement>
  ) => {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      evento.stopPropagation();
      alSeleccionarRuta(arista.seleccionada ? null : arista.id);
    }
  };

  const cajasPastillasOriginales: CajaPastilla[] = [];
  const aristasPreparadas = modeloVista.aristas
    .map((arista) => {
      const geometria = calcularGeometriaRecta(
        arista.x1,
        arista.y1,
        arista.x2,
        arista.y2
      );
      if (geometria === null) {
        return null;
      }

      const estilo = obtenerEstiloArista(
        arista,
        modeloVista.mostrarCorteMinimo,
        paleta
      );
      const cajaPastilla = ubicarPastillaSinSolapamiento(
        (t) => ({
          x: geometria.sx + (geometria.ex - geometria.sx) * t,
          y: geometria.sy + (geometria.ey - geometria.sy) * t,
        }),
        estilo.textoPastilla,
        modeloVista.nodos,
        cajasPastillasOriginales
      );

      return { arista, geometria, estilo, cajaPastilla };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const cajasPastillasResiduales: CajaPastilla[] = [];
  const residualesPreparadas = modeloVista.mostrarRedResidual
    ? modeloVista.aristasResiduales
        .map((aristaResidual: VistaAristaResidualSvg) => {
          const geometria = calcularGeometriaCurvaResidual(
            aristaResidual.x1,
            aristaResidual.y1,
            aristaResidual.x2,
            aristaResidual.y2
          );
          if (geometria === null) {
            return null;
          }

          const etiqueta = aristaResidual.esInversa
            ? `inv=${aristaResidual.capacidadResidual}`
            : `r=${aristaResidual.capacidadResidual}`;

          const cajaPastilla = ubicarPastillaSinSolapamiento(
            (t) => {
              const u = 1 - t;
              return {
                x:
                  u * u * geometria.sx +
                  2 * u * t * geometria.cx +
                  t * t * geometria.ex,
                y:
                  u * u * geometria.sy +
                  2 * u * t * geometria.cy +
                  t * t * geometria.ey,
              };
            },
            etiqueta,
            modeloVista.nodos,
            cajasPastillasResiduales
          );

          return { aristaResidual, geometria, etiqueta, cajaPastilla };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : [];

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Diagrama de la red
          </h2>
          {modeloVista.mostrarRedResidual && (
            <span className="shrink-0 rounded-full border border-teal-300 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300">
              Red residual
            </span>
          )}
        </div>
        <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
          Clic en una ruta para editar · Arrastra los centros
        </p>
      </div>

      {pendienteRecalculo && (
        <div
          role="alert"
          className="flex items-center gap-2 border-b border-amber-200 bg-amber-50/90 px-4 py-1.5 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <svg
            viewBox="0 0 20 20"
            className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 6a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 6zm0 9a1 1 0 100-2 1 1 0 000 2z"
              clipRule="evenodd"
            />
          </svg>
          <span>
            Cambios pendientes en la red o estrategia. Presiona{' '}
            <strong className="font-semibold">Recalcular</strong> para
            actualizar los resultados.
          </span>
        </div>
      )}

      <div className="bg-slate-50/40 p-2 dark:bg-slate-950/50 sm:p-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${ANCHO_LIENZO} ${ALTO_LIENZO}`}
          role="img"
          aria-label="Diagrama interactivo de la red de distribución de paquetes"
          className="block h-auto w-full select-none rounded-xl border border-slate-200/80 dark:border-slate-800"
        >
          <defs>
            <pattern
              id="p2-cuadricula-puntos"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="10" cy="10" r="1.1" fill={paleta.puntoCuadricula} />
            </pattern>
            <marker
              id="p2-flecha-saturada"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="10"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.flechaSaturada}
              />
            </marker>
            <marker
              id="p2-flecha-parcial"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="10"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.flechaParcial}
              />
            </marker>
            <marker
              id="p2-flecha-sin-flujo"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="10"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.flechaSinFlujo}
              />
            </marker>
            <marker
              id="p2-flecha-corte"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="10"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.flechaCorte}
              />
            </marker>
            <marker
              id="p2-flecha-inversa-ts"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="10"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.flechaInversaTS}
              />
            </marker>
            <marker
              id="p2-flecha-inactiva"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="10"
              markerHeight="9"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.flechaInactiva}
              />
            </marker>
            <marker
              id="p2-flecha-residual-directa"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="9"
              markerHeight="8"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.residualDirecta}
              />
            </marker>
            <marker
              id="p2-flecha-residual-inversa"
              viewBox="0 0 10 9"
              refX="8.2"
              refY="4.5"
              markerWidth="9"
              markerHeight="8"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                fill={paleta.residualInversa}
              />
            </marker>
          </defs>

          <rect
            x={0}
            y={0}
            width={ANCHO_LIENZO}
            height={ALTO_LIENZO}
            fill={paleta.fondoLienzo}
          />
          <rect
            x={0}
            y={0}
            width={ANCHO_LIENZO}
            height={ALTO_LIENZO}
            fill="url(#p2-cuadricula-puntos)"
            onClick={() => alSeleccionarRuta(null)}
          />

          <g opacity={modeloVista.mostrarRedResidual ? 0.28 : 1}>
            {aristasPreparadas.map(
              ({ arista, geometria, estilo, cajaPastilla }) => {
                const esCorteVisible =
                  arista.esCorteMinimo && modeloVista.mostrarCorteMinimo;
                const marcaCorteX =
                  geometria.sx + (geometria.ex - geometria.sx) * 0.22;
                const marcaCorteY =
                  geometria.sy + (geometria.ey - geometria.sy) * 0.22;
                const normalX = -geometria.uy;
                const normalY = geometria.ux;

                return (
                  <g
                    key={arista.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Ruta ${arista.id} de ${arista.origen} a ${arista.destino}, ${estilo.textoPastilla}, ${estilo.descripcionEstado}`}
                    onClick={(evento) => {
                      evento.stopPropagation();
                      alSeleccionarRuta(
                        arista.seleccionada ? null : arista.id
                      );
                    }}
                    onKeyDown={(evento) => manejarTeclaArista(arista, evento)}
                    style={{ cursor: 'pointer' }}
                  >
                    <title>
                      {`Ruta ${arista.id}: ${arista.origen} → ${arista.destino} (${estilo.textoPastilla}, ${estilo.descripcionEstado}${
                        arista.agregadaPorUsuario
                          ? ', agregada por usuario'
                          : ''
                      })`}
                    </title>

                    <line
                      x1={geometria.sx}
                      y1={geometria.sy}
                      x2={geometria.ex}
                      y2={geometria.ey}
                      stroke="transparent"
                      strokeWidth={16}
                    />

                    {arista.seleccionada && (
                      <line
                        x1={geometria.sx}
                        y1={geometria.sy}
                        x2={geometria.ex}
                        y2={geometria.ey}
                        stroke={paleta.seleccion}
                        strokeWidth={estilo.anchoTrazo + 7}
                        strokeOpacity={tema === 'oscuro' ? 0.35 : 0.45}
                        strokeLinecap="round"
                      />
                    )}

                    {esCorteVisible && (
                      <line
                        x1={geometria.sx}
                        y1={geometria.sy}
                        x2={geometria.ex}
                        y2={geometria.ey}
                        stroke={paleta.haloCorte}
                        strokeWidth={9}
                        strokeOpacity={tema === 'oscuro' ? 0.22 : 0.72}
                        strokeLinecap="round"
                      />
                    )}

                    <line
                      x1={geometria.sx}
                      y1={geometria.sy}
                      x2={geometria.ex}
                      y2={geometria.ey}
                      stroke={estilo.colorTrazo}
                      strokeWidth={estilo.anchoTrazo}
                      strokeDasharray={estilo.guion}
                      strokeLinecap="butt"
                      markerEnd={estilo.idMarcador}
                    />

                    {esCorteVisible && geometria.distancia >= 110 && (
                      <g
                        stroke={paleta.flechaCorte}
                        strokeWidth={1.9}
                        strokeLinecap="round"
                      >
                        <line
                          x1={
                            marcaCorteX -
                            normalX * 6 -
                            geometria.ux * 2.3
                          }
                          y1={
                            marcaCorteY -
                            normalY * 6 -
                            geometria.uy * 2.3
                          }
                          x2={
                            marcaCorteX +
                            normalX * 6 -
                            geometria.ux * 2.3
                          }
                          y2={
                            marcaCorteY +
                            normalY * 6 -
                            geometria.uy * 2.3
                          }
                        />
                        <line
                          x1={
                            marcaCorteX -
                            normalX * 6 +
                            geometria.ux * 2.3
                          }
                          y1={
                            marcaCorteY -
                            normalY * 6 +
                            geometria.uy * 2.3
                          }
                          x2={
                            marcaCorteX +
                            normalX * 6 +
                            geometria.ux * 2.3
                          }
                          y2={
                            marcaCorteY +
                            normalY * 6 +
                            geometria.uy * 2.3
                          }
                        />
                      </g>
                    )}

                    <g>
                      {arista.seleccionada && (
                        <rect
                          x={cajaPastilla.x - cajaPastilla.ancho / 2 - 2.5}
                          y={cajaPastilla.y - cajaPastilla.alto / 2 - 2.5}
                          width={cajaPastilla.ancho + 5}
                          height={cajaPastilla.alto + 5}
                          rx={9.5}
                          fill="none"
                          stroke={paleta.seleccion}
                          strokeWidth={2.2}
                        />
                      )}
                      <rect
                        x={cajaPastilla.x - cajaPastilla.ancho / 2}
                        y={cajaPastilla.y - cajaPastilla.alto / 2}
                        width={cajaPastilla.ancho}
                        height={cajaPastilla.alto}
                        rx={7}
                        fill={estilo.rellenoPastilla}
                        stroke={
                          arista.seleccionada
                            ? paleta.seleccionBordePastilla
                            : estilo.bordePastilla
                        }
                        strokeWidth={arista.seleccionada ? 1.8 : 1.15}
                      />
                      <text
                        x={cajaPastilla.x}
                        y={cajaPastilla.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={10.5}
                        fontWeight={700}
                        fill={estilo.colorTextoPastilla}
                        fontFamily={FUENTE_SVG}
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {estilo.textoPastilla}
                      </text>
                    </g>
                  </g>
                );
              }
            )}
          </g>

          {modeloVista.mostrarRedResidual && (
            <g style={{ pointerEvents: 'none' }}>
              {residualesPreparadas.map(
                ({ aristaResidual, geometria, etiqueta, cajaPastilla }) => {
                  const color = aristaResidual.esInversa
                    ? paleta.residualInversa
                    : paleta.residualDirecta;
                  const relleno = aristaResidual.esInversa
                    ? paleta.residualInversaRelleno
                    : paleta.residualDirectaRelleno;
                  const colorTexto = aristaResidual.esInversa
                    ? paleta.residualInversaTexto
                    : paleta.residualDirectaTexto;
                  const marcador = aristaResidual.esInversa
                    ? 'url(#p2-flecha-residual-inversa)'
                    : 'url(#p2-flecha-residual-directa)';

                  return (
                    <g key={aristaResidual.clave}>
                      <path
                        d={`M ${geometria.sx} ${geometria.sy} Q ${geometria.cx} ${geometria.cy} ${geometria.ex} ${geometria.ey}`}
                        fill="none"
                        stroke={color}
                        strokeWidth={2.1}
                        strokeDasharray={
                          aristaResidual.esInversa ? '5 3' : undefined
                        }
                        markerEnd={marcador}
                      />
                      <rect
                        x={cajaPastilla.x - cajaPastilla.ancho / 2}
                        y={cajaPastilla.y - cajaPastilla.alto / 2}
                        width={cajaPastilla.ancho}
                        height={cajaPastilla.alto}
                        rx={7}
                        fill={relleno}
                        stroke={color}
                        strokeWidth={1.15}
                      />
                      <text
                        x={cajaPastilla.x}
                        y={cajaPastilla.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={10}
                        fontWeight={700}
                        fill={colorTexto}
                        fontFamily={FUENTE_SVG}
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {etiqueta}
                      </text>
                    </g>
                  );
                }
              )}
            </g>
          )}

          <g>
            {modeloVista.nodos.map((nodo) => {
              const estiloNodo = obtenerEstiloNodo(
                nodo,
                modeloVista.mostrarCorteMinimo,
                paleta
              );
              const esArrastrado = arrastreActivo?.nodoId === nodo.id;
              const esExtremo =
                nodo.rol === 'origen' || nodo.rol === 'destino';

              return (
                <g
                  key={nodo.id}
                  transform={`translate(${nodo.x}, ${nodo.y})`}
                  onPointerDown={(evento) =>
                    manejarInicioArrastre(nodo, evento)
                  }
                  onPointerMove={(evento) =>
                    manejarMovimientoArrastre(nodo, evento)
                  }
                  onPointerUp={(evento) => manejarFinArrastre(nodo, evento)}
                  onPointerCancel={(evento) => manejarFinArrastre(nodo, evento)}
                  style={{
                    cursor: esArrastrado ? 'grabbing' : 'grab',
                    touchAction: 'none',
                  }}
                >
                  <title>
                    {`${nodo.etiqueta} — ${nodo.descripcion}${
                      modeloVista.mostrarCorteMinimo
                        ? ` (Conjunto ${nodo.ladoCorte})`
                        : ''
                    }`}
                  </title>

                  {esArrastrado && (
                    <circle
                      r={33}
                      fill="none"
                      stroke={paleta.seleccion}
                      strokeWidth={2.2}
                      strokeDasharray="4 3"
                    />
                  )}

                  {esExtremo && (
                    <circle
                      r={29.5}
                      fill="none"
                      stroke={estiloNodo.borde}
                      strokeWidth={1.6}
                      strokeOpacity={tema === 'oscuro' ? 0.6 : 0.75}
                    />
                  )}

                  <circle
                    r={RADIO_NODO}
                    fill={estiloNodo.relleno}
                    stroke={estiloNodo.borde}
                    strokeWidth={estiloNodo.grosorBorde}
                  />

                  <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={nodo.id.length > 3 ? 11 : 13.5}
                    fontWeight={700}
                    fill={estiloNodo.colorTexto}
                    fontFamily={FUENTE_SVG}
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {nodo.id}
                  </text>

                  {modeloVista.mostrarCorteMinimo && (
                    <g
                      transform="translate(18, -18)"
                      style={{ pointerEvents: 'none' }}
                    >
                      <circle
                        r={8.5}
                        fill={
                          nodo.ladoCorte === 'S'
                            ? paleta.badgeSBg
                            : paleta.badgeTBg
                        }
                        stroke={paleta.badgeContorno}
                        strokeWidth={2}
                      />
                      <text
                        x={0}
                        y={0}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={9.5}
                        fontWeight={700}
                        fill="#ffffff"
                        fontFamily={FUENTE_SVG}
                      >
                        {nodo.ladoCorte}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Leyenda compacta en una sola fila sin tapar el grafo */}
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-t border-slate-200 bg-slate-50/90 px-4 py-2 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-300 xl:flex-nowrap">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-3 w-3 rounded-full border-2 border-sky-600 bg-sky-100 dark:border-sky-400 dark:bg-sky-900"
            aria-hidden="true"
          />
          Origen
        </span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-3 w-3 rounded-full border-2 border-emerald-600 bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-900"
            aria-hidden="true"
          />
          Destino
        </span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-0.5 w-4 rounded-full bg-sky-600 dark:bg-sky-400"
            aria-hidden="true"
          />
          Saturada
        </span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-0.5 w-4 rounded-full bg-slate-600 dark:bg-slate-400"
            aria-hidden="true"
          />
          Parcial
        </span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-0.5 w-4 rounded-full bg-slate-400 dark:bg-slate-600"
            aria-hidden="true"
          />
          0/c
        </span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block w-4 border-t-2 border-dashed border-slate-300 dark:border-slate-700"
            aria-hidden="true"
          />
          Inactiva
        </span>

        {modeloVista.mostrarCorteMinimo && (
          <>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-blue-600 bg-blue-50 dark:border-blue-400 dark:bg-slate-800"
                aria-hidden="true"
              />
              S
            </span>

            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full border border-amber-600 bg-amber-50 dark:border-amber-400 dark:bg-stone-800"
                aria-hidden="true"
              />
              T
            </span>

            <span
              title="Rutas saturadas del corte mínimo (S → T)"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-red-700 dark:text-red-400"
            >
              <span
                className="inline-block h-1 w-4 rounded-full bg-red-600 dark:bg-red-400"
                aria-hidden="true"
              />
              Corte
            </span>

            <span
              title="Ruta activa en sentido T → S (excluida de la capacidad del corte)"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-violet-700 dark:text-purple-400"
            >
              <span
                className="inline-block w-4 border-t-2 border-dashed border-violet-600 dark:border-purple-400"
                aria-hidden="true"
              />
              T→S
            </span>
          </>
        )}

        {modeloVista.mostrarRedResidual && (
          <>
            <span
              title="Capacidad residual directa disponible (r=k)"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-teal-700 dark:text-teal-400"
            >
              <span
                className="inline-block h-0.5 w-4 rounded-full bg-teal-600 dark:bg-teal-400"
                aria-hidden="true"
              />
              Res. +
            </span>

            <span
              title="Capacidad residual inversa de retorno/cancelación (inv=k)"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-pink-700 dark:text-pink-400"
            >
              <span
                className="inline-block w-4 border-t-2 border-dashed border-pink-700 dark:border-pink-400"
                aria-hidden="true"
              />
              Res. inv
            </span>
          </>
        )}
      </div>
    </section>
  );
}
