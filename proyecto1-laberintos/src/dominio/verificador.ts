import type {
  CaminoDirigido,
  Laberinto,
  PasilloDirigido,
  ReporteVerificacionLaberinto,
  ResultadoAnalisisLaberinto,
} from './tipos';

function calcularDistanciaMinimaIndependiente(
  laberinto: Laberinto,
  pasillosExcluidosIds?: ReadonlySet<string>
): number | null {
  // Usamos una BFS propia e independiente de caminoMinimoBfs.ts para comprobar tanto
  // la distancia mínima en G como la desconexión tras quitar el corte C (G - C).
  const espaciosValidos = new Set(laberinto.espacios.map((espacio) => espacio.id));
  if (
    !espaciosValidos.has(laberinto.entradaId) ||
    !espaciosValidos.has(laberinto.salidaId) ||
    laberinto.entradaId === laberinto.salidaId
  ) {
    return null;
  }

  const adyacencia = new Map<string, string[]>();
  for (const id of espaciosValidos) {
    adyacencia.set(id, []);
  }

  for (const pasillo of laberinto.pasillos) {
    // Ignoramos pasillos bloqueados y también los pertenecientes al corte cuando evaluamos G - C.
    if (
      !pasillo.activo ||
      pasillosExcluidosIds?.has(pasillo.id) ||
      !espaciosValidos.has(pasillo.origen) ||
      !espaciosValidos.has(pasillo.destino) ||
      pasillo.origen === pasillo.destino
    ) {
      continue;
    }
    adyacencia.get(pasillo.origen)?.push(pasillo.destino);
  }

  const distancias = new Map<string, number>([[laberinto.entradaId, 0]]);
  const cola: string[] = [laberinto.entradaId];
  let indice = 0;

  while (indice < cola.length) {
    const actual = cola[indice++];
    const distanciaActual = distancias.get(actual) ?? 0;

    if (actual === laberinto.salidaId) {
      return distanciaActual;
    }

    const vecinos = adyacencia.get(actual) ?? [];
    for (const vecino of vecinos) {
      if (!distancias.has(vecino)) {
        distancias.set(vecino, distanciaActual + 1);
        cola.push(vecino);
      }
    }
  }

  return null;
}

function verificarSecuenciaPasillos(
  laberinto: Laberinto,
  mapaPasillos: ReadonlyMap<string, PasilloDirigido>,
  nodos: readonly string[],
  pasilloIds: readonly string[],
  etiquetaCamino: string,
  errores: string[]
): boolean {
  let valido = true;

  if (nodos.length < 2) {
    errores.push(
      `${etiquetaCamino} debe contener al menos dos espacios (entrada y salida).`
    );
    return false;
  }

  // Comprobamos que empiece en s, termine en t, tenga N-1 pasillos y no repita espacios (camino simple).
  if (nodos[0] !== laberinto.entradaId) {
    errores.push(
      `${etiquetaCamino} debe iniciar en "${laberinto.entradaId}", pero inicia en "${nodos[0]}".`
    );
    valido = false;
  }

  const ultimoNodo = nodos[nodos.length - 1];
  if (ultimoNodo !== laberinto.salidaId) {
    errores.push(
      `${etiquetaCamino} debe finalizar en "${laberinto.salidaId}", pero finaliza en "${ultimoNodo}".`
    );
    valido = false;
  }

  if (nodos.length - 1 !== pasilloIds.length) {
    errores.push(
      `${etiquetaCamino} tiene una cantidad inconsistente de espacios (${nodos.length}) y pasillos (${pasilloIds.length}).`
    );
    valido = false;
  }

  if (new Set(nodos).size !== nodos.length) {
    errores.push(`${etiquetaCamino} repite espacios dentro del mismo recorrido.`);
    valido = false;
  }

  // Cada tramo nodos[i] -> nodos[i + 1] debe corresponder a un pasillo activo con la misma dirección.
  const limite = Math.min(pasilloIds.length, nodos.length - 1);
  for (let i = 0; i < limite; i += 1) {
    const pasilloId = pasilloIds[i];
    const pasillo = mapaPasillos.get(pasilloId);
    if (pasillo === undefined) {
      errores.push(
        `${etiquetaCamino} referencia el pasillo inexistente "${pasilloId}".`
      );
      valido = false;
      continue;
    }

    if (!pasillo.activo) {
      errores.push(
        `${etiquetaCamino} utiliza el pasillo bloqueado "${pasilloId}" (${pasillo.origen} -> ${pasillo.destino}).`
      );
      valido = false;
    }

    if (pasillo.origen !== nodos[i] || pasillo.destino !== nodos[i + 1]) {
      errores.push(
        `${etiquetaCamino} no respeta la orientación del pasillo "${pasilloId}" (${pasillo.origen} -> ${pasillo.destino}) en el tramo ${nodos[i]} -> ${nodos[i + 1]}.`
      );
      valido = false;
    }
  }

  return valido;
}

