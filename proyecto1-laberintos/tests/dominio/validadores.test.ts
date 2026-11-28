import { describe, expect, it } from 'vitest';
import {
  ESCENARIOS_LABERINTO,
  obtenerEscenarioLaberintoPorId,
} from '../../src/datos/escenarios';
import type {
  EspacioLaberinto,
  Laberinto,
  PasilloDirigido,
} from '../../src/dominio/tipos';
import {
  validarInvariantesEstructura,
  validarLaberintoInicial,
  validarNuevoPasillo,
  validarSeleccionExtremos,
} from '../../src/dominio/validadores';

function crearEspacios(ids: readonly string[]): EspacioLaberinto[] {
  return ids.map((id, indice) => ({
    id,
    etiqueta: `Espacio ${id}`,
    descripcion: `Espacio de prueba ${id}`,
    x: 100 + indice * 60,
    y: 200,
  }));
}

function crearPasillo(
  id: string,
  origen: string,
  destino: string,
  activo = true
): PasilloDirigido {
  return {
    id,
    origen,
    destino,
    activo,
  };
}

function crearLaberintoBasePequeno(): Laberinto {
  return {
    entradaId: 's',
    salidaId: 't',
    espacios: crearEspacios(['s', 'A', 'B', 't']),
    pasillos: [
      crearPasillo('a1', 's', 'A', true),
      crearPasillo('a2', 'A', 't', true),
      crearPasillo('a3', 's', 'B', false),
    ],
  };
}

function crearLaberintoConTamano(
  cantidadEspacios: number,
  paresPasillos: readonly (readonly [string, string])[]
): Laberinto {
  const ids = ['s'];
  for (let i = 1; i <= cantidadEspacios - 2; i += 1) {
    ids.push(`P${i}`);
  }
  ids.push('t');

  return {
    entradaId: 's',
    salidaId: 't',
    espacios: crearEspacios(ids),
    pasillos: paresPasillos.map(([origen, destino], indice) =>
      crearPasillo(`a${indice + 1}`, origen, destino, true)
    ),
  };
}

describe('validarSeleccionExtremos', () => {
  it('aprueba entrada y salida distintas que existen en el laberinto', () => {
    const laberinto = crearLaberintoBasePequeno();
    expect(validarSeleccionExtremos(laberinto, 's', 't')).toEqual({
      valido: true,
    });
    expect(validarSeleccionExtremos(laberinto, 'A', 'B')).toEqual({
      valido: true,
    });
  });

  it('rechaza cuando la entrada y la salida coinciden', () => {
    const laberinto = crearLaberintoBasePequeno();
    const resultado = validarSeleccionExtremos(laberinto, 's', 's');
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('distintos'))).toBe(true);
    }
  });

  it('rechaza cuando la entrada, la salida o ambos espacios no existen', () => {
    const laberinto = crearLaberintoBasePequeno();

    const sinEntrada = validarSeleccionExtremos(laberinto, 'Z', 't');
    expect(sinEntrada.valido).toBe(false);

    const sinSalida = validarSeleccionExtremos(laberinto, 's', 'Z');
    expect(sinSalida.valido).toBe(false);

    const sinAmbos = validarSeleccionExtremos(laberinto, 'X', 'Y');
    expect(sinAmbos.valido).toBe(false);
    if (!sinAmbos.valido) {
      expect(sinAmbos.errores).toHaveLength(2);
    }
  });
});

