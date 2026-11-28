import { describe, expect, it } from 'vitest';
import {
  ESCENARIOS_RED,
  obtenerEscenarioRedPorId,
} from '../../src/datos/escenarios';
import type {
  NodoLogistico,
  RedDistribucion,
  RutaTransporte,
} from '../../src/dominio/tipos';
import {
  esCapacidadValida,
  validarCapacidadRuta,
  validarInvariantesEstructura,
  validarNuevaRuta,
  validarRedInicial,
  validarSeleccionExtremos,
} from '../../src/dominio/validadores';

function crearNodos(ids: readonly string[]): NodoLogistico[] {
  return ids.map((id, indice) => ({
    id,
    etiqueta: `Nodo ${id}`,
    descripcion: `Nodo de prueba ${id}`,
    x: 100 + indice * 60,
    y: 200,
  }));
}

function crearRuta(
  id: string,
  origen: string,
  destino: string,
  capacidad = 5,
  activa = true
): RutaTransporte {
  return {
    id,
    origen,
    destino,
    capacidad,
    activa,
  };
}

function crearRedBasePequena(): RedDistribucion {
  return {
    origenId: 's',
    destinoId: 't',
    nodos: crearNodos(['s', 'A', 'B', 't']),
    rutas: [
      crearRuta('r1', 's', 'A', 6, true),
      crearRuta('r2', 'A', 't', 6, true),
      crearRuta('r3', 's', 'B', 4, false),
    ],
  };
}

function crearRedConTamano(
  cantidadNodos: number,
  paresArcos: readonly (readonly [string, string])[]
): RedDistribucion {
  const ids = ['s'];
  for (let i = 1; i <= cantidadNodos - 2; i += 1) {
    ids.push(`N${i}`);
  }
  ids.push('t');

  return {
    origenId: 's',
    destinoId: 't',
    nodos: crearNodos(ids),
    rutas: paresArcos.map(([origen, destino], indice) =>
      crearRuta(`r${indice + 1}`, origen, destino, 5, true)
    ),
  };
}

describe('esCapacidadValida y validarCapacidadRuta', () => {
  it('acepta todos los valores enteros dentro del rango [1, 12]', () => {
    for (let capacidad = 1; capacidad <= 12; capacidad += 1) {
      expect(esCapacidadValida(capacidad)).toBe(true);
      expect(validarCapacidadRuta(capacidad)).toEqual({ valido: true });
    }
  });

  it.each([0, -1, -10, 13, 25, 4.5, 1.01, Number.NaN, Infinity, -Infinity])(
    'rechaza la capacidad inválida %s',
    (capacidadInvalida) => {
      expect(esCapacidadValida(capacidadInvalida)).toBe(false);
      const resultado = validarCapacidadRuta(capacidadInvalida);
      expect(resultado.valido).toBe(false);
      if (!resultado.valido) {
        expect(resultado.errores.length).toBeGreaterThan(0);
      }
    }
  );
});

describe('validarSeleccionExtremos', () => {
  it('aprueba origen y destino distintos que existen en la red', () => {
    const red = crearRedBasePequena();
    expect(validarSeleccionExtremos(red, 's', 't')).toEqual({ valido: true });
    expect(validarSeleccionExtremos(red, 'A', 'B')).toEqual({ valido: true });
  });

  it('rechaza cuando el origen y el destino son el mismo nodo', () => {
    const red = crearRedBasePequena();
    const resultado = validarSeleccionExtremos(red, 's', 's');
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('distintos'))).toBe(true);
    }
  });

  it('rechaza cuando el origen, el destino o ambos nodos no existen', () => {
    const red = crearRedBasePequena();

    const sinOrigen = validarSeleccionExtremos(red, 'Z', 't');
    expect(sinOrigen.valido).toBe(false);

    const sinDestino = validarSeleccionExtremos(red, 's', 'Z');
    expect(sinDestino.valido).toBe(false);

    const sinAmbos = validarSeleccionExtremos(red, 'X', 'Y');
    expect(sinAmbos.valido).toBe(false);
    if (!sinAmbos.valido) {
      expect(sinAmbos.errores).toHaveLength(2);
    }
  });
});

