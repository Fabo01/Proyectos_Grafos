import { obtenerEscenarioLaberintoPorId } from '../datos/escenarios';
import { analizarLaberinto } from '../dominio/analizarLaberinto';
import type {
  CapaVisualizacion,
  IdEscenarioLaberinto,
  Laberinto,
  PasilloDirigido,
  ResultadoAnalisisLaberinto,
} from '../dominio/tipos';
import {
  validarNuevoPasillo,
  validarSeleccionExtremos,
} from '../dominio/validadores';

const X_MIN_LIENZO = 40;
const X_MAX_LIENZO = 780;
const Y_MIN_LIENZO = 40;
const Y_MAX_LIENZO = 420;

/** Estado completo del simulador interactivo de laberintos y rutas alternativas. */
export interface EstadoSimuladorLaberinto {
  readonly escenarioActualId: IdEscenarioLaberinto;
  readonly laberinto: Laberinto;
  readonly resultado: ResultadoAnalisisLaberinto;
  readonly capaActiva: CapaVisualizacion;
  readonly pendienteRecalculo: boolean;
  readonly recalculoAutomatico: boolean;
  readonly pasilloSeleccionadoId: string | null;
  readonly ultimoError: string | null;
}

/** Acciones aceptadas por el reductor de estado del simulador de laberintos. */
export type AccionSimuladorLaberinto =
  | {
      readonly tipo: 'CARGAR_ESCENARIO';
      readonly escenarioId: IdEscenarioLaberinto;
    }
  | { readonly tipo: 'RESTAURAR_ESCENARIO' }
  | {
      readonly tipo: 'CAMBIAR_EXTREMOS';
      readonly entradaId: string;
      readonly salidaId: string;
    }
  | { readonly tipo: 'ALTERNAR_ACTIVO_PASILLO'; readonly pasilloId: string }
  | {
      readonly tipo: 'AGREGAR_PASILLO';
      readonly origen: string;
      readonly destino: string;
    }
  | { readonly tipo: 'ELIMINAR_PASILLO_USUARIO'; readonly pasilloId: string }
  | {
      readonly tipo: 'MOVER_ESPACIO';
      readonly espacioId: string;
      readonly x: number;
      readonly y: number;
    }
  | { readonly tipo: 'CAMBIAR_CAPA'; readonly capa: CapaVisualizacion }
  | { readonly tipo: 'ALTERNAR_RECALCULO_AUTOMATICO' }
  | { readonly tipo: 'SELECCIONAR_PASILLO'; readonly pasilloId: string | null }
  | { readonly tipo: 'RECALCULAR' }
  | { readonly tipo: 'LIMPIAR_ERROR' };

