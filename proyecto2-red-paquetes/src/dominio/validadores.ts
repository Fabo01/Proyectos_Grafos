import {
  CAPACIDAD_MAXIMA,
  CAPACIDAD_MINIMA,
  MAX_ARCOS_INICIAL,
  MAX_VERTICES_INICIAL,
  MIN_ARCOS_INICIAL,
  MIN_CAMINOS_DISTINTOS_INICIAL,
  MIN_VERTICES_INICIAL,
} from './constantes';
import type {
  RedDistribucion,
  ResultadoValidacion,
  RutaTransporte,
} from './tipos';

interface AristaSimple {
  readonly origen: string;
  readonly destino: string;
}

function construirResultado(errores: readonly string[]): ResultadoValidacion {
  if (errores.length === 0) {
    return { valido: true };
  }
  return { valido: false, errores };
}

function crearClaveArco(origen: string, destino: string): string {
  return `${origen}\0${destino}`;
}

function obtenerIdsNodos(red: RedDistribucion): Set<string> {
  const ids = new Set<string>();
  for (const nodo of red.nodos) {
    ids.add(nodo.id);
  }
  return ids;
}

function buscarCaminoDirigidoBfs(
  adyacencia: ReadonlyMap<string, readonly string[]>,
  origenId: string,
  destinoId: string,
  aristaExcluida?: AristaSimple
): readonly AristaSimple[] | null {
  const padre = new Map<string, string>();
  const visitados = new Set<string>([origenId]);
  const cola: string[] = [origenId];
  // Avanzamos un índice en lugar de usar cola.shift() para no desplazar el arreglo en cada paso (O(1) por extracción).
  let indice = 0;

  while (indice < cola.length) {
    const actual = cola[indice++];
    if (actual === destinoId) {
      // Reconstruimos la secuencia de aristas desde el destino hasta el origen y luego la invertimos.
      const aristas: AristaSimple[] = [];
      let cursor = destinoId;
      while (cursor !== origenId) {
        const previo = padre.get(cursor);
        if (previo === undefined) {
          return null;
        }
        aristas.push({ origen: previo, destino: cursor });
        cursor = previo;
      }
      aristas.reverse();
      return aristas;
    }

    const vecinos = adyacencia.get(actual) ?? [];
    for (const vecino of vecinos) {
      // Si estamos buscando un camino alternativo, omitimos temporalmente la arista bloqueada sin copiar el grafo.
      if (
        aristaExcluida !== undefined &&
        actual === aristaExcluida.origen &&
        vecino === aristaExcluida.destino
      ) {
        continue;
      }
      if (!visitados.has(vecino)) {
        visitados.add(vecino);
        padre.set(vecino, actual);
        cola.push(vecino);
      }
    }
  }

  return null;
}

function tieneAlMenosDosCaminosDistintos(
  adyacencia: ReadonlyMap<string, readonly string[]>,
  origenId: string,
  destinoId: string
): boolean {
  const primerCamino = buscarCaminoDirigidoBfs(adyacencia, origenId, destinoId);
  if (primerCamino === null) {
    return false;
  }

  // Todo segundo camino simple distinto debe evitar al menos un arco del camino base;
  // probamos quitar uno por uno hasta encontrar una ruta alternativa válida.
  for (const arista of primerCamino) {
    const caminoAlternativo = buscarCaminoDirigidoBfs(
      adyacencia,
      origenId,
      destinoId,
      arista
    );
    if (caminoAlternativo !== null) {
      return true;
    }
  }

  return false;
}

/**
 * Verifica si una capacidad corresponde a un número entero dentro del rango permitido [1, 12].
 *
 * @param capacidad Valor numérico de capacidad a evaluar.
 * @returns `true` si la capacidad es entera y está en `[1, 12]`; `false` en caso contrario.
 */
export function esCapacidadValida(capacidad: number): boolean {
  return (
    Number.isInteger(capacidad) &&
    capacidad >= CAPACIDAD_MINIMA &&
    capacidad <= CAPACIDAD_MAXIMA
  );
}