describe('validarNuevaRuta', () => {
  it('acepta una ruta nueva válida entre nodos existentes sin repetición ni reciprocidad', () => {
    const red = crearRedBasePequena();
    expect(validarNuevaRuta(red, 'B', 't', 7)).toEqual({ valido: true });
    expect(validarNuevaRuta(red, 'A', 'B', 1)).toEqual({ valido: true });
    expect(validarNuevaRuta(red, 'B', 'A', 12)).toEqual({ valido: true });
  });

  it('rechaza lazos donde el origen y el destino coinciden', () => {
    const red = crearRedBasePequena();
    const resultado = validarNuevaRuta(red, 'A', 'A', 5);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('lazos'))).toBe(true);
    }
  });

  it('rechaza una ruta repetida cuando ya existe activa en el mismo sentido', () => {
    const red = crearRedBasePequena();
    const resultado = validarNuevaRuta(red, 's', 'A', 4);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('activa'))).toBe(true);
    }
  });

  it('rechaza una ruta repetida aunque la existente esté desactivada', () => {
    const red = crearRedBasePequena();
    const resultado = validarNuevaRuta(red, 's', 'B', 4);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('desactivada'))).toBe(
        true
      );
    }
  });

  it('rechaza una ruta recíproca contra una ruta activa existente', () => {
    const red = crearRedBasePequena();
    const resultado = validarNuevaRuta(red, 'A', 's', 5);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('recíproca'))).toBe(true);
    }
  });

  it('Caso Borde #1: rechaza una ruta recíproca contra una ruta desactivada (activa: false)', () => {
    const red = crearRedBasePequena();
    const resultadoSintetico = validarNuevaRuta(red, 'B', 's', 5);
    expect(resultadoSintetico.valido).toBe(false);
    if (!resultadoSintetico.valido) {
      expect(
        resultadoSintetico.errores.some(
          (e) => e.includes('recíproca') && e.includes('desactivada')
        )
      ).toBe(true);
    }

    const escenarioDisrupcion = obtenerEscenarioRedPorId('preset2-disrupcion');
    const resultadoPreset = validarNuevaRuta(
      escenarioDisrupcion.red,
      'C7',
      'C4',
      4
    );
    expect(resultadoPreset.valido).toBe(false);
    if (!resultadoPreset.valido) {
      expect(
        resultadoPreset.errores.some(
          (e) => e.includes('recíproca') && e.includes('desactivada')
        )
      ).toBe(true);
    }
  });

  it.each([0, -2, 13, 3.5, Number.NaN])(
    'rechaza capacidades fuera de rango o no enteras (%s)',
    (capacidadInvalida) => {
      const red = crearRedBasePequena();
      const resultado = validarNuevaRuta(red, 'B', 't', capacidadInvalida);
      expect(resultado.valido).toBe(false);
    }
  );

  it('rechaza rutas que referencian nodos inexistentes', () => {
    const red = crearRedBasePequena();
    expect(validarNuevaRuta(red, 'NO_EXISTE', 't', 5).valido).toBe(false);
    expect(validarNuevaRuta(red, 's', 'NO_EXISTE', 5).valido).toBe(false);
  });
});