function verificarParticionCorte(
  laberinto: Laberinto,
  conjuntoS: readonly string[],
  conjuntoT: readonly string[]
): boolean {
  if (laberinto.entradaId === laberinto.salidaId) {
    return false;
  }

  const espaciosLaberinto = new Set<string>();
  for (const espacio of laberinto.espacios) {
    if (espaciosLaberinto.has(espacio.id)) {
      return false;
    }
    espaciosLaberinto.add(espacio.id);
  }

  if (
    !espaciosLaberinto.has(laberinto.entradaId) ||
    !espaciosLaberinto.has(laberinto.salidaId)
  ) {
    return false;
  }

  // Verificamos que S y T sean disjuntos, cubran todos los espacios del laberinto, con s en S y t en T.
  const setS = new Set<string>();
  for (const id of conjuntoS) {
    if (!espaciosLaberinto.has(id) || setS.has(id)) {
      return false;
    }
    setS.add(id);
  }

  const setT = new Set<string>();
  for (const id of conjuntoT) {
    if (!espaciosLaberinto.has(id) || setT.has(id) || setS.has(id)) {
      return false;
    }
    setT.add(id);
  }

  if (setS.size + setT.size !== espaciosLaberinto.size) {
    return false;
  }

  return setS.has(laberinto.entradaId) && setT.has(laberinto.salidaId);
}

function verificarCaminosDisjuntos(
  laberinto: Laberinto,
  mapaPasillos: ReadonlyMap<string, PasilloDirigido>,
  caminos: readonly CaminoDirigido[],
  cantidadMaxima: number,
  errores: string[]
): {
  readonly caminosRespetanSentidoYActivos: boolean;
  readonly sinPasillosCompartidos: boolean;
} {
  let caminosRespetanSentidoYActivos = true;
  let sinPasillosCompartidos = true;

  if (!Number.isInteger(cantidadMaxima) || cantidadMaxima < 0) {
    errores.push(
      `La cantidad máxima de caminos disjuntos (${cantidadMaxima}) debe ser un entero no negativo.`
    );
    caminosRespetanSentidoYActivos = false;
  }

  if (caminos.length !== cantidadMaxima) {
    errores.push(
      `Se reportaron ${caminos.length} caminos disjuntos, pero cantidadMaxima es ${cantidadMaxima}.`
    );
    caminosRespetanSentidoYActivos = false;
  }

  // Llevamos un registro global de pasillos usados para asegurar 0 pasillos compartidos entre rutas.
  const pasillosUsados = new Set<string>();
  for (let i = 0; i < caminos.length; i += 1) {
    const camino = caminos[i];
    const etiqueta = `El camino disjunto #${camino.indice}`;

    if (camino.longitud !== camino.pasilloIds.length) {
      errores.push(
        `${etiqueta} reporta longitud ${camino.longitud}, pero contiene ${camino.pasilloIds.length} pasillos.`
      );
      caminosRespetanSentidoYActivos = false;
    }

    const secuenciaValida = verificarSecuenciaPasillos(
      laberinto,
      mapaPasillos,
      camino.nodos,
      camino.pasilloIds,
      etiqueta,
      errores
    );
    if (!secuenciaValida) {
      caminosRespetanSentidoYActivos = false;
    }

    for (const pasilloId of camino.pasilloIds) {
      if (pasillosUsados.has(pasilloId)) {
        errores.push(
          `El pasillo "${pasilloId}" aparece compartido entre más de un camino disjunto.`
        );
        sinPasillosCompartidos = false;
      } else {
        pasillosUsados.add(pasilloId);
      }
    }
  }

  return {
    caminosRespetanSentidoYActivos,
    sinPasillosCompartidos,
  };
}

/**
 * Verifica de forma independiente los resultados del análisis de un laberinto:
 * validez y longitud mínima del camino (mediante BFS propio), sentido y estado activo
 * de las rutas disjuntas, cero pasillos compartidos, igualdad de Menger (`k* = |C|`),
 * desconexión comprobada por BFS en `G - C` y consistencia cuando no hay camino.
 *
 * @param laberinto Laberinto original sobre el que se ejecutó el análisis.
 * @param resultado Resultado parcial con camino mínimo, caminos disjuntos y corte mínimo.
 * @returns Reporte de verificación con los 6 chequeos booleanos, la lista de errores y `todoValido`.
 */
