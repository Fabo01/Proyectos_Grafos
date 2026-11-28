import { obtenerEscenarioRedPorId } from '../datos/escenarios';
import { ejecutarSimulacionFlujo } from '../dominio/simulador';
import type {
  EstrategiaFlujoMaximo,
  IdEscenarioRed,
  RedDistribucion,
  ResultadoSimulacionRed,
  RutaTransporte,
} from '../dominio/tipos';
import {
  validarCapacidadRuta,
  validarNuevaRuta,
  validarSeleccionExtremos,
} from '../dominio/validadores';

const X_MIN_LIENZO = 40;
const X_MAX_LIENZO = 780;
const Y_MIN_LIENZO = 40;
const Y_MAX_LIENZO = 420;

/** Estado completo del simulador de la red de distribución de paquetes. */
export interface EstadoSimuladorRed {
  readonly escenarioActualId: IdEscenarioRed;
  readonly red: RedDistribucion;
  readonly estrategia: EstrategiaFlujoMaximo;
  readonly resultado: ResultadoSimulacionRed;
  readonly pendienteRecalculo: boolean;
  readonly recalculoAutomatico: boolean;
  readonly mostrarRedResidual: boolean;
  readonly mostrarCorteMinimo: boolean;
  readonly rutaSeleccionadaId: string | null;
  readonly ultimoError: string | null;
}

/** Acciones soportadas por el reductor de estado del simulador de flujo máximo. */
export type AccionSimuladorRed =
  | { readonly tipo: 'CARGAR_ESCENARIO'; readonly escenarioId: IdEscenarioRed }
  | { readonly tipo: 'RESTAURAR_ESCENARIO' }
  | {
      readonly tipo: 'CAMBIAR_EXTREMOS';
      readonly origenId: string;
      readonly destinoId: string;
    }
  | { readonly tipo: 'ALTERNAR_ACTIVA_RUTA'; readonly rutaId: string }
  | {
      readonly tipo: 'CAMBIAR_CAPACIDAD_RUTA';
      readonly rutaId: string;
      readonly capacidad: number;
    }
  | {
      readonly tipo: 'AGREGAR_RUTA';
      readonly origen: string;
      readonly destino: string;
      readonly capacidad: number;
    }
  | { readonly tipo: 'ELIMINAR_RUTA_USUARIO'; readonly rutaId: string }
  | {
      readonly tipo: 'MOVER_NODO';
      readonly nodoId: string;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly tipo: 'CAMBIAR_ESTRATEGIA';
      readonly estrategia: EstrategiaFlujoMaximo;
    }
  | { readonly tipo: 'ALTERNAR_RECALCULO_AUTOMATICO' }
  | { readonly tipo: 'ALTERNAR_RED_RESIDUAL' }
  | { readonly tipo: 'ALTERNAR_CORTE_MINIMO' }
  | { readonly tipo: 'SELECCIONAR_RUTA'; readonly rutaId: string | null }
  | { readonly tipo: 'RECALCULAR' }
  | { readonly tipo: 'LIMPIAR_ERROR' };

