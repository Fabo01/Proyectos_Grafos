import {
  MAX_PASILLOS_INICIAL,
  MAX_VERTICES_INICIAL,
  MIN_CAMINOS_DISJUNTOS_INICIAL,
  MIN_PASILLOS_INICIAL,
  MIN_VERTICES_INICIAL,
} from './constantes';
import type {
  Laberinto,
  PasilloDirigido,
  ResultadoValidacion,
} from './tipos';

function construirResultado(errores: readonly string[]): ResultadoValidacion {
  if (errores.length === 0) {
    return { valido: true };
  }
  return { valido: false, errores };
}

function crearClaveArco(origen: string, destino: string): string {
  return `${origen}\0${destino}`;
}

function obtenerIdsEspacios(laberinto: Laberinto): Set<string> {
  const ids = new Set<string>();
  for (const espacio of laberinto.espacios) {
    ids.add(espacio.id);
  }
  return ids;
}

function buscarCaminoAumentanteBfs(
  residual: ReadonlyMap<string, ReadonlyMap<string, number>>,
  entradaId: string,
  salidaId: string
): readonly string[] | null {
  const padre = new Map<string, string>();
  const visitados = new Set<string>([entradaId]);
  const cola: string[] = [entradaId];
  // Usamos un índice incremental en vez de cola.shift() para no desplazar el arreglo en cada extracción.
  let indice = 0;

  while (indice < cola.length) {
    const actual = cola[indice++];
    if (actual === salidaId) {
      // Reconstruimos el camino desde la salida hacia la entrada y luego invertimos el orden.
      const camino: string[] = [];
      let cursor: string | undefined = salidaId;
      while (cursor !== undefined) {
        camino.push(cursor);
        if (cursor === entradaId) {
          break;
        }
        cursor = padre.get(cursor);
      }
      camino.reverse();
      return camino[0] === entradaId ? camino : null;
    }

    const vecinos = residual.get(actual);
    if (vecinos === undefined) {
      continue;
    }

    for (const [vecino, capacidadResidual] of vecinos) {
      if (capacidadResidual > 0 && !visitados.has(vecino)) {
        visitados.add(vecino);
        padre.set(vecino, actual);
        cola.push(vecino);
      }
    }
  }

  return null;
}

function tieneAlMenosCaminosDisjuntos(
  espaciosUnicos: ReadonlySet<string>,
  pasillosActivos: readonly PasilloDirigido[],
  entradaId: string,
  salidaId: string,
  minimoCaminos: number
): boolean {
  // Armamos una red residual unitaria temporal (capacidad 1 por pasillo y arco inverso en 0)
  // para verificar la existencia de caminos arista-disjuntos sin caer en falsos negativos de métodos voraces.
  const residual = new Map<string, Map<string, number>>();
  for (const id of espaciosUnicos) {
    residual.set(id, new Map<string, number>());
  }

  const arcosVistos = new Set<string>();
  for (const pasillo of pasillosActivos) {
    if (
      !espaciosUnicos.has(pasillo.origen) ||
      !espaciosUnicos.has(pasillo.destino) ||
      pasillo.origen === pasillo.destino
    ) {
      continue;
    }

    const clave = crearClaveArco(pasillo.origen, pasillo.destino);
    if (arcosVistos.has(clave)) {
      continue;
    }
    arcosVistos.add(clave);

    const adyOrigen = residual.get(pasillo.origen);
    const adyDestino = residual.get(pasillo.destino);
    if (adyOrigen !== undefined && adyDestino !== undefined) {
      adyOrigen.set(pasillo.destino, (adyOrigen.get(pasillo.destino) ?? 0) + 1);
      if (!adyDestino.has(pasillo.origen)) {
        adyDestino.set(pasillo.origen, 0);
      }
    }
  }

  // Solo necesitamos confirmar que existen al menos `minimoCaminos` aumentos unitarios posibles.
  let caminosEncontrados = 0;
  while (caminosEncontrados < minimoCaminos) {
    const camino = buscarCaminoAumentanteBfs(residual, entradaId, salidaId);
    if (camino === null) {
      return false;
    }

    // Actualizamos capacidades residuales (-1 directo, +1 inverso) para permitir reencaminar si hace falta.
    for (let i = 0; i < camino.length - 1; i += 1) {
      const u = camino[i];
      const v = camino[i + 1];
      const adyU = residual.get(u);
      const adyV = residual.get(v);
      if (adyU === undefined || adyV === undefined) {
        return false;
      }
      adyU.set(v, (adyU.get(v) ?? 0) - 1);
      adyV.set(u, (adyV.get(u) ?? 0) + 1);
    }

    caminosEncontrados += 1;
  }

  return true;
}