describe('validarNuevoPasillo', () => {
  it('acepta un pasillo nuevo válido entre espacios existentes sin repetición ni reciprocidad', () => {
    const laberinto = crearLaberintoBasePequeno();
    expect(validarNuevoPasillo(laberinto, 'B', 't')).toEqual({ valido: true });
    expect(validarNuevoPasillo(laberinto, 'A', 'B')).toEqual({ valido: true });
    expect(validarNuevoPasillo(laberinto, 'B', 'A')).toEqual({ valido: true });
  });

  it('rechaza lazos donde el origen y el destino coinciden', () => {
    const laberinto = crearLaberintoBasePequeno();
    const resultado = validarNuevoPasillo(laberinto, 'A', 'A');
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('lazos'))).toBe(true);
    }
  });

  it('rechaza un pasillo repetido cuando ya existe activo en el mismo sentido', () => {
    const laberinto = crearLaberintoBasePequeno();
    const resultado = validarNuevoPasillo(laberinto, 's', 'A');
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('activo'))).toBe(true);
    }
  });

  it('rechaza un pasillo repetido aunque el existente esté bloqueado', () => {
    const laberinto = crearLaberintoBasePequeno();
    const resultado = validarNuevoPasillo(laberinto, 's', 'B');
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('bloqueado'))).toBe(
        true
      );
    }
  });

  it('rechaza un pasillo recíproco contra un pasillo activo existente', () => {
    const laberinto = crearLaberintoBasePequeno();
    const resultado = validarNuevoPasillo(laberinto, 'A', 's');
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.errores.some((e) => e.includes('recíproco'))).toBe(
        true
      );
    }
  });

  it('Caso Borde #4: rechaza un pasillo recíproco contra un pasillo bloqueado (activo: false)', () => {
    const laberinto = crearLaberintoBasePequeno();
    const resSintetico = validarNuevoPasillo(laberinto, 'B', 's');
    expect(resSintetico.valido).toBe(false);
    if (!resSintetico.valido) {
      expect(
        resSintetico.errores.some(
          (e) => e.includes('recíproco') && e.includes('bloqueado')
        )
      ).toBe(true);
    }

    const escenarioBloqueo = obtenerEscenarioLaberintoPorId('preset2-bloqueo');
    const resPreset = validarNuevoPasillo(escenarioBloqueo.laberinto, 't', 'P6');
    expect(resPreset.valido).toBe(false);
    if (!resPreset.valido) {
      expect(
        resPreset.errores.some(
          (e) => e.includes('recíproco') && e.includes('bloqueado')
        )
      ).toBe(true);
    }
  });

  it('rechaza pasillos que referencian espacios inexistentes', () => {
    const laberinto = crearLaberintoBasePequeno();
    expect(validarNuevoPasillo(laberinto, 'NO_EXISTE', 't').valido).toBe(false);
    expect(validarNuevoPasillo(laberinto, 's', 'NO_EXISTE').valido).toBe(false);
  });
});