/**
 * Valida la selección de los nodos de origen y destino de una red de distribución.
 *
 * @param red Red de distribución que contiene los nodos disponibles.
 * @param origenId Identificador del nodo seleccionado como origen.
 * @param destinoId Identificador del nodo seleccionado como destino.
 * @returns Resultado de validación indicando éxito o la lista de errores detectados.
 */
export function validarSeleccionExtremos(
  red: RedDistribucion,
  origenId: string,
  destinoId: string
): ResultadoValidacion {
  const errores: string[] = [];
  const nodosExistentes = obtenerIdsNodos(red);

  if (!nodosExistentes.has(origenId)) {
    errores.push(`El nodo de origen "${origenId}" no existe en la red.`);
  }
  if (!nodosExistentes.has(destinoId)) {
    errores.push(`El nodo de destino "${destinoId}" no existe en la red.`);
  }
  if (origenId === destinoId) {
    errores.push('El nodo de origen y el nodo de destino deben ser distintos.');
  }

  return construirResultado(errores);
}

/**
 * Valida que la capacidad asignada o editada de una ruta sea un entero en el rango [1, 12].
 *
 * @param capacidad Capacidad propuesta para la ruta.
 * @returns Resultado de validación indicando éxito o el detalle del error.
 */
export function validarCapacidadRuta(capacidad: number): ResultadoValidacion {
  if (esCapacidadValida(capacidad)) {
    return { valido: true };
  }

  return {
    valido: false,
    errores: [
      `La capacidad de la ruta debe ser un número entero entre ${CAPACIDAD_MINIMA} y ${CAPACIDAD_MAXIMA}.`,
    ],
  };
}

/**
 * Valida la incorporación de una nueva ruta dirigida sin permitir lazos, nodos inexistentes,
 * arcos repetidos ni arcos recíprocos (considerando tanto rutas activas como desactivadas).
 *
 * @param red Red de distribución actual.
 * @param origen Identificador del nodo de origen de la nueva ruta.
 * @param destino Identificador del nodo de destino de la nueva ruta.
 * @param capacidad Capacidad propuesta para la nueva ruta.
 * @returns Resultado de validación indicando si la ruta puede agregarse o los motivos de rechazo.
 */
export function validarNuevaRuta(
  red: RedDistribucion,
  origen: string,
  destino: string,
  capacidad: number
): ResultadoValidacion {
  const errores: string[] = [];
  const nodosExistentes = obtenerIdsNodos(red);

  // 1. Verificamos que ambos extremos existan y no formen un lazo sobre el mismo nodo.
  if (!nodosExistentes.has(origen)) {
    errores.push(`El nodo de origen "${origen}" no existe en la red.`);
  }
  if (!nodosExistentes.has(destino)) {
    errores.push(`El nodo de destino "${destino}" no existe en la red.`);
  }
  if (origen === destino) {
    errores.push(
      `No se permiten lazos en la red (el origen "${origen}" y el destino deben ser distintos).`
    );
  }

  // 2. Comprobamos que la capacidad sea entera y esté dentro de [1, 12].
  const validacionCapacidad = validarCapacidadRuta(capacidad);
  if (!validacionCapacidad.valido) {
    errores.push(...validacionCapacidad.errores);
  }

  if (origen !== destino) {
    // 3. Revisamos TODAS las rutas (activas y desactivadas): si hubiera una ruta desactivada
    // en el mismo sentido o en sentido contrario y se reactivara después, rompería la red sin antiparalelos.
    const rutaRepetida = red.rutas.find(
      (ruta) => ruta.origen === origen && ruta.destino === destino
    );
    if (rutaRepetida !== undefined) {
      const estado = rutaRepetida.activa ? 'activa' : 'desactivada';
      errores.push(
        `Ya existe una ruta directa de "${origen}" hacia "${destino}" (${estado}).`
      );
    }

    const rutaReciproca = red.rutas.find(
      (ruta) => ruta.origen === destino && ruta.destino === origen
    );
    if (rutaReciproca !== undefined) {
      const estado = rutaReciproca.activa ? 'activa' : 'desactivada';
      errores.push(
        `Ya existe una ruta recíproca de "${destino}" hacia "${origen}" (${estado}); no se permiten arcos antiparalelos.`
      );
    }
  }

  return construirResultado(errores);
}

