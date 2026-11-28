import type {
  DetalleConservacionNodo,
  RedDistribucion,
  ReporteVerificacion,
  ResultadoFlujoMaximo,
  RutaTransporte,
} from './tipos';

function validarCapacidadesRutas(
  red: RedDistribucion,
  resultado: ResultadoFlujoMaximo
): {
  readonly cumpleCapacidades: boolean;
  readonly violacionesCapacidad: readonly string[];
} {
  const violaciones: string[] = [];
  const mapaRutas = new Map<string, RutaTransporte>();
  for (const ruta of red.rutas) {
    mapaRutas.set(ruta.id, ruta);
  }

  const rutasRepresentadas = new Set<string>();

  for (const item of resultado.flujosPorRuta) {
    if (rutasRepresentadas.has(item.rutaId)) {
      violaciones.push(
        `La ruta "${item.rutaId}" aparece duplicada en flujosPorRuta.`
      );
      continue;
    }
    rutasRepresentadas.add(item.rutaId);

    // Verificamos que cada fila reportada corresponda exactamente a una ruta existente de la red.
    const rutaOriginal = mapaRutas.get(item.rutaId);
    if (rutaOriginal === undefined) {
      violaciones.push(
        `La ruta "${item.rutaId}" reportada en flujosPorRuta no existe en la red.`
      );
    } else if (
      rutaOriginal.origen !== item.origen ||
      rutaOriginal.destino !== item.destino ||
      rutaOriginal.capacidad !== item.capacidad ||
      rutaOriginal.activa !== item.activa
    ) {
      violaciones.push(
        `La ruta "${item.rutaId}" en flujosPorRuta no coincide con la definición original en la red.`
      );
    }

    if (!Number.isFinite(item.flujo) || !Number.isInteger(item.flujo)) {
      violaciones.push(
        `El flujo de la ruta "${item.rutaId}" (${item.flujo}) debe ser un número entero finito.`
      );
      continue;
    }

    // Regla de capacidad: en rutas activas 0 <= x <= c; en rutas desactivadas el flujo debe ser 0.
    if (item.activa) {
      if (item.flujo < 0 || item.flujo > item.capacidad) {
        violaciones.push(
          `La ruta activa "${item.rutaId}" (${item.origen} -> ${item.destino}) tiene flujo ${item.flujo} fuera de [0, ${item.capacidad}].`
        );
      }
    } else if (item.flujo !== 0) {
      violaciones.push(
        `La ruta desactivada "${item.rutaId}" (${item.origen} -> ${item.destino}) debe tener flujo 0, pero tiene ${item.flujo}.`
      );
    }
  }

  // También comprobamos que no falte ninguna ruta original en el reporte de flujos.
  for (const ruta of red.rutas) {
    if (!rutasRepresentadas.has(ruta.id)) {
      violaciones.push(
        `La ruta "${ruta.id}" (${ruta.origen} -> ${ruta.destino}) falta en flujosPorRuta.`
      );
    }
  }

  return {
    cumpleCapacidades: violaciones.length === 0,
    violacionesCapacidad: violaciones,
  };
}

function esParticionValida(
  red: RedDistribucion,
  conjuntoS: readonly string[],
  conjuntoT: readonly string[]
): boolean {
  if (red.origenId === red.destinoId) {
    return false;
  }

  const nodosRed = new Set<string>();
  for (const nodo of red.nodos) {
    if (nodosRed.has(nodo.id)) {
      return false;
    }
    nodosRed.add(nodo.id);
  }

  if (!nodosRed.has(red.origenId) || !nodosRed.has(red.destinoId)) {
    return false;
  }

  // Comprobamos que S y T no tengan nodos repetidos ni fuera de V, y que no se traslapen.
  const setS = new Set<string>();
  for (const id of conjuntoS) {
    if (!nodosRed.has(id) || setS.has(id)) {
      return false;
    }
    setS.add(id);
  }

  const setT = new Set<string>();
  for (const id of conjuntoT) {
    if (!nodosRed.has(id) || setT.has(id) || setS.has(id)) {
      return false;
    }
    setT.add(id);
  }

  // Deben cubrir todos los nodos de la red, con s en S y t en T.
  if (setS.size + setT.size !== nodosRed.size) {
    return false;
  }

  return setS.has(red.origenId) && setT.has(red.destinoId);
}