describe('validarInvariantesEstructura', () => {
  it('valida los 5 presets oficiales de ESCENARIOS_RED en orden', () => {
    expect(ESCENARIOS_RED.map((e) => e.id)).toEqual([
      'preset0-figura1',
      'preset1-inicial',
      'preset2-disrupcion',
      'preset3-expansion',
      'preset4-manual',
    ]);

    for (const escenario of ESCENARIOS_RED) {
      expect(validarInvariantesEstructura(escenario.red)).toEqual({
        valido: true,
      });
    }
  });

  it('rechaza nodos duplicados o con identificador vacío', () => {
    const redDuplicada: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'A', 'A', 't']),
      rutas: [crearRuta('r1', 's', 'A'), crearRuta('r2', 'A', 't')],
    };
    const resDuplicada = validarInvariantesEstructura(redDuplicada);
    expect(resDuplicada.valido).toBe(false);
    if (!resDuplicada.valido) {
      expect(resDuplicada.errores.some((e) => e.includes('duplicado'))).toBe(
        true
      );
    }

    const redIdVacio: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', '   ', 't']),
      rutas: [crearRuta('r1', 's', 't')],
    };
    expect(validarInvariantesEstructura(redIdVacio).valido).toBe(false);
  });

  it('rechaza lazos en las rutas de la red', () => {
    const redConLazo: RedDistribucion = {
      ...crearRedBasePequena(),
      rutas: [
        crearRuta('r1', 's', 'A', 5, true),
        crearRuta('r2', 'A', 'A', 4, true),
        crearRuta('r3', 'A', 't', 5, true),
      ],
    };
    const resultado = validarInvariantesEstructura(redConLazo);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('lazo'))).toBe(true);
    }
  });

  it('rechaza arcos repetidos y arcos recíprocos (incluso si alguno está desactivado)', () => {
    const redConRepetida: RedDistribucion = {
      ...crearRedBasePequena(),
      rutas: [
        crearRuta('r1', 's', 'A', 5, true),
        crearRuta('r2', 's', 'A', 3, false),
        crearRuta('r3', 'A', 't', 5, true),
      ],
    };
    expect(validarInvariantesEstructura(redConRepetida).valido).toBe(false);

    const redConReciprocaActiva: RedDistribucion = {
      ...crearRedBasePequena(),
      rutas: [
        crearRuta('r1', 's', 'A', 5, true),
        crearRuta('r2', 'A', 's', 3, true),
        crearRuta('r3', 'A', 't', 5, true),
      ],
    };
    expect(validarInvariantesEstructura(redConReciprocaActiva).valido).toBe(
      false
    );

    const redConReciprocaDesactivada: RedDistribucion = {
      ...crearRedBasePequena(),
      rutas: [
        crearRuta('r1', 's', 'A', 5, true),
        crearRuta('r2', 'A', 's', 3, false),
        crearRuta('r3', 'A', 't', 5, true),
      ],
    };
    const resReciproca = validarInvariantesEstructura(
      redConReciprocaDesactivada
    );
    expect(resReciproca.valido).toBe(false);
    if (!resReciproca.valido) {
      expect(resReciproca.errores.some((e) => e.includes('recíproca'))).toBe(
        true
      );
    }
  });

  it('rechaza rutas con capacidades inválidas o nodos inexistentes', () => {
    const redCapacidadMala: RedDistribucion = {
      ...crearRedBasePequena(),
      rutas: [
        crearRuta('r1', 's', 'A', 0, true),
        crearRuta('r2', 'A', 't', 13, true),
      ],
    };
    expect(validarInvariantesEstructura(redCapacidadMala).valido).toBe(false);

    const redNodoDesconocido: RedDistribucion = {
      ...crearRedBasePequena(),
      rutas: [
        crearRuta('r1', 's', 'FANTASMA', 5, true),
        crearRuta('r2', 'A', 't', 5, true),
      ],
    };
    expect(validarInvariantesEstructura(redNodoDesconocido).valido).toBe(false);
  });

  it('rechaza extremos inválidos (iguales o inexistentes)', () => {
    const redExtremosIguales: RedDistribucion = {
      ...crearRedBasePequena(),
      origenId: 's',
      destinoId: 's',
    };
    expect(validarInvariantesEstructura(redExtremosIguales).valido).toBe(false);
  });
});