function acotarCoordenada(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function generarIdPasilloUnico(pasillos: readonly PasilloDirigido[]): string {
  // Buscamos el mayor número usado en IDs tipo a1, a2... para asignar el siguiente sin chocar.
  const idsExistentes = new Set<string>();
  let mayorNumero = 0;

  for (const pasillo of pasillos) {
    idsExistentes.add(pasillo.id);
    const coincidencia = /^a(\d+)$/.exec(pasillo.id);
    if (coincidencia !== null) {
      const numero = Number.parseInt(coincidencia[1], 10);
      if (numero > mayorNumero) {
        mayorNumero = numero;
      }
    }
  }

  let siguienteNumero = mayorNumero + 1;
  while (idsExistentes.has(`a${siguienteNumero}`)) {
    siguienteNumero += 1;
  }

  return `a${siguienteNumero}`;
}

function aplicarCambioConRecalculo(
  estado: EstadoSimuladorLaberinto,
  nuevoLaberinto: Laberinto,
  pasilloSeleccionadoId: string | null = estado.pasilloSeleccionadoId
): EstadoSimuladorLaberinto {
  // Si el recálculo automático está encendido, analizamos al instante;
  // si está apagado, marcamos pendienteRecalculo para que el usuario pueda editar varios pasillos seguidos.
  if (estado.recalculoAutomatico) {
    const resultado = analizarLaberinto(nuevoLaberinto);
    return {
      ...estado,
      laberinto: nuevoLaberinto,
      resultado,
      pendienteRecalculo: false,
      pasilloSeleccionadoId,
      ultimoError: null,
    };
  }

  return {
    ...estado,
    laberinto: nuevoLaberinto,
    pendienteRecalculo: true,
    pasilloSeleccionadoId,
    ultimoError: null,
  };
}

/**
 * Crea el estado inicial del simulador cargando el escenario indicado
 * y ejecutando el análisis completo del laberinto.
 *
 * @param escenarioId Identificador del escenario predefinido a cargar (por defecto `'preset1-inicial'`).
 * @returns Estado inicial listo para usarse desde la interfaz.
 */
export function crearEstadoInicialLaberinto(
  escenarioId: IdEscenarioLaberinto = 'preset1-inicial'
): EstadoSimuladorLaberinto {
  const escenario = obtenerEscenarioLaberintoPorId(escenarioId);
  const resultado = analizarLaberinto(escenario.laberinto);

  // Arrancamos con todas las capas visibles y el recálculo en modo manual para evitar saltos mientras se edita.
  return {
    escenarioActualId: escenario.id,
    laberinto: escenario.laberinto,
    resultado,
    capaActiva: 'todas',
    pendienteRecalculo: false,
    recalculoAutomatico: false,
    pasilloSeleccionadoId: null,
    ultimoError: null,
  };
}

/**
 * Actualiza de forma inmutable el estado del simulador según la acción recibida,
 * validando las reglas del grafo antes de aplicar cambios y recalculando solo cuando corresponde.
 *
 * @param estado Estado actual del simulador de laberintos.
 * @param accion Acción enviada desde la interfaz de usuario.
 * @returns Nuevo estado actualizado.
 */
export function reductorLaberinto(
  estado: EstadoSimuladorLaberinto,
  accion: AccionSimuladorLaberinto
): EstadoSimuladorLaberinto {
  switch (accion.tipo) {
    case 'CARGAR_ESCENARIO': {
      // Al cargar un escenario siempre analizamos la copia limpia del preset inmediatamente.
      const escenario = obtenerEscenarioLaberintoPorId(accion.escenarioId);
      const resultado = analizarLaberinto(escenario.laberinto);
      return {
        ...estado,
        escenarioActualId: escenario.id,
        laberinto: escenario.laberinto,
        resultado,
        pendienteRecalculo: false,
        pasilloSeleccionadoId: null,
        ultimoError: null,
      };
    }

    case 'RESTAURAR_ESCENARIO': {
      const escenario = obtenerEscenarioLaberintoPorId(estado.escenarioActualId);
      const resultado = analizarLaberinto(escenario.laberinto);
      return {
        ...estado,
        laberinto: escenario.laberinto,
        resultado,
        pendienteRecalculo: false,
        pasilloSeleccionadoId: null,
        ultimoError: null,
      };
    }

    case 'CAMBIAR_EXTREMOS': {
      // Validamos antes de aplicar para impedir extremos iguales o espacios inexistentes.
      const validacion = validarSeleccionExtremos(
        estado.laberinto,
        accion.entradaId,
        accion.salidaId
      );
      if (!validacion.valido) {
        return {
          ...estado,
          ultimoError: validacion.errores.join(' '),
        };
      }

      if (
        accion.entradaId === estado.laberinto.entradaId &&
        accion.salidaId === estado.laberinto.salidaId
      ) {
        return {
          ...estado,
          ultimoError: null,
        };
      }

      const nuevoLaberinto: Laberinto = {
        ...estado.laberinto,
        entradaId: accion.entradaId,
        salidaId: accion.salidaId,
      };
      return aplicarCambioConRecalculo(estado, nuevoLaberinto);
    }

    case 'ALTERNAR_ACTIVO_PASILLO': {
      const existePasillo = estado.laberinto.pasillos.some(
        (pasillo) => pasillo.id === accion.pasilloId
      );
      if (!existePasillo) {
        return {
          ...estado,
          ultimoError: `No se encontró el pasillo "${accion.pasilloId}" en el laberinto.`,
        };
      }

      const nuevosPasillos = estado.laberinto.pasillos.map((pasillo) =>
        pasillo.id === accion.pasilloId
          ? { ...pasillo, activo: !pasillo.activo }
          : pasillo
      );
      const nuevoLaberinto: Laberinto = {
        ...estado.laberinto,
        pasillos: nuevosPasillos,
      };
      return aplicarCambioConRecalculo(estado, nuevoLaberinto);
    }

    case 'AGREGAR_PASILLO': {
      // Comprobamos que no haya lazos, repetidos ni recíprocos (incluso contra pasillos bloqueados).
      const validacion = validarNuevoPasillo(
        estado.laberinto,
        accion.origen,
        accion.destino
      );
      if (!validacion.valido) {
        return {
          ...estado,
          ultimoError: validacion.errores.join(' '),
        };
      }

      const nuevoPasillo: PasilloDirigido = {
        id: generarIdPasilloUnico(estado.laberinto.pasillos),
        origen: accion.origen,
        destino: accion.destino,
        activo: true,
        agregadoPorUsuario: true,
      };
      const nuevoLaberinto: Laberinto = {
        ...estado.laberinto,
        pasillos: [...estado.laberinto.pasillos, nuevoPasillo],
      };
      return aplicarCambioConRecalculo(estado, nuevoLaberinto);
    }

    case 'ELIMINAR_PASILLO_USUARIO': {
      const pasilloObjetivo = estado.laberinto.pasillos.find(
        (pasillo) => pasillo.id === accion.pasilloId
      );
      if (pasilloObjetivo === undefined) {
        return {
          ...estado,
          ultimoError: `No se encontró el pasillo "${accion.pasilloId}" para eliminar.`,
        };
      }

      // Los pasillos del escenario original no se eliminan; solo se pueden bloquear o desbloquear.
      if (pasilloObjetivo.agregadoPorUsuario !== true) {
        return {
          ...estado,
          ultimoError: `Solo se pueden eliminar pasillos agregados por el usuario; "${accion.pasilloId}" pertenece al escenario base.`,
        };
      }

      const nuevosPasillos = estado.laberinto.pasillos.filter(
        (pasillo) => pasillo.id !== accion.pasilloId
      );
      const nuevoLaberinto: Laberinto = {
        ...estado.laberinto,
        pasillos: nuevosPasillos,
      };
      const pasilloSeleccionadoId =
        estado.pasilloSeleccionadoId === accion.pasilloId
          ? null
          : estado.pasilloSeleccionadoId;

      return aplicarCambioConRecalculo(
        estado,
        nuevoLaberinto,
        pasilloSeleccionadoId
      );
    }

    case 'MOVER_ESPACIO': {
      if (!Number.isFinite(accion.x) || !Number.isFinite(accion.y)) {
        return estado;
      }

      const existeEspacio = estado.laberinto.espacios.some(
        (espacio) => espacio.id === accion.espacioId
      );
      if (!existeEspacio) {
        return estado;
      }

      // Mantenemos el espacio dentro de los márgenes visibles del lienzo SVG.
      const xAcotada = acotarCoordenada(accion.x, X_MIN_LIENZO, X_MAX_LIENZO);
      const yAcotada = acotarCoordenada(accion.y, Y_MIN_LIENZO, Y_MAX_LIENZO);

      const nuevosEspacios = estado.laberinto.espacios.map((espacio) =>
        espacio.id === accion.espacioId
          ? { ...espacio, x: xAcotada, y: yAcotada }
          : espacio
      );

      // Mover un espacio solo actualiza su ubicación gráfica en el lienzo sin alterar la topología.
      return {
        ...estado,
        laberinto: {
          ...estado.laberinto,
          espacios: nuevosEspacios,
        },
      };
    }

    case 'CAMBIAR_CAPA':
      return {
        ...estado,
        capaActiva: accion.capa,
      };

    case 'ALTERNAR_RECALCULO_AUTOMATICO': {
      const nuevoRecalculoAutomatico = !estado.recalculoAutomatico;
      // Si se activa el modo automático y había cambios pendientes, recalculamos enseguida.
      if (nuevoRecalculoAutomatico && estado.pendienteRecalculo) {
        const resultado = analizarLaberinto(estado.laberinto);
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

    case 'SELECCIONAR_PASILLO':
      return {
        ...estado,
        pasilloSeleccionadoId: accion.pasilloId,
      };

    case 'RECALCULAR': {
      const resultado = analizarLaberinto(estado.laberinto);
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