function acotarCoordenada(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function generarIdRutaUnico(rutas: readonly RutaTransporte[]): string {
  // Buscamos el mayor número usado en IDs tipo r1, r2... para asignar el siguiente sin chocar con rutas existentes.
  const idsExistentes = new Set<string>();
  let mayorNumero = 0;

  for (const ruta of rutas) {
    idsExistentes.add(ruta.id);
    const coincidencia = /^r(\d+)$/.exec(ruta.id);
    if (coincidencia !== null) {
      const numero = Number.parseInt(coincidencia[1], 10);
      if (numero > mayorNumero) {
        mayorNumero = numero;
      }
    }
  }

  let siguienteNumero = mayorNumero + 1;
  while (idsExistentes.has(`r${siguienteNumero}`)) {
    siguienteNumero += 1;
  }

  return `r${siguienteNumero}`;
}

function aplicarCambioConRecalculo(
  estado: EstadoSimuladorRed,
  nuevaRed: RedDistribucion,
  nuevaEstrategia: EstrategiaFlujoMaximo,
  rutaSeleccionadaId: string | null = estado.rutaSeleccionadaId
): EstadoSimuladorRed {
  // Si el recálculo automático está activado, actualizamos el flujo al instante;
  // si no, dejamos marcado pendienteRecalculo para que el usuario haga varios cambios y recalcule cuando quiera.
  if (estado.recalculoAutomatico) {
    const resultado = ejecutarSimulacionFlujo(nuevaRed, nuevaEstrategia);
    return {
      ...estado,
      red: nuevaRed,
      estrategia: nuevaEstrategia,
      resultado,
      pendienteRecalculo: false,
      rutaSeleccionadaId,
      ultimoError: null,
    };
  }

  return {
    ...estado,
    red: nuevaRed,
    estrategia: nuevaEstrategia,
    pendienteRecalculo: true,
    rutaSeleccionadaId,
    ultimoError: null,
  };
}

/**
 * Crea el estado inicial del simulador cargando el escenario indicado
 * y ejecutando la simulación inicial con Edmonds-Karp.
 *
 * @param escenarioId Identificador del escenario inicial a cargar (por defecto `'preset1-inicial'`).
 * @returns Estado inicial listo para usarse en la interfaz.
 */
export function crearEstadoInicialRed(
  escenarioId: IdEscenarioRed = 'preset1-inicial'
): EstadoSimuladorRed {
  const escenario = obtenerEscenarioRedPorId(escenarioId);
  const estrategia: EstrategiaFlujoMaximo = 'edmonds-karp';
  const resultado = ejecutarSimulacionFlujo(escenario.red, estrategia);

  // Por defecto mostramos el corte mínimo, ocultamos la capa residual y dejamos el recálculo en modo manual.
  return {
    escenarioActualId: escenario.id,
    red: escenario.red,
    estrategia,
    resultado,
    pendienteRecalculo: false,
    recalculoAutomatico: false,
    mostrarRedResidual: false,
    mostrarCorteMinimo: true,
    rutaSeleccionadaId: null,
    ultimoError: null,
  };
}

/**
 * Actualiza el estado del simulador según la acción del usuario, validando los cambios
 * sobre la red antes de aplicarlos y recalculando al instante o de forma manual según el modo activo.
 *
 * @param estado Estado actual del simulador.
 * @param accion Acción enviada desde la interfaz.
 * @returns Nuevo estado actualizado sin modificar el anterior.
 */
export function reductorRed(
  estado: EstadoSimuladorRed,
  accion: AccionSimuladorRed
): EstadoSimuladorRed {
  switch (accion.tipo) {
    case 'CARGAR_ESCENARIO': {
      // Al cambiar de escenario siempre recalculamos de inmediato sobre la copia limpia del preset.
      const escenario = obtenerEscenarioRedPorId(accion.escenarioId);
      const resultado = ejecutarSimulacionFlujo(
        escenario.red,
        estado.estrategia
      );
      return {
        ...estado,
        escenarioActualId: escenario.id,
        red: escenario.red,
        resultado,
        pendienteRecalculo: false,
        rutaSeleccionadaId: null,
        ultimoError: null,
      };
    }

    case 'RESTAURAR_ESCENARIO': {
      const escenario = obtenerEscenarioRedPorId(estado.escenarioActualId);
      const resultado = ejecutarSimulacionFlujo(
        escenario.red,
        estado.estrategia
      );
      return {
        ...estado,
        red: escenario.red,
        resultado,
        pendienteRecalculo: false,
        rutaSeleccionadaId: null,
        ultimoError: null,
      };
    }

    case 'CAMBIAR_EXTREMOS': {
      // Validamos antes de aplicar para no dejar la red con s === t ni nodos inexistentes.
      const validacion = validarSeleccionExtremos(
        estado.red,
        accion.origenId,
        accion.destinoId
      );
      if (!validacion.valido) {
        return {
          ...estado,
          ultimoError: validacion.errores.join(' '),
        };
      }

      if (
        accion.origenId === estado.red.origenId &&
        accion.destinoId === estado.red.destinoId
      ) {
        return {
          ...estado,
          ultimoError: null,
        };
      }

      const nuevaRed: RedDistribucion = {
        ...estado.red,
        origenId: accion.origenId,
        destinoId: accion.destinoId,
      };
      return aplicarCambioConRecalculo(estado, nuevaRed, estado.estrategia);
    }

    case 'ALTERNAR_ACTIVA_RUTA': {
      const existeRuta = estado.red.rutas.some(
        (ruta) => ruta.id === accion.rutaId
      );
      if (!existeRuta) {
        return {
          ...estado,
          ultimoError: `No se encontró la ruta "${accion.rutaId}" en la red.`,
        };
      }

      const nuevasRutas = estado.red.rutas.map((ruta) =>
        ruta.id === accion.rutaId ? { ...ruta, activa: !ruta.activa } : ruta
      );
      const nuevaRed: RedDistribucion = {
        ...estado.red,
        rutas: nuevasRutas,
      };
      return aplicarCambioConRecalculo(estado, nuevaRed, estado.estrategia);
    }

    case 'CAMBIAR_CAPACIDAD_RUTA': {
      const rutaObjetivo = estado.red.rutas.find(
        (ruta) => ruta.id === accion.rutaId
      );
      if (rutaObjetivo === undefined) {
        return {
          ...estado,
          ultimoError: `No se encontró la ruta "${accion.rutaId}" en la red.`,
        };
      }

      const validacion = validarCapacidadRuta(accion.capacidad);
      if (!validacion.valido) {
        return {
          ...estado,
          ultimoError: validacion.errores.join(' '),
        };
      }

      if (rutaObjetivo.capacidad === accion.capacidad) {
        return {
          ...estado,
          ultimoError: null,
        };
      }

      const nuevasRutas = estado.red.rutas.map((ruta) =>
        ruta.id === accion.rutaId
          ? { ...ruta, capacidad: accion.capacidad }
          : ruta
      );
      const nuevaRed: RedDistribucion = {
        ...estado.red,
        rutas: nuevasRutas,
      };
      return aplicarCambioConRecalculo(estado, nuevaRed, estado.estrategia);
    }

    case 'AGREGAR_RUTA': {
      // Validamos lazos, duplicados, recíprocos (incluso desactivados) y rango entero [1, 12].
      const validacion = validarNuevaRuta(
        estado.red,
        accion.origen,
        accion.destino,
        accion.capacidad
      );
      if (!validacion.valido) {
        return {
          ...estado,
          ultimoError: validacion.errores.join(' '),
        };
      }

      const nuevaRuta: RutaTransporte = {
        id: generarIdRutaUnico(estado.red.rutas),
        origen: accion.origen,
        destino: accion.destino,
        capacidad: accion.capacidad,
        activa: true,
        agregadaPorUsuario: true,
      };
      const nuevaRed: RedDistribucion = {
        ...estado.red,
        rutas: [...estado.red.rutas, nuevaRuta],
      };
      return aplicarCambioConRecalculo(estado, nuevaRed, estado.estrategia);
    }

    case 'ELIMINAR_RUTA_USUARIO': {
      const rutaObjetivo = estado.red.rutas.find(
        (ruta) => ruta.id === accion.rutaId
      );
      if (rutaObjetivo === undefined) {
        return {
          ...estado,
          ultimoError: `No se encontró la ruta "${accion.rutaId}" para eliminar.`,
        };
      }

      // Protegemos las rutas del escenario base: esas solo se activan o desactivan, no se borran.
      if (rutaObjetivo.agregadaPorUsuario !== true) {
        return {
          ...estado,
          ultimoError: `Solo se pueden eliminar rutas agregadas por el usuario; "${accion.rutaId}" pertenece al escenario base.`,
        };
      }

      const nuevasRutas = estado.red.rutas.filter(
        (ruta) => ruta.id !== accion.rutaId
      );
      const nuevaRed: RedDistribucion = {
        ...estado.red,
        rutas: nuevasRutas,
      };
      const rutaSeleccionadaId =
        estado.rutaSeleccionadaId === accion.rutaId
          ? null
          : estado.rutaSeleccionadaId;

      return aplicarCambioConRecalculo(
        estado,
        nuevaRed,
        estado.estrategia,
        rutaSeleccionadaId
      );
    }

    case 'MOVER_NODO': {
      if (!Number.isFinite(accion.x) || !Number.isFinite(accion.y)) {
        return estado;
      }

      const existeNodo = estado.red.nodos.some(
        (nodo) => nodo.id === accion.nodoId
      );
      if (!existeNodo) {
        return estado;
      }

      // Mantenemos el nodo dentro del área visible del lienzo SVG.
      const xAcotada = acotarCoordenada(accion.x, X_MIN_LIENZO, X_MAX_LIENZO);
      const yAcotada = acotarCoordenada(accion.y, Y_MIN_LIENZO, Y_MAX_LIENZO);

      const nuevosNodos = estado.red.nodos.map((nodo) =>
        nodo.id === accion.nodoId ? { ...nodo, x: xAcotada, y: yAcotada } : nodo
      );

      // Mover un nodo solo altera su posición visual, sin modificar la topología ni el flujo.
      return {
        ...estado,
        red: {
          ...estado.red,
          nodos: nuevosNodos,
        },
      };
    }

    case 'CAMBIAR_ESTRATEGIA': {
      if (accion.estrategia === estado.estrategia) {
        return {
          ...estado,
          ultimoError: null,
        };
      }

      return aplicarCambioConRecalculo(estado, estado.red, accion.estrategia);
    }

    case 'ALTERNAR_RECALCULO_AUTOMATICO': {
      const nuevoRecalculoAutomatico = !estado.recalculoAutomatico;
      // Si el usuario activa el modo automático teniendo cambios pendientes, recalculamos de una vez.
      if (nuevoRecalculoAutomatico && estado.pendienteRecalculo) {
        const resultado = ejecutarSimulacionFlujo(
          estado.red,
          estado.estrategia
        );
        return {
          ...estado,
          recalculoAutomatico: true,
          resultado,
          pendienteRecalculo: false,
          ultimoError: null,
        };
      }

      return {
        ...estado,
        recalculoAutomatico: nuevoRecalculoAutomatico,
      };
    }

    case 'ALTERNAR_RED_RESIDUAL':
      return {
        ...estado,
        mostrarRedResidual: !estado.mostrarRedResidual,
      };

    case 'ALTERNAR_CORTE_MINIMO':
      return {
        ...estado,
        mostrarCorteMinimo: !estado.mostrarCorteMinimo,
      };

    case 'SELECCIONAR_RUTA':
      return {
        ...estado,
        rutaSeleccionadaId: accion.rutaId,
      };

    case 'RECALCULAR': {
      const resultado = ejecutarSimulacionFlujo(estado.red, estado.estrategia);
      return {
        ...estado,
        resultado,
        pendienteRecalculo: false,
        ultimoError: null,
      };
    }

    case 'LIMPIAR_ERROR':
      return {
        ...estado,
        ultimoError: null,
      };

    default: {
      const accionNoContemplada: never = accion;
      void accionNoContemplada;
      return estado;
    }
  }
}
