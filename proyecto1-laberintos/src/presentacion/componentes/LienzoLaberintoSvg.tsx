import {
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import type {
  ModeloVistaLaberinto,
  VistaEspacioSvg,
  VistaPasilloSvg,
} from '../../aplicacion/modeloVistaLaberinto';
import type { CapaVisualizacion } from '../../dominio/tipos';
import type { TemaInterfaz } from '../tema';

/** Propiedades del lienzo SVG interactivo con capas visuales del laberinto. */
export interface LienzoLaberintoSvgProps {
  readonly modeloVista: ModeloVistaLaberinto;
  readonly pendienteRecalculo: boolean;
  readonly tema: TemaInterfaz;
  readonly svgRef: RefObject<SVGSVGElement | null>;
  readonly alSeleccionarPasillo: (pasilloId: string | null) => void;
  readonly alMoverEspacio: (espacioId: string, x: number, y: number) => void;
}

interface EstadoArrastreEspacio {
  readonly espacioId: string;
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

interface GeometriaPasillo {
  readonly tipo: 'recta' | 'curva';
  readonly sx: number;
  readonly sy: number;
  readonly cx: number;
  readonly cy: number;
  readonly ex: number;
  readonly ey: number;
  readonly longitudVisible: number;
}

interface PuntoYTangente {
  readonly x: number;
  readonly y: number;
  readonly ux: number;
  readonly uy: number;
}

interface ChipPastilla {
  readonly clave: string;
  readonly texto: string;
  readonly relleno: string;
  readonly borde: string;
  readonly colorTexto: string;
  readonly ancho: number;
}

interface EstiloVisualPasillo {
  readonly colorTrazo: string;
  readonly anchoTrazo: number;
  readonly guion?: string;
  readonly idMarcador: string;
  readonly opacidadGrupo: number;
  readonly haloColor: string | null;
  readonly haloAncho: number;
  readonly haloOpacidad: number;
  readonly mostrarMarcaCorte: boolean;
  readonly chips: readonly ChipPastilla[];
  readonly descripcionEstado: string;
}

interface PaletaRutaDisjunta {
  readonly trazo: string;
  readonly halo: string;
  readonly haloOpacidad: number;
  readonly rellenoPastilla: string;
  readonly bordePastilla: string;
  readonly textoPastilla: string;
  readonly idMarcador: string;
  readonly nombreColor: string;
}

interface PaletaLienzoLaberinto {
  readonly fondoLienzo: string;
  readonly puntoCuadricula: string;
  readonly seleccionHalo: string;
  readonly seleccionBorde: string;
  readonly seleccionChipRelleno: string;
  readonly seleccionChipTexto: string;
  readonly caminoMinimoTrazo: string;
  readonly caminoMinimoHalo: string;
  readonly caminoMinimoHaloOpacidad: number;
  readonly caminoMinimoPasoRelleno: string;
  readonly caminoMinimoPasoBorde: string;
  readonly caminoMinimoPasoTexto: string;
  readonly caminoMinimoChipTodasRelleno: string;
  readonly caminoMinimoChipTodasBorde: string;
  readonly caminoMinimoChipTodasTexto: string;
  readonly corteTrazo: string;
  readonly corteHalo: string;
  readonly corteHaloOpacidad: number;
  readonly corteMarcaFondo: string;
  readonly corteChipRelleno: string;
  readonly corteChipBorde: string;
  readonly corteChipTexto: string;
  readonly corteChipTodasRelleno: string;
  readonly corteChipTodasBorde: string;
  readonly corteChipTodasTexto: string;
  readonly neutralTrazo: string;
  readonly neutralSeleccionadoTrazo: string;
  readonly atenuadaTrazo: string;
  readonly bloqueadaTrazo: string;
  readonly bloqueadaChipRelleno: string;
  readonly bloqueadaChipBorde: string;
  readonly bloqueadaChipTexto: string;
  readonly contenedorCompuestoRelleno: string;
  readonly contenedorCompuestoBorde: string;
  readonly rutasDisjuntas: readonly PaletaRutaDisjunta[];
  readonly nodoEntradaRelleno: string;
  readonly nodoEntradaBorde: string;
  readonly nodoEntradaTexto: string;
  readonly nodoSalidaRelleno: string;
  readonly nodoSalidaBorde: string;
  readonly nodoSalidaTexto: string;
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

interface PasilloPreparado {
  readonly pasillo: VistaPasilloSvg;
  readonly geometria: GeometriaPasillo;
  readonly estilo: EstiloVisualPasillo;
  readonly cajaPastilla: CajaPastilla | null;
  readonly puntoMarcaCorte: PuntoYTangente | null;
  readonly prioridadVisual: number;
}

const ANCHO_LIENZO = 820;
const ALTO_LIENZO = 460;
const RADIO_NODO = 24;
const HOLGURA_PUNTA_FLECHA = 2;
const X_MIN_ESPACIO = 40;
const X_MAX_ESPACIO = 780;
const Y_MIN_ESPACIO = 40;
const Y_MAX_ESPACIO = 420;
const FUENTE_SVG =
  '"Inter", "Segoe UI", system-ui, -apple-system, Arial, sans-serif';

const PALETAS_LIENZO: Record<TemaInterfaz, PaletaLienzoLaberinto> = {
  oscuro: {
    fondoLienzo: '#0f172a',
    puntoCuadricula: '#1e293b',
    seleccionHalo: '#f8fafc',
    seleccionBorde: '#f8fafc',
    seleccionChipRelleno: '#1e293b',
    seleccionChipTexto: '#f8fafc',
    caminoMinimoTrazo: '#fbbf24',
    caminoMinimoHalo: '#fbbf24',
    caminoMinimoHaloOpacidad: 0.24,
    caminoMinimoPasoRelleno: '#1e293b',
    caminoMinimoPasoBorde: '#fbbf24',
    caminoMinimoPasoTexto: '#fde68a',
    caminoMinimoChipTodasRelleno: '#f59e0b',
    caminoMinimoChipTodasBorde: '#fbbf24',
    caminoMinimoChipTodasTexto: '#0f172a',
    corteTrazo: '#f87171',
    corteHalo: '#f87171',
    corteHaloOpacidad: 0.24,
    corteMarcaFondo: '#0f172a',
    corteChipRelleno: '#1e293b',
    corteChipBorde: '#f87171',
    corteChipTexto: '#fecaca',
    corteChipTodasRelleno: '#ef4444',
    corteChipTodasBorde: '#f87171',
    corteChipTodasTexto: '#ffffff',
    neutralTrazo: '#475569',
    neutralSeleccionadoTrazo: '#94a3b8',
    atenuadaTrazo: '#475569',
    bloqueadaTrazo: '#64748b',
    bloqueadaChipRelleno: '#0f172a',
    bloqueadaChipBorde: '#475569',
    bloqueadaChipTexto: '#94a3b8',
    contenedorCompuestoRelleno: '#0f172a',
    contenedorCompuestoBorde: '#475569',
    rutasDisjuntas: [
      {
        trazo: '#34d399',
        halo: '#34d399',
        haloOpacidad: 0.2,
        rellenoPastilla: '#0f172a',
        bordePastilla: '#34d399',
        textoPastilla: '#a7f3d0',
        idMarcador: 'url(#p1-flecha-ruta-1)',
        nombreColor: 'esmeralda',
      },
      {
        trazo: '#38bdf8',
        halo: '#38bdf8',
        haloOpacidad: 0.2,
        rellenoPastilla: '#0f172a',
        bordePastilla: '#38bdf8',
        textoPastilla: '#bae6fd',
        idMarcador: 'url(#p1-flecha-ruta-2)',
        nombreColor: 'azul cielo',
      },
      {
        trazo: '#a78bfa',
        halo: '#a78bfa',
        haloOpacidad: 0.2,
        rellenoPastilla: '#0f172a',
        bordePastilla: '#a78bfa',
        textoPastilla: '#ddd6fe',
        idMarcador: 'url(#p1-flecha-ruta-3)',
        nombreColor: 'violeta',
      },
      {
        trazo: '#f472b6',
        halo: '#f472b6',
        haloOpacidad: 0.2,
        rellenoPastilla: '#0f172a',
        bordePastilla: '#f472b6',
        textoPastilla: '#fbcfe8',
        idMarcador: 'url(#p1-flecha-ruta-4)',
        nombreColor: 'rosa',
      },
    ],
    nodoEntradaRelleno: '#064e3b',
    nodoEntradaBorde: '#34d399',
    nodoEntradaTexto: '#f8fafc',
    nodoSalidaRelleno: '#0c4a6e',
    nodoSalidaBorde: '#38bdf8',
    nodoSalidaTexto: '#f8fafc',
    nodoSRelleno: '#1e293b',
    nodoSBorde: '#60a5fa',
    nodoSTexto: '#f8fafc',
    nodoTRelleno: '#291d16',
    nodoTBorde: '#fb923c',
    nodoTTexto: '#f8fafc',
    nodoNeutroRelleno: '#1e293b',
    nodoNeutroBorde: '#64748b',
    nodoNeutroTexto: '#f8fafc',
    badgeSBg: '#2563eb',
    badgeTBg: '#ea580c',
    badgeContorno: '#0f172a',
  },
  claro: {
    fondoLienzo: '#ffffff',
    puntoCuadricula: '#e2e8f0',
    seleccionHalo: '#0f172a',
    seleccionBorde: '#0f172a',
    seleccionChipRelleno: '#f8fafc',
    seleccionChipTexto: '#0f172a',
    caminoMinimoTrazo: '#d97706',
    caminoMinimoHalo: '#fde68a',
    caminoMinimoHaloOpacidad: 0.78,
    caminoMinimoPasoRelleno: '#fffbeb',
    caminoMinimoPasoBorde: '#d97706',
    caminoMinimoPasoTexto: '#92400e',
    caminoMinimoChipTodasRelleno: '#d97706',
    caminoMinimoChipTodasBorde: '#b45309',
    caminoMinimoChipTodasTexto: '#ffffff',
    corteTrazo: '#dc2626',
    corteHalo: '#fecaca',
    corteHaloOpacidad: 0.72,
    corteMarcaFondo: '#ffffff',
    corteChipRelleno: '#fef2f2',
    corteChipBorde: '#dc2626',
    corteChipTexto: '#991b1b',
    corteChipTodasRelleno: '#dc2626',
    corteChipTodasBorde: '#991b1b',
    corteChipTodasTexto: '#ffffff',
    neutralTrazo: '#cbd5e1',
    neutralSeleccionadoTrazo: '#64748b',
    atenuadaTrazo: '#94a3b8',
    bloqueadaTrazo: '#94a3b8',
    bloqueadaChipRelleno: '#f8fafc',
    bloqueadaChipBorde: '#94a3b8',
    bloqueadaChipTexto: '#475569',
    contenedorCompuestoRelleno: '#ffffff',
    contenedorCompuestoBorde: '#cbd5e1',
    rutasDisjuntas: [
      {
        trazo: '#059669',
        halo: '#a7f3d0',
        haloOpacidad: 0.55,
        rellenoPastilla: '#ecfdf5',
        bordePastilla: '#059669',
        textoPastilla: '#065f46',
        idMarcador: 'url(#p1-flecha-ruta-1)',
        nombreColor: 'esmeralda',
      },
      {
        trazo: '#0284c7',
        halo: '#bae6fe',
        haloOpacidad: 0.55,
        rellenoPastilla: '#f0f9ff',
        bordePastilla: '#0284c7',
        textoPastilla: '#075985',
        idMarcador: 'url(#p1-flecha-ruta-2)',
        nombreColor: 'azul cielo',
      },
      {
        trazo: '#7c3aed',
        halo: '#ddd6fe',
        haloOpacidad: 0.55,
        rellenoPastilla: '#f5f3ff',
        bordePastilla: '#7c3aed',
        textoPastilla: '#5b21b6',
        idMarcador: 'url(#p1-flecha-ruta-3)',
        nombreColor: 'violeta',
      },
      {
        trazo: '#db2777',
        halo: '#fbcfe8',
        haloOpacidad: 0.55,
        rellenoPastilla: '#fdf2f8',
        bordePastilla: '#db2777',
        textoPastilla: '#9d174d',
        idMarcador: 'url(#p1-flecha-ruta-4)',
        nombreColor: 'rosa',
      },
    ],
    nodoEntradaRelleno: '#ecfdf5',
    nodoEntradaBorde: '#059669',
    nodoEntradaTexto: '#064e3b',
    nodoSalidaRelleno: '#e0f2fe',
    nodoSalidaBorde: '#0284c7',
    nodoSalidaTexto: '#0c4a6e',
    nodoSRelleno: '#eff6ff',
    nodoSBorde: '#2563eb',
    nodoSTexto: '#0f172a',
    nodoTRelleno: '#fff7ed',
    nodoTBorde: '#ea580c',
    nodoTTexto: '#0f172a',
    nodoNeutroRelleno: '#ffffff',
    nodoNeutroBorde: '#475569',
    nodoNeutroTexto: '#0f172a',
    badgeSBg: '#2563eb',
    badgeTBg: '#c2410c',
    badgeContorno: '#ffffff',
  },
};

const ETIQUETAS_CAPAS: Record<CapaVisualizacion, string> = {
  todas: 'Todas las soluciones',
  'camino-minimo': 'Camino mínimo',
  'rutas-disjuntas': 'Rutas disjuntas',
  'corte-minimo': 'Corte mínimo',
};

interface DefinicionMarcador {
  readonly id: string;
  readonly color: string;
  readonly ancho: number;
  readonly alto: number;
}

function obtenerMarcadoresFlecha(
  paleta: PaletaLienzoLaberinto
): readonly DefinicionMarcador[] {
  return [
    {
      id: 'p1-flecha-camino-minimo',
      color: paleta.caminoMinimoTrazo,
      ancho: 10,
      alto: 9,
    },
    {
      id: 'p1-flecha-ruta-1',
      color: paleta.rutasDisjuntas[0].trazo,
      ancho: 10,
      alto: 9,
    },
    {
      id: 'p1-flecha-ruta-2',
      color: paleta.rutasDisjuntas[1].trazo,
      ancho: 10,
      alto: 9,
    },
    {
      id: 'p1-flecha-ruta-3',
      color: paleta.rutasDisjuntas[2].trazo,
      ancho: 10,
      alto: 9,
    },
    {
      id: 'p1-flecha-ruta-4',
      color: paleta.rutasDisjuntas[3].trazo,
      ancho: 10,
      alto: 9,
    },
    {
      id: 'p1-flecha-corte',
      color: paleta.corteTrazo,
      ancho: 10,
      alto: 9,
    },
    {
      id: 'p1-flecha-neutral',
      color: paleta.neutralTrazo,
      ancho: 9.5,
      alto: 8.5,
    },
    {
      id: 'p1-flecha-atenuada',
      color: paleta.atenuadaTrazo,
      ancho: 9.5,
      alto: 8.5,
    },
    {
      id: 'p1-flecha-bloqueada',
      color: paleta.bloqueadaTrazo,
      ancho: 9.5,
      alto: 8.5,
    },
  ];
}

function acotar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function obtenerPaletaRuta(
  paleta: PaletaLienzoLaberinto,
  indiceRuta: number
): PaletaRutaDisjunta {
  const indiceSeguro =
    Math.max(0, indiceRuta - 1) % paleta.rutasDisjuntas.length;
  return paleta.rutasDisjuntas[indiceSeguro];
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

function distanciaPuntoASegmento(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { readonly distancia: number; readonly t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const largoCuadrado = dx * dx + dy * dy;
  if (largoCuadrado < 1e-6) {
    return { distancia: Math.hypot(px - ax, py - ay), t: 0 };
  }

  const t = acotar(((px - ax) * dx + (py - ay) * dy) / largoCuadrado, 0, 1);
  const cx = ax + dx * t;
  const cy = ay + dy * t;
  return { distancia: Math.hypot(px - cx, py - cy), t };
}

function calcularGeometriaPasillo(
  pasillo: VistaPasilloSvg,
  espacios: readonly VistaEspacioSvg[]
): GeometriaPasillo | null {
  const { x1, y1, x2, y2 } = pasillo;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distancia = Math.hypot(dx, dy);
  if (distancia < 1) {
    return null;
  }

  let menorDistanciaIntermedia = Number.POSITIVE_INFINITY;
  for (const espacio of espacios) {
    if (espacio.id === pasillo.origen || espacio.id === pasillo.destino) {
      continue;
    }
    const { distancia: dist, t } = distanciaPuntoASegmento(
      espacio.x,
      espacio.y,
      x1,
      y1,
      x2,
      y2
    );
    if (t > 0.04 && t < 0.96 && dist < menorDistanciaIntermedia) {
      menorDistanciaIntermedia = dist;
    }
  }

  const umbralObstruccion = RADIO_NODO + 6;
  if (menorDistanciaIntermedia >= umbralObstruccion) {
    const ux = dx / distancia;
    const uy = dy / distancia;
    const inicioRecorte = Math.min(RADIO_NODO, distancia * 0.35);
    const finRecorte = Math.min(
      RADIO_NODO + HOLGURA_PUNTA_FLECHA,
      distancia * 0.4
    );
    const sx = x1 + ux * inicioRecorte;
    const sy = y1 + uy * inicioRecorte;
    const ex = x2 - ux * finRecorte;
    const ey = y2 - uy * finRecorte;

    return {
      tipo: 'recta',
      sx,
      sy,
      cx: (sx + ex) / 2,
      cy: (sy + ey) / 2,
      ex,
      ey,
      longitudVisible: Math.hypot(ex - sx, ey - sy),
    };
  }

  // Si un espacio intermedio obstruye la línea directa, arquea suavemente el pasillo para rodearlo.
  const ux = dx / distancia;
  const uy = dy / distancia;
  const nx = -uy;
  const ny = ux;
  const medioX = (x1 + x2) / 2;
  const medioY = (y1 + y2) / 2;
  const desplazamientos =
    menorDistanciaIntermedia < 14
      ? [92, -92, 124, -124]
      : [60, -60, 88, -88];

  let mejorCx = medioX;
  let mejorCy = medioY;
  let mejorHolgura = -1;

  for (const desplazamiento of desplazamientos) {
    const candCx = acotar(medioX + nx * desplazamiento, 22, ANCHO_LIENZO - 22);
    const candCy = acotar(medioY + ny * desplazamiento, 22, ALTO_LIENZO - 22);

    let menorHolgura = Number.POSITIVE_INFINITY;
    for (const espacio of espacios) {
      if (espacio.id === pasillo.origen || espacio.id === pasillo.destino) {
        continue;
      }
      for (const t of [0.25, 0.5, 0.75]) {
        const u = 1 - t;
        const bx = u * u * x1 + 2 * u * t * candCx + t * t * x2;
        const by = u * u * y1 + 2 * u * t * candCy + t * t * y2;
        const dist = Math.hypot(espacio.x - bx, espacio.y - by);
        if (dist < menorHolgura) {
          menorHolgura = dist;
        }
      }
    }

    if (menorHolgura > mejorHolgura) {
      mejorHolgura = menorHolgura;
      mejorCx = candCx;
      mejorCy = candCy;
    }
  }

  const d1x = mejorCx - x1;
  const d1y = mejorCy - y1;
  const len1 = Math.hypot(d1x, d1y) || 1;
  const inicioRecorte = Math.min(RADIO_NODO, len1 * 0.42);
  const sx = x1 + (d1x / len1) * inicioRecorte;
  const sy = y1 + (d1y / len1) * inicioRecorte;

  const d2x = x2 - mejorCx;
  const d2y = y2 - mejorCy;
  const len2 = Math.hypot(d2x, d2y) || 1;
  const finRecorte = Math.min(RADIO_NODO + HOLGURA_PUNTA_FLECHA, len2 * 0.42);
  const ex = x2 - (d2x / len2) * finRecorte;
  const ey = y2 - (d2y / len2) * finRecorte;

  return {
    tipo: 'curva',
    sx,
    sy,
    cx: mejorCx,
    cy: mejorCy,
    ex,
    ey,
    longitudVisible: Math.hypot(ex - sx, ey - sy),
  };
}

function evaluarEnGeometria(
  geometria: GeometriaPasillo,
  t: number
): PuntoYTangente {
  if (geometria.tipo === 'recta') {
    const dx = geometria.ex - geometria.sx;
    const dy = geometria.ey - geometria.sy;
    const dist = Math.hypot(dx, dy) || 1;
    return {
      x: geometria.sx + dx * t,
      y: geometria.sy + dy * t,
      ux: dx / dist,
      uy: dy / dist,
    };
  }

  const u = 1 - t;
  const x =
    u * u * geometria.sx +
    2 * u * t * geometria.cx +
    t * t * geometria.ex;
  const y =
    u * u * geometria.sy +
    2 * u * t * geometria.cy +
    t * t * geometria.ey;
  const dxdt =
    2 * u * (geometria.cx - geometria.sx) +
    2 * t * (geometria.ex - geometria.cx);
  const dydt =
    2 * u * (geometria.cy - geometria.sy) +
    2 * t * (geometria.ey - geometria.cy);
  const mag = Math.hypot(dxdt, dydt) || 1;

  return {
    x,
    y,
    ux: dxdt / mag,
    uy: dydt / mag,
  };
}

function crearChip(
  clave: string,
  texto: string,
  relleno: string,
  borde: string,
  colorTexto: string,
  anchoMinimo = 20
): ChipPastilla {
  return {
    clave,
    texto,
    relleno,
    borde,
    colorTexto,
    ancho: Math.max(anchoMinimo, Math.round(texto.length * 7.1 + 10)),
  };
}

function crearEstiloAtenuado(
  pasillo: VistaPasilloSvg,
  descripcionActivoFueraDeCapa: string,
  paleta: PaletaLienzoLaberinto
): EstiloVisualPasillo {
  const chipsAtenuado: ChipPastilla[] = pasillo.seleccionado
    ? [
        crearChip(
          'sel',
          pasillo.activo ? pasillo.id : `${pasillo.id} · Bloqueado`,
          paleta.seleccionChipRelleno,
          paleta.seleccionBorde,
          paleta.seleccionChipTexto,
          32
        ),
      ]
    : [];

  return {
    colorTrazo: paleta.atenuadaTrazo,
    anchoTrazo: pasillo.seleccionado ? 2.4 : 1.7,
    guion: pasillo.activo ? undefined : '6 4',
    idMarcador: pasillo.activo
      ? 'url(#p1-flecha-atenuada)'
      : 'url(#p1-flecha-bloqueada)',
    opacidadGrupo: pasillo.seleccionado ? 0.92 : 0.28,
    haloColor: null,
    haloAncho: 0,
    haloOpacidad: 0,
    mostrarMarcaCorte: false,
    chips: chipsAtenuado,
    descripcionEstado: pasillo.activo
      ? descripcionActivoFueraDeCapa
      : 'pasillo bloqueado',
  };
}

function obtenerEstiloPasillo(
  pasillo: VistaPasilloSvg,
  capaActiva: CapaVisualizacion,
  paleta: PaletaLienzoLaberinto,
  esOscuro: boolean
): EstiloVisualPasillo {
  if (capaActiva === 'camino-minimo') {
    if (pasillo.enCaminoMinimo && pasillo.ordenEnCaminoMinimo !== null) {
      return {
        colorTrazo: paleta.caminoMinimoTrazo,
        anchoTrazo: 3.6,
        idMarcador: 'url(#p1-flecha-camino-minimo)',
        opacidadGrupo: 1,
        haloColor: paleta.caminoMinimoHalo,
        haloAncho: 8.5,
        haloOpacidad: paleta.caminoMinimoHaloOpacidad,
        mostrarMarcaCorte: false,
        chips: [
          crearChip(
            'paso',
            `Paso ${pasillo.ordenEnCaminoMinimo}`,
            paleta.caminoMinimoPasoRelleno,
            paleta.caminoMinimoPasoBorde,
            paleta.caminoMinimoPasoTexto,
            46
          ),
        ],
        descripcionEstado: `parte del camino mínimo en el paso ${pasillo.ordenEnCaminoMinimo}`,
      };
    }

    return crearEstiloAtenuado(pasillo, 'fuera del camino mínimo', paleta);
  }

  if (capaActiva === 'rutas-disjuntas') {
    if (pasillo.indiceRutaDisjunta !== null) {
      const paletaRuta = obtenerPaletaRuta(paleta, pasillo.indiceRutaDisjunta);
      return {
        colorTrazo: paletaRuta.trazo,
        anchoTrazo: 3.5,
        idMarcador: paletaRuta.idMarcador,
        opacidadGrupo: 1,
        haloColor: paletaRuta.halo,
        haloAncho: 8,
        haloOpacidad: paletaRuta.haloOpacidad,
        mostrarMarcaCorte: false,
        chips: [
          crearChip(
            'ruta',
            `R${pasillo.indiceRutaDisjunta}`,
            paletaRuta.rellenoPastilla,
            paletaRuta.bordePastilla,
            paletaRuta.textoPastilla,
            30
          ),
        ],
        descripcionEstado: `pertenece a la ruta disjunta ${pasillo.indiceRutaDisjunta} (${paletaRuta.nombreColor})`,
      };
    }

    return crearEstiloAtenuado(
      pasillo,
      'fuera de la familia máxima de rutas disjuntas',
      paleta
    );
  }

  if (capaActiva === 'corte-minimo') {
    if (pasillo.enCorteMinimo) {
      return {
        colorTrazo: paleta.corteTrazo,
        anchoTrazo: 3.6,
        guion: '8 4',
        idMarcador: 'url(#p1-flecha-corte)',
        opacidadGrupo: 1,
        haloColor: paleta.corteHalo,
        haloAncho: 9,
        haloOpacidad: paleta.corteHaloOpacidad,
        mostrarMarcaCorte: true,
        chips: [
          crearChip(
            'corte',
            'Corte C',
            paleta.corteChipRelleno,
            paleta.corteChipBorde,
            paleta.corteChipTexto,
            54
          ),
        ],
        descripcionEstado: 'pertenece al corte mínimo C (S → T)',
      };
    }

    return crearEstiloAtenuado(pasillo, 'no cruza el corte mínimo C', paleta);
  }

  // Capa 'todas': distingue simultáneamente rutas disjuntas, camino mínimo (#k), corte mínimo (C //) y bloqueados.
  if (!pasillo.activo) {
    return {
      colorTrazo: paleta.bloqueadaTrazo,
      anchoTrazo: 2.2,
      guion: '6 4',
      idMarcador: 'url(#p1-flecha-bloqueada)',
      opacidadGrupo: 0.92,
      haloColor: null,
      haloAncho: 0,
      haloOpacidad: 0,
      mostrarMarcaCorte: false,
      chips: [
        crearChip(
          'bloqueado',
          'Bloqueado',
          paleta.bloqueadaChipRelleno,
          paleta.bloqueadaChipBorde,
          paleta.bloqueadaChipTexto,
          64
        ),
      ],
      descripcionEstado: 'pasillo bloqueado',
    };
  }

  const enAlgunaSolucion =
    pasillo.enCaminoMinimo ||
    pasillo.indiceRutaDisjunta !== null ||
    pasillo.enCorteMinimo;

  if (!enAlgunaSolucion) {
    const chipsNeutral: ChipPastilla[] = pasillo.seleccionado
      ? [
          crearChip(
            'sel',
            pasillo.id,
            paleta.seleccionChipRelleno,
            paleta.seleccionBorde,
            paleta.seleccionChipTexto,
            30
          ),
        ]
      : [];

    return {
      colorTrazo: pasillo.seleccionado
        ? paleta.neutralSeleccionadoTrazo
        : paleta.neutralTrazo,
      anchoTrazo: pasillo.seleccionado ? 2.4 : 1.85,
      idMarcador: pasillo.seleccionado
        ? 'url(#p1-flecha-atenuada)'
        : 'url(#p1-flecha-neutral)',
      opacidadGrupo: 1,
      haloColor: null,
      haloAncho: 0,
      haloOpacidad: 0,
      mostrarMarcaCorte: false,
      chips: chipsNeutral,
      descripcionEstado: 'activo sin pertenecer a las soluciones destacadas',
    };
  }

  const chips: ChipPastilla[] = [];
  const descripciones: string[] = [];

  if (pasillo.indiceRutaDisjunta !== null) {
    const paletaRuta = obtenerPaletaRuta(paleta, pasillo.indiceRutaDisjunta);
    chips.push(
      crearChip(
        'ruta',
        `R${pasillo.indiceRutaDisjunta}`,
        paletaRuta.rellenoPastilla,
        paletaRuta.bordePastilla,
        paletaRuta.textoPastilla,
        24
      )
    );
    descripciones.push(`ruta disjunta R${pasillo.indiceRutaDisjunta}`);
  }

  if (pasillo.enCaminoMinimo && pasillo.ordenEnCaminoMinimo !== null) {
    chips.push(
      crearChip(
        'camino',
        `#${pasillo.ordenEnCaminoMinimo}`,
        paleta.caminoMinimoChipTodasRelleno,
        paleta.caminoMinimoChipTodasBorde,
        paleta.caminoMinimoChipTodasTexto,
        22
      )
    );
    descripciones.push(`paso #${pasillo.ordenEnCaminoMinimo} del camino mínimo`);
  }

  if (pasillo.enCorteMinimo) {
    chips.push(
      crearChip(
        'corte',
        'C',
        paleta.corteChipTodasRelleno,
        paleta.corteChipTodasBorde,
        paleta.corteChipTodasTexto,
        19
      )
    );
    descripciones.push('corte mínimo C');
  }

  if (pasillo.indiceRutaDisjunta !== null) {
    const paletaRuta = obtenerPaletaRuta(paleta, pasillo.indiceRutaDisjunta);
    return {
      colorTrazo: paletaRuta.trazo,
      anchoTrazo: 3.3,
      idMarcador: paletaRuta.idMarcador,
      opacidadGrupo: 1,
      haloColor: pasillo.enCaminoMinimo
        ? paleta.caminoMinimoHalo
        : pasillo.enCorteMinimo
          ? paleta.corteHalo
          : paletaRuta.halo,
      haloAncho: pasillo.enCaminoMinimo ? 9 : 8,
      haloOpacidad: pasillo.enCaminoMinimo
        ? esOscuro
          ? 0.24
          : 0.55
        : pasillo.enCorteMinimo
          ? paleta.corteHaloOpacidad
          : Math.min(paletaRuta.haloOpacidad, 0.42),
      mostrarMarcaCorte: pasillo.enCorteMinimo,
      chips,
      descripcionEstado: descripciones.join(', '),
    };
  }

  if (pasillo.enCaminoMinimo) {
    return {
      colorTrazo: paleta.caminoMinimoTrazo,
      anchoTrazo: 3.4,
      idMarcador: 'url(#p1-flecha-camino-minimo)',
      opacidadGrupo: 1,
      haloColor: pasillo.enCorteMinimo
        ? paleta.corteHalo
        : paleta.caminoMinimoHalo,
      haloAncho: 9,
      haloOpacidad: pasillo.enCorteMinimo
        ? paleta.corteHaloOpacidad
        : paleta.caminoMinimoHaloOpacidad,
      mostrarMarcaCorte: pasillo.enCorteMinimo,
      chips,
      descripcionEstado: descripciones.join(', '),
    };
  }

  return {
    colorTrazo: paleta.corteTrazo,
    anchoTrazo: 3.5,
    guion: '8 4',
    idMarcador: 'url(#p1-flecha-corte)',
    opacidadGrupo: 1,
    haloColor: paleta.corteHalo,
    haloAncho: 9,
    haloOpacidad: paleta.corteHaloOpacidad,
    mostrarMarcaCorte: true,
    chips,
    descripcionEstado: descripciones.join(', '),
  };
}

function calcularDimensionesPastilla(chips: readonly ChipPastilla[]): {
  readonly ancho: number;
  readonly alto: number;
} {
  if (chips.length === 1) {
    return {
      ancho: Math.max(30, chips[0].ancho + 4),
      alto: 20,
    };
  }

  const anchoChips = chips.reduce((acum, chip) => acum + chip.ancho, 0);
  const anchoSeparadores = Math.max(0, chips.length - 1) * 3;
  return {
    ancho: anchoChips + anchoSeparadores + 8,
    alto: 22,
  };
}

function calcularPenalizacionPastilla(
  candidata: CajaPastilla,
  espacios: readonly VistaEspacioSvg[],
  mostrarParticionCorte: boolean,
  cajasOcupadas: readonly CajaPastilla[]
): number {
  let penalizacion = 0;
  const mediaW = candidata.ancho / 2;
  const mediaH = candidata.alto / 2;
  const radioSeguridad = RADIO_NODO + 10;

  for (const espacio of espacios) {
    const cercanoX = acotar(
      espacio.x,
      candidata.x - mediaW,
      candidata.x + mediaW
    );
    const cercanoY = acotar(
      espacio.y,
      candidata.y - mediaH,
      candidata.y + mediaH
    );
    const dist = Math.hypot(espacio.x - cercanoX, espacio.y - cercanoY);
    if (dist < radioSeguridad) {
      penalizacion += 1000 + (radioSeguridad - dist) * 24;
    }

    if (mostrarParticionCorte) {
      const badgeX = espacio.x + 18;
      const badgeY = espacio.y - 18;
      const cxBadge = acotar(
        badgeX,
        candidata.x - mediaW,
        candidata.x + mediaW
      );
      const cyBadge = acotar(
        badgeY,
        candidata.y - mediaH,
        candidata.y + mediaH
      );
      const distBadge = Math.hypot(badgeX - cxBadge, badgeY - cyBadge);
      if (distBadge < 12) {
        penalizacion += 600 + (12 - distBadge) * 20;
      }
    }
  }

  const margen = 5;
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
      penalizacion += 150 + solapeX * solapeY;
    }
  }

  return penalizacion;
}

// Probamos posiciones sobre la arista y desplazamientos laterales hasta hallar una que no tape nodos ni otras pastillas.
function ubicarPastillaSinSolapamiento(
  geometria: GeometriaPasillo,
  chips: readonly ChipPastilla[],
  espacios: readonly VistaEspacioSvg[],
  mostrarParticionCorte: boolean,
  cajasOcupadas: CajaPastilla[]
): CajaPastilla {
  const { ancho, alto } = calcularDimensionesPastilla(chips);
  const factores = [0.5, 0.36, 0.64, 0.27, 0.73, 0.43, 0.57];
  const desplazamientosPerpendiculares = [0, 15, -15];

  let mejorCaja: CajaPastilla | null = null;
  let menorPenalizacion = Number.POSITIVE_INFINITY;

  for (const desplazamiento of desplazamientosPerpendiculares) {
    for (const t of factores) {
      const punto = evaluarEnGeometria(geometria, t);
      const normalX = -punto.uy;
      const normalY = punto.ux;

      const candidata: CajaPastilla = {
        x: acotar(
          punto.x + normalX * desplazamiento,
          ancho / 2 + 6,
          ANCHO_LIENZO - ancho / 2 - 6
        ),
        y: acotar(
          punto.y + normalY * desplazamiento,
          alto / 2 + 6,
          ALTO_LIENZO - alto / 2 - 6
        ),
        ancho,
        alto,
      };

      const penalizacionBase = calcularPenalizacionPastilla(
        candidata,
        espacios,
        mostrarParticionCorte,
        cajasOcupadas
      );
      const penalizacion =
        penalizacionBase + (desplazamiento !== 0 ? 12 : 0);

      if (penalizacion < menorPenalizacion) {
        menorPenalizacion = penalizacion;
        mejorCaja = candidata;
      }
      if (penalizacion === 0) {
        cajasOcupadas.push(candidata);
        return candidata;
      }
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

// Ubicamos la marca "//" de corte en un tramo libre, lejos de nodos y pastillas.
function ubicarMarcaCorteSinSolapamiento(
  geometria: GeometriaPasillo,
  cajaPastilla: CajaPastilla | null,
  espacios: readonly VistaEspacioSvg[],
  mostrarParticionCorte: boolean
): PuntoYTangente | null {
  if (geometria.longitudVisible < 24) {
    return null;
  }

  const candidatosT = [0.22, 0.78, 0.32, 0.68, 0.5];
  let mejorPunto: PuntoYTangente | null = null;
  let mejorPuntaje = Number.NEGATIVE_INFINITY;

  for (const t of candidatosT) {
    const punto = evaluarEnGeometria(geometria, t);
    let minDistNodo = Number.POSITIVE_INFINITY;
    let penalizacionBadge = 0;

    for (const espacio of espacios) {
      const dist = Math.hypot(espacio.x - punto.x, espacio.y - punto.y);
      if (dist < minDistNodo) {
        minDistNodo = dist;
      }

      if (mostrarParticionCorte) {
        const distBadge = Math.hypot(
          espacio.x + 18 - punto.x,
          espacio.y - 18 - punto.y
        );
        if (distBadge < 16) {
          penalizacionBadge += (16 - distBadge) * 4;
        }
      }
    }

    let distanciaPastilla = 100;
    if (cajaPastilla !== null) {
      const dx = Math.max(
        0,
        Math.abs(punto.x - cajaPastilla.x) - cajaPastilla.ancho / 2
      );
      const dy = Math.max(
        0,
        Math.abs(punto.y - cajaPastilla.y) - cajaPastilla.alto / 2
      );
      distanciaPastilla = Math.hypot(dx, dy);
    }

    const puntaje =
      Math.min(minDistNodo - RADIO_NODO, 40) +
      Math.min(distanciaPastilla, 36) * 2 -
      penalizacionBadge;
    if (puntaje > mejorPuntaje) {
      mejorPuntaje = puntaje;
      mejorPunto = punto;
    }
  }

  return mejorPunto;
}

function obtenerEstiloEspacio(
  espacio: VistaEspacioSvg,
  mostrarParticionCorte: boolean,
  paleta: PaletaLienzoLaberinto
): {
  readonly relleno: string;
  readonly borde: string;
  readonly grosorBorde: number;
  readonly colorTexto: string;
} {
  if (espacio.rol === 'entrada') {
    return {
      relleno: paleta.nodoEntradaRelleno,
      borde: paleta.nodoEntradaBorde,
      grosorBorde: 2.8,
      colorTexto: paleta.nodoEntradaTexto,
    };
  }

  if (espacio.rol === 'salida') {
    return {
      relleno: paleta.nodoSalidaRelleno,
      borde: paleta.nodoSalidaBorde,
      grosorBorde: 2.8,
      colorTexto: paleta.nodoSalidaTexto,
    };
  }

  if (mostrarParticionCorte) {
    return espacio.ladoCorte === 'S'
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
 * Dibuja el grafo SVG interactivo del laberinto según la capa seleccionada, curvando los pasillos
 * que pasan por encima de otro espacio y ubicando las pastillas sin solapamiento.
 * Permite seleccionar pasillos, arrastrar espacios, alternar tema oscuro/claro y leer la leyenda.
 *
 * @param props Modelo de vista con capas, estado de recálculo, tema vigente, referencia SVG y callbacks.
 * @returns Tarjeta con cabecera, aviso opcional de recálculo, lienzo SVG y leyenda en una fila.
 */
export function LienzoLaberintoSvg({
  modeloVista,
  pendienteRecalculo,
  tema,
  svgRef,
  alSeleccionarPasillo,
  alMoverEspacio,
}: LienzoLaberintoSvgProps) {
  const [arrastreActivo, setArrastreActivo] =
    useState<EstadoArrastreEspacio | null>(null);

  const esOscuro = tema === 'oscuro';
  const paleta = PALETAS_LIENZO[tema];
  const marcadoresFlecha = obtenerMarcadoresFlecha(paleta);

  const mostrarParticionCorte =
    modeloVista.capaActiva === 'corte-minimo' ||
    modeloVista.capaActiva === 'todas';

  const sinTrayectoriaActiva =
    modeloVista.espacios.length > 0 &&
    !modeloVista.pasillos.some((pasillo) => pasillo.enCaminoMinimo);

  const manejarInicioArrastre = (
    espacio: VistaEspacioSvg,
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
      espacioId: espacio.id,
      pointerId: evento.pointerId,
      desfaseX: espacio.x - punto.x,
      desfaseY: espacio.y - punto.y,
    });
  };

  const manejarMovimientoArrastre = (
    espacio: VistaEspacioSvg,
    evento: PointerEvent<SVGGElement>
  ) => {
    if (
      arrastreActivo === null ||
      arrastreActivo.espacioId !== espacio.id ||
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
      acotar(punto.x + arrastreActivo.desfaseX, X_MIN_ESPACIO, X_MAX_ESPACIO)
    );
    const nuevaY = Math.round(
      acotar(punto.y + arrastreActivo.desfaseY, Y_MIN_ESPACIO, Y_MAX_ESPACIO)
    );

    alMoverEspacio(espacio.id, nuevaX, nuevaY);
  };

  const manejarFinArrastre = (
    espacio: VistaEspacioSvg,
    evento: PointerEvent<SVGGElement>
  ) => {
    if (
      arrastreActivo === null ||
      arrastreActivo.espacioId !== espacio.id ||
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

  const manejarTeclaPasillo = (
    pasillo: VistaPasilloSvg,
    evento: KeyboardEvent<SVGGElement>
  ) => {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      evento.stopPropagation();
      alSeleccionarPasillo(pasillo.seleccionado ? null : pasillo.id);
    }
  };

  // Ordena por relevancia visual para que los pasillos de solución reserven primero las mejores posiciones de pastilla.
  const pasillosBase = modeloVista.pasillos
    .map((pasillo, indiceOriginal) => {
      const geometria = calcularGeometriaPasillo(pasillo, modeloVista.espacios);
      if (geometria === null) {
        return null;
      }

      const estilo = obtenerEstiloPasillo(
        pasillo,
        modeloVista.capaActiva,
        paleta,
        esOscuro
      );
      let prioridadVisual = 0;
      if (pasillo.seleccionado) {
        prioridadVisual += 100;
      }
      if (pasillo.visibleEnCapa) {
        prioridadVisual += 40;
      }
      if (pasillo.enCorteMinimo) {
        prioridadVisual += 15;
      }
      if (pasillo.enCaminoMinimo) {
        prioridadVisual += 10;
      }
      if (pasillo.indiceRutaDisjunta !== null) {
        prioridadVisual += 5;
      }
      if (!pasillo.activo) {
        prioridadVisual += 2;
      }

      return {
        pasillo,
        geometria,
        estilo,
        prioridadVisual,
        indiceOriginal,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const ordenReservaPastillas = [...pasillosBase].sort(
    (a, b) =>
      b.prioridadVisual - a.prioridadVisual ||
      a.indiceOriginal - b.indiceOriginal
  );

  const cajasOcupadas: CajaPastilla[] = [];
  const pastillasCalculadas = new Map<string, CajaPastilla | null>();
  for (const item of ordenReservaPastillas) {
    if (item.estilo.chips.length === 0) {
      pastillasCalculadas.set(item.pasillo.id, null);
      continue;
    }

    const caja = ubicarPastillaSinSolapamiento(
      item.geometria,
      item.estilo.chips,
      modeloVista.espacios,
      mostrarParticionCorte,
      cajasOcupadas
    );
    pastillasCalculadas.set(item.pasillo.id, caja);
  }

  const pasillosOrdenadosPintado: PasilloPreparado[] = [...pasillosBase]
    .sort(
      (a, b) =>
        a.prioridadVisual - b.prioridadVisual ||
        a.indiceOriginal - b.indiceOriginal
    )
    .map((item) => {
      const cajaPastilla = pastillasCalculadas.get(item.pasillo.id) ?? null;
      const puntoMarcaCorte = item.estilo.mostrarMarcaCorte
        ? ubicarMarcaCorteSinSolapamiento(
            item.geometria,
            cajaPastilla,
            modeloVista.espacios,
            mostrarParticionCorte
          )
        : null;

      return {
        pasillo: item.pasillo,
        geometria: item.geometria,
        estilo: item.estilo,
        cajaPastilla,
        puntoMarcaCorte,
        prioridadVisual: item.prioridadVisual,
      };
    });

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="truncate text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Mapa dirigido del laberinto
          </h2>
          <span className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Capa: {ETIQUETAS_CAPAS[modeloVista.capaActiva]}
          </span>
          {sinTrayectoriaActiva && (
            <span className="shrink-0 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300">
              Sin conexión s → t (k* = 0, C = ∅)
            </span>
          )}
        </div>
        <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
          Clic en un pasillo para editar · Arrastra los espacios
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
            Hay cambios pendientes en los pasillos o extremos. Presiona{' '}
            <strong className="font-semibold">Recalcular</strong> para
            actualizar camino mínimo, rutas disjuntas y corte mínimo.
          </span>
        </div>
      )}

      <div className="bg-slate-50/40 p-2 dark:bg-slate-950/50 sm:p-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${ANCHO_LIENZO} ${ALTO_LIENZO}`}
          role="img"
          aria-label={`Diagrama interactivo del laberinto dirigido en capa ${ETIQUETAS_CAPAS[modeloVista.capaActiva]}`}
          className="block h-auto w-full select-none rounded-xl border border-slate-200/80 dark:border-slate-800"
        >
          <defs>
            <pattern
              id="p1-cuadricula-puntos"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="10" cy="10" r="1.1" fill={paleta.puntoCuadricula} />
            </pattern>
            {marcadoresFlecha.map((marcador) => (
              <marker
                key={marcador.id}
                id={marcador.id}
                viewBox="0 0 10 9"
                refX="8.2"
                refY="4.5"
                markerWidth={marcador.ancho}
                markerHeight={marcador.alto}
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path
                  d="M 0 0.8 L 9.5 4.5 L 0 8.2 L 1.8 4.5 z"
                  fill={marcador.color}
                />
              </marker>
            ))}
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
            fill="url(#p1-cuadricula-puntos)"
            onClick={() => alSeleccionarPasillo(null)}
          />

          <g>
            {pasillosOrdenadosPintado.map(
              ({ pasillo, geometria, estilo, puntoMarcaCorte }) => {
                const dTrazo =
                  geometria.tipo === 'curva'
                    ? `M ${geometria.sx} ${geometria.sy} Q ${geometria.cx} ${geometria.cy} ${geometria.ex} ${geometria.ey}`
                    : `M ${geometria.sx} ${geometria.sy} L ${geometria.ex} ${geometria.ey}`;

                const normalCorteX =
                  puntoMarcaCorte !== null ? -puntoMarcaCorte.uy : 0;
                const normalCorteY =
                  puntoMarcaCorte !== null ? puntoMarcaCorte.ux : 0;

                return (
                  <g
                    key={pasillo.id}
                    role="button"
                    tabIndex={0}
                    opacity={estilo.opacidadGrupo}
                    aria-label={`Pasillo ${pasillo.id} de ${pasillo.origen} a ${pasillo.destino}, ${estilo.descripcionEstado}${
                      pasillo.agregadoPorUsuario ? ', agregado por usuario' : ''
                    }`}
                    onClick={(evento) => {
                      evento.stopPropagation();
                      alSeleccionarPasillo(
                        pasillo.seleccionado ? null : pasillo.id
                      );
                    }}
                    onKeyDown={(evento) => manejarTeclaPasillo(pasillo, evento)}
                    style={{ cursor: 'pointer' }}
                  >
                    <title>
                      {`Pasillo ${pasillo.id}: ${pasillo.origen} → ${pasillo.destino} (${estilo.descripcionEstado}${
                        pasillo.agregadoPorUsuario
                          ? ', agregado por usuario'
                          : ''
                      })`}
                    </title>

                    <path
                      d={dTrazo}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={16}
                    />

                    {pasillo.seleccionado && (
                      <path
                        d={dTrazo}
                        fill="none"
                        stroke={paleta.seleccionHalo}
                        strokeWidth={estilo.anchoTrazo + 7}
                        strokeOpacity={esOscuro ? 0.35 : 0.3}
                        strokeLinecap="round"
                      />
                    )}

                    {estilo.haloColor !== null && (
                      <path
                        d={dTrazo}
                        fill="none"
                        stroke={estilo.haloColor}
                        strokeWidth={estilo.haloAncho}
                        strokeOpacity={estilo.haloOpacidad}
                        strokeLinecap="round"
                      />
                    )}

                    <path
                      d={dTrazo}
                      fill="none"
                      stroke={estilo.colorTrazo}
                      strokeWidth={estilo.anchoTrazo}
                      strokeDasharray={estilo.guion}
                      strokeLinecap="butt"
                      markerEnd={estilo.idMarcador}
                    />

                    {puntoMarcaCorte !== null && (
                      <g>
                        {(
                          [
                            {
                              clave: 'fondo',
                              color: paleta.corteMarcaFondo,
                              grosor: 4.5,
                            },
                            {
                              clave: 'trazo',
                              color: paleta.corteTrazo,
                              grosor: 2.2,
                            },
                          ] as const
                        ).map((capa) => (
                          <g
                            key={capa.clave}
                            stroke={capa.color}
                            strokeWidth={capa.grosor}
                            strokeLinecap="round"
                          >
                            {([-2.5, 2.5] as const).map((desfase) => (
                              <line
                                key={desfase}
                                x1={
                                  puntoMarcaCorte.x -
                                  normalCorteX * 6.5 +
                                  puntoMarcaCorte.ux * desfase
                                }
                                y1={
                                  puntoMarcaCorte.y -
                                  normalCorteY * 6.5 +
                                  puntoMarcaCorte.uy * desfase
                                }
                                x2={
                                  puntoMarcaCorte.x +
                                  normalCorteX * 6.5 +
                                  puntoMarcaCorte.ux * desfase
                                }
                                y2={
                                  puntoMarcaCorte.y +
                                  normalCorteY * 6.5 +
                                  puntoMarcaCorte.uy * desfase
                                }
                              />
                            ))}
                          </g>
                        ))}
                      </g>
                    )}
                  </g>
                );
              }
            )}
          </g>

          <g>
            {pasillosOrdenadosPintado.map(
              ({ pasillo, estilo, cajaPastilla }) => {
                if (cajaPastilla === null || estilo.chips.length === 0) {
                  return null;
                }

                const esSimple = estilo.chips.length === 1;
                let cursorX = cajaPastilla.x - cajaPastilla.ancho / 2 + 4;

                return (
                  <g
                    key={`pastilla-${pasillo.id}`}
                    aria-hidden="true"
                    onClick={(evento) => {
                      evento.stopPropagation();
                      alSeleccionarPasillo(
                        pasillo.seleccionado ? null : pasillo.id
                      );
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {pasillo.seleccionado && (
                      <rect
                        x={cajaPastilla.x - cajaPastilla.ancho / 2 - 2.5}
                        y={cajaPastilla.y - cajaPastilla.alto / 2 - 2.5}
                        width={cajaPastilla.ancho + 5}
                        height={cajaPastilla.alto + 5}
                        rx={11}
                        fill="none"
                        stroke={paleta.seleccionHalo}
                        strokeWidth={2.2}
                      />
                    )}

                    {esSimple ? (
                      <>
                        <rect
                          x={cajaPastilla.x - cajaPastilla.ancho / 2}
                          y={cajaPastilla.y - cajaPastilla.alto / 2}
                          width={cajaPastilla.ancho}
                          height={cajaPastilla.alto}
                          rx={9}
                          fill={estilo.chips[0].relleno}
                          stroke={
                            pasillo.seleccionado
                              ? paleta.seleccionBorde
                              : estilo.chips[0].borde
                          }
                          strokeWidth={pasillo.seleccionado ? 1.8 : 1.25}
                        />
                        <text
                          x={cajaPastilla.x}
                          y={cajaPastilla.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={10.5}
                          fontWeight={700}
                          fill={estilo.chips[0].colorTexto}
                          fontFamily={FUENTE_SVG}
                        >
                          {estilo.chips[0].texto}
                        </text>
                      </>
                    ) : (
                      <>
                        <rect
                          x={cajaPastilla.x - cajaPastilla.ancho / 2}
                          y={cajaPastilla.y - cajaPastilla.alto / 2}
                          width={cajaPastilla.ancho}
                          height={cajaPastilla.alto}
                          rx={10}
                          fill={paleta.contenedorCompuestoRelleno}
                          stroke={
                            pasillo.seleccionado
                              ? paleta.seleccionBorde
                              : paleta.contenedorCompuestoBorde
                          }
                          strokeWidth={pasillo.seleccionado ? 1.8 : 1.2}
                        />
                        {estilo.chips.map((chip) => {
                          const chipX = cursorX;
                          const chipY = cajaPastilla.y - 8;
                          cursorX += chip.ancho + 3;

                          return (
                            <g key={chip.clave}>
                              <rect
                                x={chipX}
                                y={chipY}
                                width={chip.ancho}
                                height={16}
                                rx={6}
                                fill={chip.relleno}
                                stroke={chip.borde}
                                strokeWidth={1.1}
                              />
                              <text
                                x={chipX + chip.ancho / 2}
                                y={cajaPastilla.y}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize={10}
                                fontWeight={700}
                                fill={chip.colorTexto}
                                fontFamily={FUENTE_SVG}
                              >
                                {chip.texto}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    )}
                  </g>
                );
              }
            )}
          </g>

          <g>
            {modeloVista.espacios.map((espacio) => {
              const estiloEspacio = obtenerEstiloEspacio(
                espacio,
                mostrarParticionCorte,
                paleta
              );
              const esArrastrado = arrastreActivo?.espacioId === espacio.id;
              const esExtremo =
                espacio.rol === 'entrada' || espacio.rol === 'salida';

              return (
                <g
                  key={espacio.id}
                  transform={`translate(${espacio.x}, ${espacio.y})`}
                  onPointerDown={(evento) =>
                    manejarInicioArrastre(espacio, evento)
                  }
                  onPointerMove={(evento) =>
                    manejarMovimientoArrastre(espacio, evento)
                  }
                  onPointerUp={(evento) => manejarFinArrastre(espacio, evento)}
                  onPointerCancel={(evento) =>
                    manejarFinArrastre(espacio, evento)
                  }
                  style={{
                    cursor: esArrastrado ? 'grabbing' : 'grab',
                    touchAction: 'none',
                  }}
                >
                  <title>
                    {`${espacio.etiqueta} — ${espacio.descripcion}${
                      espacio.rol === 'entrada'
                        ? ' (Entrada s)'
                        : espacio.rol === 'salida'
                          ? ' (Salida t)'
                          : ''
                    }${
                      mostrarParticionCorte
                        ? ` · Conjunto ${espacio.ladoCorte}`
                        : ''
                    }`}
                  </title>

                  {esArrastrado && (
                    <circle
                      r={33}
                      fill="none"
                      stroke={paleta.seleccionHalo}
                      strokeWidth={2.2}
                      strokeDasharray="4 3"
                    />
                  )}

                  {esExtremo && (
                    <circle
                      r={29.5}
                      fill="none"
                      stroke={estiloEspacio.borde}
                      strokeWidth={1.6}
                      strokeOpacity={esOscuro ? 0.65 : 0.78}
                    />
                  )}

                  <circle
                    r={RADIO_NODO}
                    fill={estiloEspacio.relleno}
                    stroke={estiloEspacio.borde}
                    strokeWidth={estiloEspacio.grosorBorde}
                  />

                  <text
                    x={0}
                    y={0}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={espacio.id.length > 3 ? 11 : 13.5}
                    fontWeight={700}
                    fill={estiloEspacio.colorTexto}
                    fontFamily={FUENTE_SVG}
                    style={{ pointerEvents: 'none', userSelect: 'none' }}
                  >
                    {espacio.id}
                  </text>

                  {mostrarParticionCorte && (
                    <g
                      transform="translate(18, -18)"
                      style={{ pointerEvents: 'none' }}
                    >
                      <circle
                        r={8.5}
                        fill={
                          espacio.ladoCorte === 'S'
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
                        {espacio.ladoCorte}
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-200 bg-slate-50/90 px-4 py-2 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-300 xl:flex-nowrap">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-3 w-3 rounded-full border-2 border-emerald-600 bg-emerald-100 dark:border-emerald-400 dark:bg-emerald-900"
            aria-hidden="true"
          />
          Entrada (s)
        </span>

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block h-3 w-3 rounded-full border-2 border-sky-600 bg-sky-100 dark:border-sky-400 dark:bg-sky-900"
            aria-hidden="true"
          />
          Salida (t)
        </span>

        {(modeloVista.capaActiva === 'todas' ||
          modeloVista.capaActiva === 'camino-minimo') && (
          <span
            title="Camino más corto en cantidad de pasillos d_G(s, t)"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-amber-800 dark:text-amber-300"
          >
            <span
              className="inline-flex h-4 items-center rounded-sm bg-amber-600 px-1 text-[10px] font-bold text-white dark:bg-amber-500 dark:text-slate-950"
              aria-hidden="true"
            >
              {modeloVista.capaActiva === 'todas' ? '#k' : 'Paso k'}
            </span>
            Camino mín.
          </span>
        )}

        {(modeloVista.capaActiva === 'todas' ||
          modeloVista.capaActiva === 'rutas-disjuntas') && (
          <span
            title="Rutas arista-disjuntas máximas entre s y t (R1–R4)"
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
              <span
                className="inline-block h-0.5 w-3 rounded-full bg-emerald-600 dark:bg-emerald-400"
                aria-hidden="true"
              />
              R1
            </span>
            <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
              <span
                className="inline-block h-0.5 w-3 rounded-full bg-sky-600 dark:bg-sky-400"
                aria-hidden="true"
              />
              R2
            </span>
            <span className="inline-flex items-center gap-1 text-violet-700 dark:text-violet-300">
              <span
                className="inline-block h-0.5 w-3 rounded-full bg-violet-600 dark:bg-violet-400"
                aria-hidden="true"
              />
              R3
            </span>
            <span className="inline-flex items-center gap-1 text-pink-700 dark:text-pink-300">
              <span
                className="inline-block h-0.5 w-3 rounded-full bg-pink-600 dark:bg-pink-400"
                aria-hidden="true"
              />
              R4
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              (disjuntas)
            </span>
          </span>
        )}

        {mostrarParticionCorte && (
          <>
            <span
              title="Pasillos críticos del corte mínimo C (S → T)"
              className="inline-flex items-center gap-1 whitespace-nowrap text-red-700 dark:text-red-400"
            >
              <span
                className="inline-block w-3.5 border-t-2 border-dashed border-red-600 dark:border-red-400"
                aria-hidden="true"
              />
              <span className="font-mono font-bold">//</span>
              Corte (C)
            </span>

            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white"
                aria-hidden="true"
              >
                S
              </span>
              Lado S
            </span>

            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-orange-600 text-[9px] font-bold text-white"
                aria-hidden="true"
              >
                T
              </span>
              Lado T
            </span>
          </>
        )}

        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-500 dark:text-slate-400">
          <span
            className="inline-block w-4 border-t-2 border-dashed border-slate-400 dark:border-slate-500"
            aria-hidden="true"
          />
          Bloqueado
        </span>

        {modeloVista.capaActiva !== 'todas' && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-500 dark:text-slate-400">
            <span
              className="inline-block h-0.5 w-3.5 bg-slate-300 dark:bg-slate-600"
              aria-hidden="true"
            />
            Fuera de capa
          </span>
        )}
      </div>
    </section>
  );
}