describe('validarInvariantesEstructura', () => {
  it('valida los 5 presets oficiales de ESCENARIOS_LABERINTO en orden', () => {
    expect(ESCENARIOS_LABERINTO.map((e) => e.id)).toEqual([
      'preset0-figura1',
      'preset1-inicial',
      'preset2-bloqueo',
      'preset3-expansion',
      'preset4-manual',
    ]);

    for (const escenario of ESCENARIOS_LABERINTO) {
      expect(validarInvariantesEstructura(escenario.laberinto)).toEqual({
        valido: true,
      });
    }
  });

  it('rechaza espacios duplicados o con identificador vacío', () => {
    const labDuplicado: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', 'A', 'A', 't']),
      pasillos: [
        crearPasillo('a1', 's', 'A'),
        crearPasillo('a2', 'A', 't'),
      ],
    };
    const resDuplicado = validarInvariantesEstructura(labDuplicado);
    expect(resDuplicado.valido).toBe(false);
    if (!resDuplicado.valido) {
      expect(resDuplicado.errores.some((e) => e.includes('duplicado'))).toBe(
        true
      );
    }

    const labVacio: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', '   ', 't']),
      pasillos: [crearPasillo('a1', 's', 't')],
    };
    expect(validarInvariantesEstructura(labVacio).valido).toBe(false);
  });

  it('rechaza lazos, arcos repetidos, arcos recíprocos (activos o bloqueados), nodos inexistentes y extremos inválidos', () => {
    const labConLazo: Laberinto = {
      ...crearLaberintoBasePequeno(),
      pasillos: [
        crearPasillo('a1', 's', 'A', true),
        crearPasillo('a2', 'A', 'A', true),
        crearPasillo('a3', 'A', 't', true),
      ],
    };
    expect(validarInvariantesEstructura(labConLazo).valido).toBe(false);

    const labRepetido: Laberinto = {
      ...crearLaberintoBasePequeno(),
      pasillos: [
        crearPasillo('a1', 's', 'A', true),
        crearPasillo('a2', 's', 'A', false),
        crearPasillo('a3', 'A', 't', true),
      ],
    };
    expect(validarInvariantesEstructura(labRepetido).valido).toBe(false);

    const labReciprocoBloqueado: Laberinto = {
      ...crearLaberintoBasePequeno(),
      pasillos: [
        crearPasillo('a1', 's', 'A', true),
        crearPasillo('a2', 'A', 's', false),
        crearPasillo('a3', 'A', 't', true),
      ],
    };
    const resReciproco = validarInvariantesEstructura(labReciprocoBloqueado);
    expect(resReciproco.valido).toBe(false);
    if (!resReciproco.valido) {
      expect(resReciproco.errores.some((e) => e.includes('recíproco'))).toBe(
        true
      );
    }

    const labNodoDesconocido: Laberinto = {
      ...crearLaberintoBasePequeno(),
      pasillos: [
        crearPasillo('a1', 's', 'FANTASMA', true),
        crearPasillo('a2', 'A', 't', true),
      ],
    };
    expect(validarInvariantesEstructura(labNodoDesconocido).valido).toBe(false);

    const labExtremosIguales: Laberinto = {
      ...crearLaberintoBasePequeno(),
      entradaId: 's',
      salidaId: 's',
    };
    expect(validarInvariantesEstructura(labExtremosIguales).valido).toBe(false);
  });
});