/**
 * Valida que los espacios de entrada y salida existan en el laberinto y sean distintos.
 *
 * @param laberinto Laberinto que contiene los espacios disponibles.
 * @param entradaId Identificador del espacio elegido como entrada.
 * @param salidaId Identificador del espacio elegido como salida.
 * @returns Resultado de validación indicando si es válido o los errores encontrados.
 */
export function validarSeleccionExtremos(
  laberinto: Laberinto,
  entradaId: string,
  salidaId: string
): ResultadoValidacion {
  const errores: string[] = [];
  const espaciosExistentes = obtenerIdsEspacios(laberinto);

  if (!espaciosExistentes.has(entradaId)) {
    errores.push(`El espacio de entrada "${entradaId}" no existe en el laberinto.`);
  }
  if (!espaciosExistentes.has(salidaId)) {
    errores.push(`El espacio de salida "${salidaId}" no existe en el laberinto.`);
  }
  if (entradaId === salidaId) {
    errores.push('El espacio de entrada y el espacio de salida deben ser distintos.');
  }

  return construirResultado(errores);
}

/**
 * Valida si se puede agregar un nuevo pasillo dirigido sin crear nodos inexistentes,
 * lazos, arcos repetidos ni arcos recíprocos (revisando tanto pasillos activos como bloqueados).
 *
 * @param laberinto Laberinto actual donde se propone agregar el pasillo.
 * @param origen Identificador del espacio de origen del nuevo pasillo.
 * @param destino Identificador del espacio de destino del nuevo pasillo.
 * @returns Resultado de validación indicando si el pasillo es válido o los motivos de rechazo.
 */
export function validarNuevoPasillo(
  laberinto: Laberinto,
  origen: string,
  destino: string
): ResultadoValidacion {
  const errores: string[] = [];
  const espaciosExistentes = obtenerIdsEspacios(laberinto);

  // 1. Comprobamos que ambos extremos existan y no formen un lazo sobre el mismo espacio.
  if (!espaciosExistentes.has(origen)) {
    errores.push(`El espacio de origen "${origen}" no existe en el laberinto.`);
  }
  if (!espaciosExistentes.has(destino)) {
    errores.push(`El espacio de destino "${destino}" no existe en el laberinto.`);
  }
  if (origen === destino) {
    errores.push(
      `No se permiten lazos en el laberinto (el origen "${origen}" y el destino deben ser distintos).`
    );
  }

  if (origen !== destino) {
    // 2. Revisamos TODOS los pasillos (activos y bloqueados): si hubiera un pasillo bloqueado
    // repetido o en sentido contrario y luego se desbloqueara, aparecerían arcos antiparalelos en el grafo.
    const pasilloRepetido = laberinto.pasillos.find(
      (pasillo) => pasillo.origen === origen && pasillo.destino === destino
    );
    if (pasilloRepetido !== undefined) {
      const estado = pasilloRepetido.activo ? 'activo' : 'bloqueado';
      errores.push(
        `Ya existe un pasillo dirigido de "${origen}" hacia "${destino}" (${estado}).`
      );
    }

    const pasilloReciproco = laberinto.pasillos.find(
      (pasillo) => pasillo.origen === destino && pasillo.destino === origen
    );
    if (pasilloReciproco !== undefined) {
      const estado = pasilloReciproco.activo ? 'activo' : 'bloqueado';
      errores.push(
        `Ya existe un pasillo recíproco de "${destino}" hacia "${origen}" (${estado}); no se permiten arcos antiparalelos.`
      );
    }
  }

  return construirResultado(errores);
}

