/** Representa un centro o nodo logístico dentro de la red de distribución. */
export interface NodoLogistico {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly x: number;
  readonly y: number;
}

/** Representa una ruta dirigida entre dos nodos logísticos con su capacidad máxima. */
export interface RutaTransporte {
  readonly id: string;
  readonly origen: string;
  readonly destino: string;
  readonly capacidad: number;
  readonly activa: boolean;
  readonly agregadaPorUsuario?: boolean;
}

/** Modela la red de distribución completa, incluyendo sus nodos, rutas y extremos s y t. */
export interface RedDistribucion {
  readonly nodos: readonly NodoLogistico[];
  readonly rutas: readonly RutaTransporte[];
  readonly origenId: string;
  readonly destinoId: string;
}

/** Resultado de validar la estructura de la red o una modificación sobre ella. */
export type ResultadoValidacion =
  | { readonly valido: true }
  | { readonly valido: false; readonly errores: readonly string[] };

/** Representa una arista con capacidad residual positiva en la red residual final. */
export interface AristaResidual {
  readonly origen: string;
  readonly destino: string;
  readonly capacidadResidual: number;
  readonly esInversa: boolean;
}

/** Representa el grafo residual mediante listas de adyacencia con capacidades residuales. */
export interface GrafoResidual {
  readonly nodos: readonly string[];
  readonly adyacencia: Map<string, Map<string, number>>;
}

/** Registra una iteración de aumento de flujo a lo largo de un camino aumentante. */
export interface PasoAumento {
  readonly iteracion: number;
  readonly caminoNodos: readonly string[];
  readonly cuelloBotella: number;
  readonly flujoAcumulado: number;
}

/** Identificador de los algoritmos disponibles para resolver el flujo máximo. */
export type EstrategiaFlujoMaximo = 'edmonds-karp' | 'ford-fulkerson-dfs';

/** Detalle del flujo asignado sobre una ruta específica de la red. */
export interface FlujoPorRuta {
  readonly rutaId: string;
  readonly origen: string;
  readonly destino: string;
  readonly capacidad: number;
  readonly flujo: number;
  readonly activa: boolean;
  readonly saturada: boolean;
}

/** Describe el corte mínimo (S, T) obtenido desde la red residual final. */
export interface CorteMinimo {
  readonly conjuntoS: readonly string[];
  readonly conjuntoT: readonly string[];
  readonly rutasCorte: readonly RutaTransporte[];
  readonly rutasInversasTS: readonly RutaTransporte[];
  readonly capacidadCorte: number;
}

/** Resultado completo producido por un resolvedor de flujo máximo. */
export interface ResultadoFlujoMaximo {
  readonly estrategia: EstrategiaFlujoMaximo;
  readonly nombreEstrategia: string;
  readonly origenId: string;
  readonly destinoId: string;
  readonly valorFlujoMaximo: number;
  readonly flujosPorRuta: readonly FlujoPorRuta[];
  readonly pasosAumento: readonly PasoAumento[];
  readonly corteMinimo: CorteMinimo;
  readonly aristasResiduales: readonly AristaResidual[];
}

/** Balance de flujo entrante y saliente en un nodo intermedio. */
export interface DetalleConservacionNodo {
  readonly nodoId: string;
  readonly flujoEntrante: number;
  readonly flujoSaliente: number;
  readonly cumple: boolean;
}

/** Reporte de verificación que comprueba capacidades, conservación, corte mínimo y partición. */
export interface ReporteVerificacion {
  readonly cumpleCapacidades: boolean;
  readonly violacionesCapacidad: readonly string[];
  readonly cumpleConservacion: boolean;
  readonly detalleConservacion: readonly DetalleConservacionNodo[];
  readonly flujoNetoOrigen: number;
  readonly flujoNetoDestino: number;
  readonly coincideValorOrigen: boolean;
  readonly coincideFlujoYCorte: boolean;
  readonly particionValida: boolean;
  readonly todoValido: boolean;
}

/** Agrupa el resultado del flujo máximo junto con su reporte de verificación. */
export interface ResultadoSimulacionRed {
  readonly flujo: ResultadoFlujoMaximo;
  readonly verificacion: ReporteVerificacion;
}

/** Identificadores de los escenarios predefinidos del proyecto. */
export type IdEscenarioRed =
  | 'preset0-figura1'
  | 'preset1-inicial'
  | 'preset2-disrupcion'
  | 'preset3-expansion'
  | 'preset4-manual';

/** Define un escenario predefinido junto con sus metadatos de comparación y validación. */
export interface EscenarioPredefinido {
  readonly id: IdEscenarioRed;
  readonly nombre: string;
  readonly subtitulo: string;
  readonly descripcion: string;
  readonly esConfiguracionComparada: boolean;
  readonly exigeRestriccionesIniciales: boolean;
  readonly red: RedDistribucion;
}

/** Resumen comparativo de métricas clave entre las configuraciones del estudio. */
export interface ResumenComparacionConfiguracion {
  readonly escenarioId: IdEscenarioRed;
  readonly nombre: string;
  readonly cantidadNodos: number;
  readonly rutasActivas: number;
  readonly rutasDesactivadas: number;
  readonly valorFlujoMaximo: number;
  readonly capacidadCorte: number;
  readonly iteracionesBfs: number;
  readonly conjuntoS: readonly string[];
  readonly conjuntoT: readonly string[];
  readonly arcosCorteTexto: readonly string[];
  readonly diferenciaRespectoInicial: number;
}