/**
 * Valida las reglas estructurales básicas de una red (nodos únicos, extremos distintos,
 * sin lazos ni arcos repetidos o recíprocos).
 *
 * @param red Red de distribución a inspeccionar.
 * @returns Resultado de validación con los errores estructurales encontrados, si los hay.
 */
export function validarInvariantesEstructura(
  red: RedDistribucion
): ResultadoValidacion {
  const errores: string[] = [];
  const nodosUnicos = new Set<string>();

  // 1. Ningún nodo puede tener ID vacío ni repetido.
  for (const nodo of red.nodos) {
    if (nodo.id.trim().length === 0) {
      errores.push('Existe un nodo con identificador vacío.');
      continue;
    }
    if (nodosUnicos.has(nodo.id)) {
      errores.push(`El identificador de nodo "${nodo.id}" está duplicado.`);
    } else {
      nodosUnicos.add(nodo.id);
    }
  }

  // 2. Origen y destino deben existir en la red y ser nodos distintos.
  const resultadoExtremos = validarSeleccionExtremos(
    red,
    red.origenId,
    red.destinoId
  );
  if (!resultadoExtremos.valido) {
    errores.push(...resultadoExtremos.errores);
  }

  // 3. Recorremos todas las rutas para validar extremos, capacidad, ausencia de lazos, duplicados y recíprocas.
  const arcosRegistrados = new Map<string, RutaTransporte>();
  for (const ruta of red.rutas) {
    if (!nodosUnicos.has(ruta.origen)) {
      errores.push(
        `La ruta "${ruta.id}" referencia un nodo de origen inexistente ("${ruta.origen}").`
      );
    }
    if (!nodosUnicos.has(ruta.destino)) {
      errores.push(
        `La ruta "${ruta.id}" referencia un nodo de destino inexistente ("${ruta.destino}").`
      );
    }
    if (ruta.origen === ruta.destino) {
      errores.push(
        `La ruta "${ruta.id}" forma un lazo sobre el nodo "${ruta.origen}".`
      );
    }
    if (!esCapacidadValida(ruta.capacidad)) {
      errores.push(
        `La ruta "${ruta.id}" (${ruta.origen} -> ${ruta.destino}) tiene capacidad ${ruta.capacidad}, pero debe ser un entero entre ${CAPACIDAD_MINIMA} y ${CAPACIDAD_MAXIMA}.`
      );
    }

    if (ruta.origen !== ruta.destino) {
      const claveDirecta = crearClaveArco(ruta.origen, ruta.destino);
      const claveReciproca = crearClaveArco(ruta.destino, ruta.origen);

      const rutaRepetida = arcosRegistrados.get(claveDirecta);
      if (rutaRepetida !== undefined) {
        errores.push(
          `La ruta "${ruta.id}" (${ruta.origen} -> ${ruta.destino}) duplica el arco de la ruta "${rutaRepetida.id}".`
        );
      } else {
        arcosRegistrados.set(claveDirecta, ruta);
      }

      const rutaReciproca = arcosRegistrados.get(claveReciproca);
      if (rutaReciproca !== undefined) {
        errores.push(
          `La ruta "${ruta.id}" (${ruta.origen} -> ${ruta.destino}) es recíproca de la ruta "${rutaReciproca.id}" (${rutaReciproca.origen} -> ${rutaReciproca.destino}).`
        );
      }
    }
  }

  return construirResultado(errores);
}