/**
 * Verifica de forma independiente un resultado de flujo máximo comprobando cotas de capacidad,
 * conservación de flujo en nodos intermedios, flujo neto en origen y destino, validez de la
 * partición `(S, T)` y el teorema flujo máximo–corte mínimo.
 *
 * @param red Red de distribución original sobre la que se ejecutó la simulación.
 * @param resultado Resultado devuelto por un resolvedor de flujo máximo.
 * @returns Reporte detallado con el estado de cada propiedad matemática y `todoValido`.
 */
export function verificarResultadoFlujo(
  red: RedDistribucion,
  resultado: ResultadoFlujoMaximo
): ReporteVerificacion {
  // 1. Chequeo de cotas 0 <= x(u, v) <= c(u, v) y flujo nulo en rutas desactivadas.
  const { cumpleCapacidades, violacionesCapacidad } = validarCapacidadesRutas(
    red,
    resultado
  );

  // 2. Acumulamos por separado cuánto entra y cuánto sale de cada nodo para revisar la conservación.
  const entrantePorNodo = new Map<string, number>();
  const salientePorNodo = new Map<string, number>();
  for (const nodo of red.nodos) {
    entrantePorNodo.set(nodo.id, 0);
    salientePorNodo.set(nodo.id, 0);
  }

  for (const item of resultado.flujosPorRuta) {
    if (!item.activa) {
      continue;
    }
    salientePorNodo.set(
      item.origen,
      (salientePorNodo.get(item.origen) ?? 0) + item.flujo
    );
    entrantePorNodo.set(
      item.destino,
      (entrantePorNodo.get(item.destino) ?? 0) + item.flujo
    );
  }

  // 3. En todo nodo intermedio (ni s ni t), el flujo que entra debe ser idéntico al que sale.
  const detalleConservacion: DetalleConservacionNodo[] = [];
  for (const nodo of red.nodos) {
    if (nodo.id === red.origenId || nodo.id === red.destinoId) {
      continue;
    }
    const flujoEntrante = entrantePorNodo.get(nodo.id) ?? 0;
    const flujoSaliente = salientePorNodo.get(nodo.id) ?? 0;
    detalleConservacion.push({
      nodoId: nodo.id,
      flujoEntrante,
      flujoSaliente,
      cumple: flujoEntrante === flujoSaliente,
    });
  }

  const cumpleConservacion = detalleConservacion.every(
    (detalle) => detalle.cumple
  );

  // 4. Todo el flujo neto que sale del origen s debe coincidir con el flujo neto recibido en t y con |x|.
  const flujoNetoOrigen =
    (salientePorNodo.get(red.origenId) ?? 0) -
    (entrantePorNodo.get(red.origenId) ?? 0);
  const flujoNetoDestino =
    (entrantePorNodo.get(red.destinoId) ?? 0) -
    (salientePorNodo.get(red.destinoId) ?? 0);

  const coincideValorOrigen =
    resultado.origenId === red.origenId &&
    resultado.destinoId === red.destinoId &&
    flujoNetoOrigen === resultado.valorFlujoMaximo &&
    flujoNetoDestino === resultado.valorFlujoMaximo;

  // 5. Validamos la partición (S, T) y recalculamos c(S, T) sumando solo rutas activas de S hacia T.
  const { conjuntoS, conjuntoT, capacidadCorte } = resultado.corteMinimo;
  const particionValida = esParticionValida(red, conjuntoS, conjuntoT);

  const setS = new Set(conjuntoS);
  const setT = new Set(conjuntoT);
  let sumaDirectaST = 0;
  for (const ruta of red.rutas) {
    if (ruta.activa && setS.has(ruta.origen) && setT.has(ruta.destino)) {
      sumaDirectaST += ruta.capacidad;
    }
  }

  // Teorema flujo máximo–corte mínimo: |x| debe igualar la capacidad recalculada del corte.
  const coincideFlujoYCorte =
    sumaDirectaST === capacidadCorte &&
    resultado.valorFlujoMaximo === capacidadCorte;

  const todoValido =
    cumpleCapacidades &&
    cumpleConservacion &&
    coincideValorOrigen &&
    coincideFlujoYCorte &&
    particionValida;

  return {
    cumpleCapacidades,
    violacionesCapacidad,
    cumpleConservacion,
    detalleConservacion,
    flujoNetoOrigen,
    flujoNetoDestino,
    coincideValorOrigen,
    coincideFlujoYCorte,
    particionValida,
    todoValido,
  };
}