export function verificarAnalisisLaberinto(
  laberinto: Laberinto,
  resultado: Omit<ResultadoAnalisisLaberinto, 'verificacion'>
): ReporteVerificacionLaberinto {
  const errores: string[] = [];
  const mapaPasillos = new Map<string, PasilloDirigido>();
  for (const pasillo of laberinto.pasillos) {
    mapaPasillos.set(pasillo.id, pasillo);
  }

  const extremosCoinciden =
    resultado.entradaId === laberinto.entradaId &&
    resultado.salidaId === laberinto.salidaId;
  if (!extremosCoinciden) {
    errores.push(
      `Los extremos del resultado (${resultado.entradaId} -> ${resultado.salidaId}) no coinciden con los del laberinto (${laberinto.entradaId} -> ${laberinto.salidaId}).`
    );
  }

  const distanciaOptimaIndependiente =
    calcularDistanciaMinimaIndependiente(laberinto);

  // 1. Comprobación del camino mínimo: comparamos contra nuestro BFS independiente.
  let caminoMinimoValido = extremosCoinciden;
  const { caminoMinimo } = resultado;
  if (caminoMinimo.existe) {
    if (caminoMinimo.longitud !== caminoMinimo.pasilloIds.length) {
      errores.push(
        `El camino mínimo reporta longitud ${caminoMinimo.longitud}, pero tiene ${caminoMinimo.pasilloIds.length} pasillos.`
      );
      caminoMinimoValido = false;
    }

    const secuenciaValida = verificarSecuenciaPasillos(
      laberinto,
      mapaPasillos,
      caminoMinimo.nodos,
      caminoMinimo.pasilloIds,
      'El camino mínimo',
      errores
    );
    if (!secuenciaValida) {
      caminoMinimoValido = false;
    }

    if (
      distanciaOptimaIndependiente === null ||
      caminoMinimo.longitud !== distanciaOptimaIndependiente
    ) {
      errores.push(
        `El camino mínimo reportado (longitud ${caminoMinimo.longitud}) no coincide con la distancia mínima real (${distanciaOptimaIndependiente ?? 'inexistente'}).`
      );
      caminoMinimoValido = false;
    }
  } else {
    if (distanciaOptimaIndependiente !== null) {
      errores.push(
        `El resultado indica que no existe camino, pero existe al menos un camino activo de longitud ${distanciaOptimaIndependiente}.`
      );
      caminoMinimoValido = false;
    }
    if (caminoMinimo.mensaje.trim().length === 0) {
      errores.push(
        'Cuando no existe camino dirigido activo debe entregarse un mensaje explicativo no vacío.'
      );
      caminoMinimoValido = false;
    }
    // Respetamos el contrato del tipo discriminado: sin camino no debe existir ningún campo numérico longitud.
    if (Object.prototype.hasOwnProperty.call(caminoMinimo, 'longitud')) {
      errores.push(
        'Cuando no existe camino dirigido activo no debe incluirse la propiedad numérica longitud.'
      );
      caminoMinimoValido = false;
    }
  }

  // 2 y 3. Revisión de caminos disjuntos (sentido, pasillos activos, caminos simples y sin pasillos compartidos).
  const { caminosRespetanSentidoYActivos, sinPasillosCompartidos } =
    verificarCaminosDisjuntos(
      laberinto,
      mapaPasillos,
      resultado.caminosDisjuntos.caminos,
      resultado.caminosDisjuntos.cantidadMaxima,
      errores
    );

  // 4. Verificación del corte mínimo y Teorema de Menger (k* === |C| sobre pasillos activos que cruzan S -> T).
  let cardinalidadCoincideConCorte = true;
  const { corteMinimo, caminosDisjuntos } = resultado;
  const particionValida = verificarParticionCorte(
    laberinto,
    corteMinimo.conjuntoS,
    corteMinimo.conjuntoT
  );
  if (!particionValida) {
    errores.push(
      'La partición (S, T) del corte mínimo no particiona los espacios del laberinto con la entrada en S y la salida en T.'
    );
    cardinalidadCoincideConCorte = false;
  }

  if (corteMinimo.pasillosCorte.length !== corteMinimo.cardinalidad) {
    errores.push(
      `La cardinalidad del corte (${corteMinimo.cardinalidad}) no coincide con la cantidad de pasillos en pasillosCorte (${corteMinimo.pasillosCorte.length}).`
    );
    cardinalidadCoincideConCorte = false;
  }

  if (caminosDisjuntos.cantidadMaxima !== corteMinimo.cardinalidad) {
    errores.push(
      `No se cumple el teorema de Menger: k* = ${caminosDisjuntos.cantidadMaxima} difiere de |C| = ${corteMinimo.cardinalidad}.`
    );
    cardinalidadCoincideConCorte = false;
  }

  const setS = new Set(corteMinimo.conjuntoS);
  const setT = new Set(corteMinimo.conjuntoT);
  const pasillosCorteVistos = new Set<string>();
  for (const pasilloCorte of corteMinimo.pasillosCorte) {
    if (pasillosCorteVistos.has(pasilloCorte.id)) {
      errores.push(
        `El pasillo "${pasilloCorte.id}" aparece duplicado en pasillosCorte.`
      );
      cardinalidadCoincideConCorte = false;
      continue;
    }
    pasillosCorteVistos.add(pasilloCorte.id);

    const pasilloOriginal = mapaPasillos.get(pasilloCorte.id);
    if (pasilloOriginal === undefined || !pasilloOriginal.activo) {
      errores.push(
        `El pasillo "${pasilloCorte.id}" incluido en el corte mínimo no existe o está bloqueado en el laberinto.`
      );
      cardinalidadCoincideConCorte = false;
      continue;
    }

    if (
      particionValida &&
      (!setS.has(pasilloOriginal.origen) || !setT.has(pasilloOriginal.destino))
    ) {
      errores.push(
        `El pasillo "${pasilloCorte.id}" (${pasilloOriginal.origen} -> ${pasilloOriginal.destino}) no cruza de S hacia T.`
      );
      cardinalidadCoincideConCorte = false;
    }
  }

  // 5. Corremos un BFS independiente en G - C (quitando los pasillos del corte) para demostrar que s queda desconectada de t.
  let corteDesconectaLaberinto = true;
  const espaciosLaberinto = new Set(laberinto.espacios.map((e) => e.id));
  if (
    !espaciosLaberinto.has(laberinto.entradaId) ||
    !espaciosLaberinto.has(laberinto.salidaId) ||
    laberinto.entradaId === laberinto.salidaId
  ) {
    errores.push(
      'No es posible desconectar extremos inexistentes o idénticos en G - C.'
    );
    corteDesconectaLaberinto = false;
  } else {
    const corteIds = new Set(corteMinimo.pasillosCorte.map((p) => p.id));
    const distanciaTrasCorte = calcularDistanciaMinimaIndependiente(
      laberinto,
      corteIds
    );
    if (distanciaTrasCorte !== null) {
      errores.push(
        `Al eliminar los pasillos del corte C, todavía existe un camino dirigido activo desde "${laberinto.entradaId}" hasta "${laberinto.salidaId}" (longitud ${distanciaTrasCorte}).`
      );
      corteDesconectaLaberinto = false;
    }
  }

  // 6. Verificamos coherencia global: sin camino => k* = 0 y C vacío; con camino => al menos 1 ruta y 1 corte.
  let casoDesconexionConsistente = true;
  if (!caminoMinimo.existe) {
    if (
      caminosDisjuntos.cantidadMaxima !== 0 ||
      caminosDisjuntos.caminos.length !== 0 ||
      corteMinimo.pasillosCorte.length !== 0 ||
      corteMinimo.cardinalidad !== 0
    ) {
      errores.push(
        'Cuando no existe camino dirigido activo, cantidadMaxima, caminos, pasillosCorte y cardinalidad deben ser cero/vacíos.'
      );
      casoDesconexionConsistente = false;
    }
  } else if (
    caminosDisjuntos.cantidadMaxima < 1 ||
    corteMinimo.cardinalidad < 1
  ) {
    errores.push(
      'Cuando existe al menos un camino dirigido activo, k* y |C| deben ser al menos 1.'
    );
    casoDesconexionConsistente = false;
  }

  const todoValido =
    caminoMinimoValido &&
    caminosRespetanSentidoYActivos &&
    sinPasillosCompartidos &&
    cardinalidadCoincideConCorte &&
    corteDesconectaLaberinto &&
    casoDesconexionConsistente &&
    errores.length === 0;

  return {
    caminoMinimoValido,
    caminosRespetanSentidoYActivos,
    sinPasillosCompartidos,
    cardinalidadCoincideConCorte,
    corteDesconectaLaberinto,
    casoDesconexionConsistente,
    errores,
    todoValido,
  };
}