/**
 * Valida las invariantes estructurales y las restricciones específicas de la red inicial:
 * entre 10 y 12 nodos, entre 15 y 20 arcos activos, sin vértices aislados y con al menos
 * 2 caminos dirigidos distintos desde el origen hasta el destino sobre rutas activas.
 *
 * @param red Red de distribución inicial a validar.
 * @returns Resultado de validación indicando si cumple todas las condiciones iniciales.
 */
export function validarRedInicial(
  red: RedDistribucion
): ResultadoValidacion {
  const errores: string[] = [];

  // 1. Primero comprobamos las invariantes estructurales básicas de cualquier red válida.
  const resultadoEstructura = validarInvariantesEstructura(red);
  if (!resultadoEstructura.valido) {
    errores.push(...resultadoEstructura.errores);
  }

  // 2. Verificamos los límites de tamaño exigidos por el enunciado para la red inicial.
  const cantidadNodos = red.nodos.length;
  if (
    cantidadNodos < MIN_VERTICES_INICIAL ||
    cantidadNodos > MAX_VERTICES_INICIAL
  ) {
    errores.push(
      `La red inicial debe tener entre ${MIN_VERTICES_INICIAL} y ${MAX_VERTICES_INICIAL} nodos (actualmente tiene ${cantidadNodos}).`
    );
  }

  const rutasActivas = red.rutas.filter((ruta) => ruta.activa);
  const cantidadArcosActivos = rutasActivas.length;
  if (
    cantidadArcosActivos < MIN_ARCOS_INICIAL ||
    cantidadArcosActivos > MAX_ARCOS_INICIAL
  ) {
    errores.push(
      `La red inicial debe tener entre ${MIN_ARCOS_INICIAL} y ${MAX_ARCOS_INICIAL} rutas activas (actualmente tiene ${cantidadArcosActivos}).`
    );
  }

  // 3. Construimos el grado total (entrante + saliente) y la lista de adyacencia solo con rutas activas.
  const nodosUnicos = new Set(
    red.nodos.map((nodo) => nodo.id).filter((id) => id.trim().length > 0)
  );
  const gradosTotales = new Map<string, number>();
  const adyacencia = new Map<string, string[]>();
  const aristasVistas = new Set<string>();

  for (const id of nodosUnicos) {
    gradosTotales.set(id, 0);
    adyacencia.set(id, []);
  }

  for (const ruta of rutasActivas) {
    if (
      !nodosUnicos.has(ruta.origen) ||
      !nodosUnicos.has(ruta.destino) ||
      ruta.origen === ruta.destino
    ) {
      continue;
    }

    gradosTotales.set(ruta.origen, (gradosTotales.get(ruta.origen) ?? 0) + 1);
    gradosTotales.set(ruta.destino, (gradosTotales.get(ruta.destino) ?? 0) + 1);

    const clave = crearClaveArco(ruta.origen, ruta.destino);
    if (!aristasVistas.has(clave)) {
      aristasVistas.add(clave);
      adyacencia.get(ruta.origen)?.push(ruta.destino);
    }
  }

  // 4. Ningún nodo puede quedar desconectado en la red activa (grado total mínimo 1).
  for (const [nodoId, grado] of gradosTotales) {
    if (grado < 1) {
      errores.push(
        `El nodo "${nodoId}" está aislado (su grado total sobre rutas activas debe ser al menos 1).`
      );
    }
  }

  // 5. Confirmamos que existan al menos 2 caminos dirigidos distintos de s a t.
  if (
    nodosUnicos.has(red.origenId) &&
    nodosUnicos.has(red.destinoId) &&
    red.origenId !== red.destinoId &&
    !tieneAlMenosDosCaminosDistintos(adyacencia, red.origenId, red.destinoId)
  ) {
    errores.push(
      `La red inicial debe tener al menos ${MIN_CAMINOS_DISTINTOS_INICIAL} caminos dirigidos distintos desde "${red.origenId}" hasta "${red.destinoId}" sobre rutas activas.`
    );
  }

  return construirResultado(errores);
}