describe('validarLaberintoInicial', () => {
  it('aprueba preset1-inicial pese a la trampa anti-greedy y también preset3-expansion', () => {
    const inicial = obtenerEscenarioLaberintoPorId('preset1-inicial');
    expect(validarLaberintoInicial(inicial.laberinto)).toEqual({
      valido: true,
    });

    const expansion = obtenerEscenarioLaberintoPorId('preset3-expansion');
    expect(validarLaberintoInicial(expansion.laberinto)).toEqual({
      valido: true,
    });
  });

  it('aprueba laberintos válidos en los límites de 10 y 12 espacios y 14 y 20 pasillos activos', () => {
    const lab10Espacios14Pasillos = crearLaberintoConTamano(10, [
      ['s', 'P1'],
      ['s', 'P2'],
      ['P1', 'P3'],
      ['P1', 'P4'],
      ['P2', 'P4'],
      ['P2', 'P5'],
      ['P3', 'P6'],
      ['P4', 'P6'],
      ['P4', 'P7'],
      ['P5', 'P7'],
      ['P5', 'P8'],
      ['P6', 't'],
      ['P7', 't'],
      ['P8', 't'],
    ]);
    expect(validarLaberintoInicial(lab10Espacios14Pasillos)).toEqual({
      valido: true,
    });

    const lab12Espacios14Pasillos = crearLaberintoConTamano(12, [
      ['s', 'P1'],
      ['s', 'P2'],
      ['P1', 'P3'],
      ['P3', 'P5'],
      ['P5', 'P7'],
      ['P7', 'P9'],
      ['P9', 't'],
      ['P2', 'P4'],
      ['P4', 'P6'],
      ['P6', 'P8'],
      ['P8', 'P10'],
      ['P10', 't'],
      ['P1', 'P4'],
      ['P5', 'P8'],
    ]);
    expect(validarLaberintoInicial(lab12Espacios14Pasillos)).toEqual({
      valido: true,
    });

    const inicial = obtenerEscenarioLaberintoPorId('preset1-inicial');
    const lab20Pasillos: Laberinto = {
      ...inicial.laberinto,
      pasillos: [
        ...inicial.laberinto.pasillos,
        crearPasillo('a17', 'P8', 't', true),
        crearPasillo('a18', 'P2', 'P8', true),
        crearPasillo('a19', 'P1', 'P7', true),
        crearPasillo('a20', 'P5', 't', true),
      ],
    };
    expect(validarLaberintoInicial(lab20Pasillos)).toEqual({ valido: true });
  });

  it('rechaza laberintos con menos de 10 o más de 12 espacios', () => {
    expect(
      validarLaberintoInicial(
        obtenerEscenarioLaberintoPorId('preset0-figura1').laberinto
      ).valido
    ).toBe(false);
    expect(
      validarLaberintoInicial(
        obtenerEscenarioLaberintoPorId('preset4-manual').laberinto
      ).valido
    ).toBe(false);

    const lab9Espacios = crearLaberintoConTamano(9, [
      ['s', 'P1'],
      ['s', 'P2'],
      ['P1', 'P3'],
      ['P1', 'P4'],
      ['P2', 'P4'],
      ['P2', 'P5'],
      ['P3', 'P6'],
      ['P4', 'P6'],
      ['P4', 'P7'],
      ['P5', 'P7'],
      ['P5', 't'],
      ['P6', 't'],
      ['P7', 't'],
      ['P3', 'P7'],
    ]);
    expect(validarInvariantesEstructura(lab9Espacios)).toEqual({
      valido: true,
    });
    const res9 = validarLaberintoInicial(lab9Espacios);
    expect(res9.valido).toBe(false);
    if (!res9.valido) {
      expect(res9.errores).toHaveLength(1);
      expect(res9.errores[0]).toContain('10 y 12');
    }

    const lab13Espacios = crearLaberintoConTamano(13, [
      ['s', 'P1'],
      ['s', 'P2'],
      ['P1', 'P3'],
      ['P3', 'P5'],
      ['P5', 'P7'],
      ['P7', 'P9'],
      ['P9', 't'],
      ['P2', 'P4'],
      ['P4', 'P6'],
      ['P6', 'P8'],
      ['P8', 'P10'],
      ['P10', 'P11'],
      ['P11', 't'],
      ['P1', 'P4'],
    ]);
    expect(validarInvariantesEstructura(lab13Espacios)).toEqual({
      valido: true,
    });
    const res13 = validarLaberintoInicial(lab13Espacios);
    expect(res13.valido).toBe(false);
    if (!res13.valido) {
      expect(res13.errores).toHaveLength(1);
      expect(res13.errores[0]).toContain('10 y 12');
    }
  });

  it('rechaza laberintos con menos de 14 o más de 20 pasillos activos', () => {
    const inicial = obtenerEscenarioLaberintoPorId('preset1-inicial');
    const bloqueados = new Set(['a14', 'a15', 'a16']);
    const lab13Activos: Laberinto = {
      ...inicial.laberinto,
      pasillos: inicial.laberinto.pasillos.map((p) =>
        bloqueados.has(p.id) ? { ...p, activo: false } : p
      ),
    };
    expect(validarInvariantesEstructura(lab13Activos)).toEqual({
      valido: true,
    });
    const res13 = validarLaberintoInicial(lab13Activos);
    expect(res13.valido).toBe(false);
    if (!res13.valido) {
      expect(res13.errores).toHaveLength(1);
      expect(res13.errores[0]).toContain('13');
    }

    const lab21Activos: Laberinto = {
      ...inicial.laberinto,
      pasillos: [
        ...inicial.laberinto.pasillos,
        crearPasillo('a17', 'P8', 't', true),
        crearPasillo('a18', 'P2', 'P8', true),
        crearPasillo('a19', 'P1', 'P7', true),
        crearPasillo('a20', 'P5', 't', true),
        crearPasillo('a21', 'P2', 'P6', true),
      ],
    };
    expect(validarInvariantesEstructura(lab21Activos)).toEqual({
      valido: true,
    });
    const res21 = validarLaberintoInicial(lab21Activos);
    expect(res21.valido).toBe(false);
    if (!res21.valido) {
      expect(res21.errores).toHaveLength(1);
      expect(res21.errores[0]).toContain('21');
    }
  });

  it('rechaza laberintos con al menos un vértice aislado sobre pasillos activos', () => {
    const labConAislado: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios([
        's',
        'P1',
        'P2',
        'P3',
        'P4',
        'P5',
        'P6',
        'P7',
        'P8',
        't',
      ]),
      pasillos: [
        crearPasillo('a1', 's', 'P1'),
        crearPasillo('a2', 's', 'P2'),
        crearPasillo('a3', 'P1', 'P3'),
        crearPasillo('a4', 'P1', 'P4'),
        crearPasillo('a5', 'P2', 'P4'),
        crearPasillo('a6', 'P2', 'P5'),
        crearPasillo('a7', 'P3', 'P6'),
        crearPasillo('a8', 'P4', 'P6'),
        crearPasillo('a9', 'P4', 'P7'),
        crearPasillo('a10', 'P5', 'P7'),
        crearPasillo('a11', 'P5', 't'),
        crearPasillo('a12', 'P6', 't'),
        crearPasillo('a13', 'P7', 't'),
        crearPasillo('a14', 'P3', 'P7'),
        crearPasillo('a15', 'P8', 't', false),
      ],
    };
    expect(validarInvariantesEstructura(labConAislado)).toEqual({
      valido: true,
    });
    const res = validarLaberintoInicial(labConAislado);
    expect(res.valido).toBe(false);
    if (!res.valido) {
      expect(res.errores).toHaveLength(1);
      expect(res.errores[0]).toContain('P8');
      expect(res.errores[0]).toContain('aislado');
    }
  });

  it('rechaza laberintos con solo 1 camino arista-disjunto de s a t', () => {
    const bloqueo = obtenerEscenarioLaberintoPorId('preset2-bloqueo');
    const resBloqueo = validarLaberintoInicial(bloqueo.laberinto);
    expect(resBloqueo.valido).toBe(false);
    if (!resBloqueo.valido) {
      expect(resBloqueo.errores).toHaveLength(1);
      expect(resBloqueo.errores[0]).toContain('2 caminos');
    }

    const labUnSoloPuente = crearLaberintoConTamano(10, [
      ['s', 'P1'],
      ['s', 'P2'],
      ['P1', 'P3'],
      ['P2', 'P3'],
      ['P3', 'P4'], // único arco puente hacia la mitad derecha
      ['P4', 'P5'],
      ['P4', 'P6'],
      ['P5', 'P7'],
      ['P6', 'P7'],
      ['P5', 'P8'],
      ['P6', 'P8'],
      ['P7', 't'],
      ['P8', 't'],
      ['P1', 'P2'],
    ]);
    expect(validarInvariantesEstructura(labUnSoloPuente)).toEqual({
      valido: true,
    });
    const resPuente = validarLaberintoInicial(labUnSoloPuente);
    expect(resPuente.valido).toBe(false);
    if (!resPuente.valido) {
      expect(resPuente.errores).toHaveLength(1);
      expect(resPuente.errores[0]).toContain('2 caminos');
    }
  });

  it('devuelve copias independientes al consultar escenarios desde obtenerEscenarioLaberintoPorId', () => {
    const copiaA = obtenerEscenarioLaberintoPorId('preset1-inicial');
    const copiaB = obtenerEscenarioLaberintoPorId('preset1-inicial');

    expect(copiaA).toEqual(copiaB);
    expect(copiaA).not.toBe(copiaB);
    expect(copiaA.laberinto).not.toBe(copiaB.laberinto);
    expect(copiaA.laberinto.espacios).not.toBe(copiaB.laberinto.espacios);
    expect(copiaA.laberinto.pasillos).not.toBe(copiaB.laberinto.pasillos);

    (copiaA.laberinto.espacios[0] as { x: number }).x = 9999;
    expect(
      obtenerEscenarioLaberintoPorId('preset1-inicial').laberinto.espacios[0].x
    ).toBe(75);
    expect(ESCENARIOS_LABERINTO[1].laberinto.espacios[0].x).toBe(75);
  });
});