/**
 * Valida las reglas estructurales básicas de un laberinto dirigido:
 * espacios con identificadores válidos y únicos, entrada y salida distintas existentes,
 * extremos válidos en cada pasillo y ausencia de lazos, repetidos o recíprocos.
 *
 * @param laberinto Laberinto a revisar.
 * @returns Resultado de validación con los errores encontrados, si existe alguno.
 */
export function validarInvariantesEstructura(
  laberinto: Laberinto
): ResultadoValidacion {
  const errores: string[] = [];
  const espaciosUnicos = new Set<string>();

  // 1. Verificamos que ningún espacio tenga identificador vacío ni repetido.
  for (const espacio of laberinto.espacios) {
    if (espacio.id.trim().length === 0) {
      errores.push('Existe un espacio con identificador vacío.');
      continue;
    }
    if (espaciosUnicos.has(espacio.id)) {
      errores.push(`El identificador de espacio "${espacio.id}" está duplicado.`);
    } else {
      espaciosUnicos.add(espacio.id);
    }
  }

  // 2. La entrada y la salida deben existir y ser nodos distintos.
  const resultadoExtremos = validarSeleccionExtremos(
    laberinto,
    laberinto.entradaId,
    laberinto.salidaId
  );
  if (!resultadoExtremos.valido) {
    errores.push(...resultadoExtremos.errores);
  }

  // 3. Revisamos cada pasillo para descartar referencias inválidas, lazos, duplicados y recíprocos.
  const arcosRegistrados = new Map<string, PasilloDirigido>();
  for (const pasillo of laberinto.pasillos) {
    if (!espaciosUnicos.has(pasillo.origen)) {
      errores.push(
        `El pasillo "${pasillo.id}" referencia un espacio de origen inexistente ("${pasillo.origen}").`
      );
    }
    if (!espaciosUnicos.has(pasillo.destino)) {
      errores.push(
        `El pasillo "${pasillo.id}" referencia un espacio de destino inexistente ("${pasillo.destino}").`
      );
    }
    if (pasillo.origen === pasillo.destino) {
      errores.push(
        `El pasillo "${pasillo.id}" forma un lazo sobre el espacio "${pasillo.origen}".`
      );
    }

    if (pasillo.origen !== pasillo.destino) {
      const claveDirecta = crearClaveArco(pasillo.origen, pasillo.destino);
      const claveReciproca = crearClaveArco(pasillo.destino, pasillo.origen);

      const pasilloRepetido = arcosRegistrados.get(claveDirecta);
      if (pasilloRepetido !== undefined) {
        errores.push(
          `El pasillo "${pasillo.id}" (${pasillo.origen} -> ${pasillo.destino}) duplica el arco del pasillo "${pasilloRepetido.id}".`
        );
      } else {
        arcosRegistrados.set(claveDirecta, pasillo);
      }

      const pasilloReciproco = arcosRegistrados.get(claveReciproca);
      if (pasilloReciproco !== undefined) {
        errores.push(
          `El pasillo "${pasillo.id}" (${pasillo.origen} -> ${pasillo.destino}) es recíproco del pasillo "${pasilloReciproco.id}" (${pasilloReciproco.origen} -> ${pasilloReciproco.destino}).`
        );
      }
    }
  }

  return construirResultado(errores);
}