describe('validarRedInicial', () => {
  it('aprueba el preset1-inicial', () => {
    const presetInicial = obtenerEscenarioRedPorId('preset1-inicial');
    expect(validarRedInicial(presetInicial.red)).toEqual({ valido: true });
  });

  it('aprueba redes válidas en los límites de 10 y 12 nodos y 15 y 20 arcos activos', () => {
    const red10Nodos15Arcos = crearRedConTamano(10, [
      ['s', 'N1'],
      ['s', 'N2'],
      ['N1', 'N3'],
      ['N1', 'N4'],
      ['N2', 'N4'],
      ['N2', 'N5'],
      ['N3', 'N6'],
      ['N3', 'N7'],
      ['N4', 'N6'],
      ['N4', 'N7'],
      ['N5', 'N7'],
      ['N5', 'N8'],
      ['N6', 't'],
      ['N7', 't'],
      ['N8', 't'],
    ]);
    expect(validarRedInicial(red10Nodos15Arcos)).toEqual({ valido: true });

    const red12Nodos15Arcos = crearRedConTamano(12, [
      ['s', 'N1'],
      ['s', 'N2'],
      ['N1', 'N3'],
      ['N3', 'N5'],
      ['N5', 'N7'],
      ['N7', 'N9'],
      ['N9', 't'],
      ['N2', 'N4'],
      ['N4', 'N6'],
      ['N6', 'N8'],
      ['N8', 'N10'],
      ['N10', 't'],
      ['N1', 'N4'],
      ['N3', 'N6'],
      ['N5', 'N8'],
    ]);
    expect(validarRedInicial(red12Nodos15Arcos)).toEqual({ valido: true });

    const presetInicial = obtenerEscenarioRedPorId('preset1-inicial');
    const red20Arcos: RedDistribucion = {
      ...presetInicial.red,
      rutas: [
        ...presetInicial.red.rutas,
        crearRuta('r18', 'C3', 'C7', 4, true),
        crearRuta('r19', 'C1', 'C6', 4, true),
        crearRuta('r20', 'C2', 'C8', 4, true),
      ],
    };
    expect(validarRedInicial(red20Arcos)).toEqual({ valido: true });
  });

  it('rechaza redes con menos de 10 o más de 12 nodos', () => {
    expect(
      validarRedInicial(obtenerEscenarioRedPorId('preset0-figura1').red).valido
    ).toBe(false);
    expect(
      validarRedInicial(obtenerEscenarioRedPorId('preset4-manual').red).valido
    ).toBe(false);

    const red9Nodos = crearRedConTamano(9, [
      ['s', 'N1'],
      ['s', 'N2'],
      ['N1', 'N3'],
      ['N1', 'N4'],
      ['N1', 'N6'],
      ['N2', 'N4'],
      ['N2', 'N5'],
      ['N3', 'N6'],
      ['N3', 'N7'],
      ['N4', 'N6'],
      ['N4', 'N7'],
      ['N5', 'N7'],
      ['N5', 't'],
      ['N6', 't'],
      ['N7', 't'],
    ]);
    expect(validarInvariantesEstructura(red9Nodos)).toEqual({ valido: true });
    const res9 = validarRedInicial(red9Nodos);
    expect(res9.valido).toBe(false);
    if (!res9.valido) {
      expect(res9.errores).toHaveLength(1);
      expect(res9.errores[0]).toContain('10 y 12');
    }

    const red13Nodos = crearRedConTamano(13, [
      ['s', 'N1'],
      ['s', 'N2'],
      ['N1', 'N3'],
      ['N3', 'N5'],
      ['N5', 'N7'],
      ['N7', 'N9'],
      ['N9', 't'],
      ['N2', 'N4'],
      ['N4', 'N6'],
      ['N6', 'N8'],
      ['N8', 'N10'],
      ['N10', 'N11'],
      ['N11', 't'],
      ['N1', 'N4'],
      ['N3', 'N6'],
      ['N5', 'N8'],
    ]);
    expect(validarInvariantesEstructura(red13Nodos)).toEqual({ valido: true });
    const res13 = validarRedInicial(red13Nodos);
    expect(res13.valido).toBe(false);
    if (!res13.valido) {
      expect(res13.errores).toHaveLength(1);
      expect(res13.errores[0]).toContain('10 y 12');
    }
  });

  it('rechaza redes con menos de 15 o más de 20 arcos activos', () => {
    const presetInicial = obtenerEscenarioRedPorId('preset1-inicial');
    const desactivadas = new Set(['r7', 'r12', 'r13']);
    const red14Activos: RedDistribucion = {
      ...presetInicial.red,
      rutas: presetInicial.red.rutas.map((ruta) =>
        desactivadas.has(ruta.id) ? { ...ruta, activa: false } : ruta
      ),
    };
    expect(validarInvariantesEstructura(red14Activos)).toEqual({
      valido: true,
    });
    const res14 = validarRedInicial(red14Activos);
    expect(res14.valido).toBe(false);
    if (!res14.valido) {
      expect(res14.errores).toHaveLength(1);
      expect(res14.errores[0]).toContain('14');
    }

    const red21Activos: RedDistribucion = {
      ...presetInicial.red,
      rutas: [
        ...presetInicial.red.rutas,
        crearRuta('r18', 'C3', 'C7', 4, true),
        crearRuta('r19', 'C1', 'C6', 4, true),
        crearRuta('r20', 'C2', 'C8', 4, true),
        crearRuta('r21', 'C1', 'C7', 4, true),
      ],
    };
    expect(validarInvariantesEstructura(red21Activos)).toEqual({
      valido: true,
    });
    const res21 = validarRedInicial(red21Activos);
    expect(res21.valido).toBe(false);
    if (!res21.valido) {
      expect(res21.errores).toHaveLength(1);
      expect(res21.errores[0]).toContain('21');
    }
  });

  it('rechaza redes con al menos un vértice aislado sobre rutas activas', () => {
    const redConAislado: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos([
        's',
        'N1',
        'N2',
        'N3',
        'N4',
        'N5',
        'N6',
        'N7',
        'N8',
        't',
      ]),
      rutas: [
        crearRuta('r1', 's', 'N1'),
        crearRuta('r2', 's', 'N2'),
        crearRuta('r3', 'N1', 'N3'),
        crearRuta('r4', 'N1', 'N4'),
        crearRuta('r5', 'N1', 'N6'),
        crearRuta('r6', 'N2', 'N4'),
        crearRuta('r7', 'N2', 'N5'),
        crearRuta('r8', 'N3', 'N6'),
        crearRuta('r9', 'N3', 'N7'),
        crearRuta('r10', 'N4', 'N6'),
        crearRuta('r11', 'N4', 'N7'),
        crearRuta('r12', 'N5', 'N7'),
        crearRuta('r13', 'N5', 't'),
        crearRuta('r14', 'N6', 't'),
        crearRuta('r15', 'N7', 't'),
        crearRuta('r16', 'N8', 't', 5, false),
      ],
    };
    expect(validarInvariantesEstructura(redConAislado)).toEqual({
      valido: true,
    });
    const resultado = validarRedInicial(redConAislado);
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores).toHaveLength(1);
      expect(resultado.errores[0]).toContain('N8');
      expect(resultado.errores[0]).toContain('aislado');
    }
  });

  it('rechaza redes con solo 1 camino dirigido o sin caminos dirigidos de s a t', () => {
    const redUnSoloCamino = crearRedConTamano(10, [
      ['s', 'N1'],
      ['N1', 't'],
      ['N2', 's'],
      ['N3', 's'],
      ['N4', 's'],
      ['N5', 's'],
      ['N6', 's'],
      ['N7', 's'],
      ['N8', 's'],
      ['t', 'N2'],
      ['t', 'N3'],
      ['t', 'N4'],
      ['t', 'N5'],
      ['t', 'N6'],
      ['t', 'N7'],
      ['t', 'N8'],
    ]);
    expect(validarInvariantesEstructura(redUnSoloCamino)).toEqual({
      valido: true,
    });
    const resUnCamino = validarRedInicial(redUnSoloCamino);
    expect(resUnCamino.valido).toBe(false);
    if (!resUnCamino.valido) {
      expect(resUnCamino.errores).toHaveLength(1);
      expect(resUnCamino.errores[0]).toContain('2 caminos');
    }

    const redSinCaminos = crearRedConTamano(10, [
      ['N1', 's'],
      ['N2', 's'],
      ['N3', 's'],
      ['N4', 's'],
      ['N5', 's'],
      ['N6', 's'],
      ['N7', 's'],
      ['N8', 's'],
      ['t', 'N1'],
      ['t', 'N2'],
      ['t', 'N3'],
      ['t', 'N4'],
      ['t', 'N5'],
      ['t', 'N6'],
      ['t', 'N7'],
      ['t', 'N8'],
    ]);
    expect(validarInvariantesEstructura(redSinCaminos)).toEqual({
      valido: true,
    });
    const resSinCaminos = validarRedInicial(redSinCaminos);
    expect(resSinCaminos.valido).toBe(false);
    if (!resSinCaminos.valido) {
      expect(resSinCaminos.errores).toHaveLength(1);
      expect(resSinCaminos.errores[0]).toContain('2 caminos');
    }
  });

  it('devuelve copias independientes al consultar escenarios desde obtenerEscenarioRedPorId', () => {
    const copiaA = obtenerEscenarioRedPorId('preset1-inicial');
    const copiaB = obtenerEscenarioRedPorId('preset1-inicial');

    expect(copiaA).toEqual(copiaB);
    expect(copiaA).not.toBe(copiaB);
    expect(copiaA.red).not.toBe(copiaB.red);
    expect(copiaA.red.nodos).not.toBe(copiaB.red.nodos);
    expect(copiaA.red.rutas).not.toBe(copiaB.red.rutas);
    expect(copiaA.red.nodos[0]).not.toBe(copiaB.red.nodos[0]);
    expect(copiaA.red.rutas[0]).not.toBe(copiaB.red.rutas[0]);

    (copiaA.red.nodos[0] as { x: number }).x = 9999;
    expect(obtenerEscenarioRedPorId('preset1-inicial').red.nodos[0].x).toBe(75);
    expect(ESCENARIOS_RED[1].red.nodos[0].x).toBe(75);
  });
});
