/** Representa un espacio o intersección dentro del laberinto dirigido. */
export interface EspacioLaberinto {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly x: number;
  readonly y: number;
}

/** Representa un pasillo unidireccional entre dos espacios del laberinto. */
export interface PasilloDirigido {
  readonly id: string;
  readonly origen: string;
  readonly destino: string;
  readonly activo: boolean;
  readonly agregadoPorUsuario?: boolean;
}

/** Estructura completa del laberinto con sus espacios, pasillos y extremos de entrada y salida. */
export interface Laberinto {
  readonly espacios: readonly EspacioLaberinto[];
  readonly pasillos: readonly PasilloDirigido[];
  readonly entradaId: string;
  readonly salidaId: string;
}

/** Resultado de validar la estructura del laberinto o una edición del usuario. */
export type ResultadoValidacion =
  | { readonly valido: true }
  | { readonly valido: false; readonly errores: readonly string[] };

/** Tipo discriminado estricto: cuando no existe camino, jamás se asigna longitud numérica. */
export type ResultadoCaminoMinimo =
  | {
      readonly existe: true;
      readonly longitud: number;
      readonly nodos: readonly string[];
      readonly pasilloIds: readonly string[];
    }
  | {
      readonly existe: false;
      readonly mensaje: string;
    };

/** Describe un camino dirigido simple encontrado entre la entrada y la salida. */
export interface CaminoDirigido {
  readonly indice: number;
  readonly longitud: number;
  readonly nodos: readonly string[];
  readonly pasilloIds: readonly string[];
}

/** Resultado del cálculo de la cantidad máxima de caminos dirigidos arista-disjuntos. */
export interface ResultadoCaminosDisjuntos {
  readonly cantidadMaxima: number;
  readonly caminos: readonly CaminoDirigido[];
  readonly pasilloIdsConFlujo: readonly string[];
}

/** Describe el corte mínimo (S, T) en pasillos que separa la entrada de la salida. */
export interface CorteMinimoPasillos {
  readonly conjuntoS: readonly string[];
  readonly conjuntoT: readonly string[];
  readonly pasillosCorte: readonly PasilloDirigido[];
  readonly cardinalidad: number;
}

/** Reporte independiente que verifica camino mínimo, rutas disjuntas, corte mínimo y desconexión. */
export interface ReporteVerificacionLaberinto {
  readonly caminoMinimoValido: boolean;
  readonly caminosRespetanSentidoYActivos: boolean;
  readonly sinPasillosCompartidos: boolean;
  readonly cardinalidadCoincideConCorte: boolean;
  readonly corteDesconectaLaberinto: boolean;
  readonly casoDesconexionConsistente: boolean;
  readonly errores: readonly string[];
  readonly todoValido: boolean;
}

/** Resultado completo del análisis de un laberinto: camino mínimo, rutas disjuntas, corte y verificación. */
export interface ResultadoAnalisisLaberinto {
  readonly entradaId: string;
  readonly salidaId: string;
  readonly caminoMinimo: ResultadoCaminoMinimo;
  readonly caminosDisjuntos: ResultadoCaminosDisjuntos;
  readonly corteMinimo: CorteMinimoPasillos;
  readonly verificacion: ReporteVerificacionLaberinto;
}

/** Capas de visualización seleccionables sobre el lienzo del laberinto. */
export type CapaVisualizacion =
  | 'todas'
  | 'camino-minimo'
  | 'rutas-disjuntas'
  | 'corte-minimo';

/** Identificadores de los escenarios predefinidos del proyecto. */
export type IdEscenarioLaberinto =
  | 'preset0-figura1'
  | 'preset1-inicial'
  | 'preset2-bloqueo'
  | 'preset3-expansion'
  | 'preset4-manual';

/** Define un escenario predefinido junto con sus metadatos de comparación y validación. */
export interface EscenarioLaberinto {
  readonly id: IdEscenarioLaberinto;
  readonly nombre: string;
  readonly subtitulo: string;
  readonly descripcion: string;
  readonly esConfiguracionComparada: boolean;
  readonly exigeRestriccionesIniciales: boolean;
  readonly laberinto: Laberinto;
}

/** Resumen comparativo de métricas entre las configuraciones del estudio. */
export interface ResumenComparacionLaberinto {
  readonly escenarioId: IdEscenarioLaberinto;
  readonly nombre: string;
  readonly cantidadEspacios: number;
  readonly pasillosActivos: number;
  readonly pasillosBloqueados: number;
  readonly existeCamino: boolean;
  readonly longitudMinimaTexto: string;
  readonly cantidadCaminosDisjuntos: number;
  readonly cardinalidadCorteMinimo: number;
  readonly pasillosCorteTexto: readonly string[];
}