/**
 * Valida las invariantes estructurales y las restricciones específicas del laberinto inicial:
 * entre 10 y 12 espacios, entre 14 y 20 pasillos activos, cero vértices aislados sobre
 * pasillos activos y al menos 2 caminos dirigidos arista-disjuntos desde la entrada hasta la salida.
 *
 * @param laberinto Laberinto inicial a validar.
 * @returns Resultado de validación indicando si cumple todas las condiciones iniciales.
 */
export function validarLaberintoInicial(
  laberinto: Laberinto
): ResultadoValidacion {
  const errores: string[] = [];

  // 1. Primero comprobamos las invariantes estructurales básicas de cualquier laberinto.
  const resultadoEstructura = validarInvariantesEstructura(laberinto);
  if (!resultadoEstructura.valido) {
    errores.push(...resultadoEstructura.errores);
  }

  // 2. Verificamos los rangos de tamaño exigidos para el escenario inicial (espacios y pasillos activos).
  const cantidadEspacios = laberinto.espacios.length;
  if (
    cantidadEspacios < MIN_VERTICES_INICIAL ||
    cantidadEspacios > MAX_VERTICES_INICIAL
  ) {
    errores.push(
      `El laberinto inicial debe tener entre ${MIN_VERTICES_INICIAL} y ${MAX_VERTICES_INICIAL} espacios (actualmente tiene ${cantidadEspacios}).`
    );
  }

  const pasillosActivos = laberinto.pasillos.filter((pasillo) => pasillo.activo);
  const cantidadPasillosActivos = pasillosActivos.length;
  if (
    cantidadPasillosActivos < MIN_PASILLOS_INICIAL ||
    cantidadPasillosActivos > MAX_PASILLOS_INICIAL
  ) {
    errores.push(
      `El laberinto inicial debe tener entre ${MIN_PASILLOS_INICIAL} y ${MAX_PASILLOS_INICIAL} pasillos activos (actualmente tiene ${cantidadPasillosActivos}).`
    );
  }

  // 3. Calculamos el grado total (entrante + saliente) de cada espacio usando solo pasillos activos.
  const espaciosUnicos = new Set(
    laberinto.espacios
      .map((espacio) => espacio.id)
      .filter((id) => id.trim().length > 0)
  );
  const gradosTotales = new Map<string, number>();

  for (const id of espaciosUnicos) {
    gradosTotales.set(id, 0);
  }

  for (const pasillo of pasillosActivos) {
    if (
      !espaciosUnicos.has(pasillo.origen) ||
      !espaciosUnicos.has(pasillo.destino) ||
      pasillo.origen === pasillo.destino
    ) {
      continue;
    }

    gradosTotales.set(
      pasillo.origen,
      (gradosTotales.get(pasillo.origen) ?? 0) + 1
    );
    gradosTotales.set(
      pasillo.destino,
      (gradosTotales.get(pasillo.destino) ?? 0) + 1
    );
  }

  // 4. Ningún espacio puede quedar completamente aislado sin pasillos activos incidentes.
  for (const [espacioId, grado] of gradosTotales) {
    if (grado < 1) {
      errores.push(
        `El espacio "${espacioId}" está aislado (su grado total sobre pasillos activos debe ser al menos 1).`
      );
    }
  }

  // 5. Confirmamos que existan al menos 2 rutas dirigidas sin pasillos compartidos entre s y t.
  if (
    espaciosUnicos.has(laberinto.entradaId) &&
    espaciosUnicos.has(laberinto.salidaId) &&
    laberinto.entradaId !== laberinto.salidaId &&
    !tieneAlMenosCaminosDisjuntos(
      espaciosUnicos,
      pasillosActivos,
      laberinto.entradaId,
      laberinto.salidaId,
      MIN_CAMINOS_DISJUNTOS_INICIAL
    )
  ) {
    errores.push(
      `El laberinto inicial debe tener al menos ${MIN_CAMINOS_DISJUNTOS_INICIAL} caminos dirigidos arista-disjuntos desde "${laberinto.entradaId}" hasta "${laberinto.salidaId}" sobre pasillos activos.`
    );
  }

  return construirResultado(errores);
}
