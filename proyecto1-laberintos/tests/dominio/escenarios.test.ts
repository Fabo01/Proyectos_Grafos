import { describe, expect, it } from 'vitest';
import {
  ESCENARIOS_LABERINTO,
  obtenerEscenarioLaberintoPorId,
} from '../../src/datos/escenarios';
import { analizarLaberinto } from '../../src/dominio/analizarLaberinto';
import { calcularCaminosDisjuntosVoraz } from '../../src/dominio/caminosVoraces';
import {
  validarInvariantesEstructura,
  validarLaberintoInicial,
} from '../../src/dominio/validadores';

describe('Escenarios predefinidos de Proyecto 1 — verificación matemática completa', () => {
  it('verifica invariantes, análisis completo y todoValido === true en los 5 presets', () => {
    expect(ESCENARIOS_LABERINTO).toHaveLength(5);

    for (const escenario of ESCENARIOS_LABERINTO) {
      expect(validarInvariantesEstructura(escenario.laberinto)).toEqual({
        valido: true,
      });
      if (escenario.exigeRestriccionesIniciales) {
        expect(validarLaberintoInicial(escenario.laberinto)).toEqual({
          valido: true,
        });
      }

      const analisis = analizarLaberinto(escenario.laberinto);
      expect(analisis.verificacion.todoValido).toBe(true);
      expect(analisis.verificacion.errores).toEqual([]);
      expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(
        analisis.corteMinimo.cardinalidad
      );
    }
  });

  it('Preset 0 (preset0-figura1): grilla 3x3 con d_G = 4, k* = 2 y |C| = 2', () => {
    const escenario = obtenerEscenarioLaberintoPorId('preset0-figura1');
    expect(escenario.laberinto.espacios).toHaveLength(9);
    expect(escenario.laberinto.pasillos).toHaveLength(12);

    const analisis = analizarLaberinto(escenario.laberinto);
    expect(analisis.caminoMinimo.existe).toBe(true);
    if (analisis.caminoMinimo.existe) {
      expect(analisis.caminoMinimo.longitud).toBe(4);
    }
    expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(2);
    expect(analisis.corteMinimo.cardinalidad).toBe(2);
    expect(analisis.verificacion.todoValido).toBe(true);
  });

  it('Preset 1 (preset1-inicial): d_G = 3 (s->P1->P6->t), voraz = 1, k* = 2 y C = {(s,P1), (P6,t)}', () => {
    const escenario = obtenerEscenarioLaberintoPorId('preset1-inicial');
    expect(escenario.laberinto.espacios).toHaveLength(10);
    expect(
      escenario.laberinto.pasillos.filter((p) => p.activo)
    ).toHaveLength(16);

    const voraz = calcularCaminosDisjuntosVoraz(escenario.laberinto);
    expect(voraz).toHaveLength(1);
    expect(voraz[0].nodos).toEqual(['s', 'P1', 'P6', 't']);

    const analisis = analizarLaberinto(escenario.laberinto);
    expect(analisis.caminoMinimo).toEqual({
      existe: true,
      longitud: 3,
      nodos: ['s', 'P1', 'P6', 't'],
      pasilloIds: ['a1', 'a10', 'a9'],
    });
    expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(2);
    expect(analisis.caminosDisjuntos.caminos).toHaveLength(2);
    expect(analisis.corteMinimo.cardinalidad).toBe(2);
    expect(
      analisis.corteMinimo.pasillosCorte.map(
        (p) => `${p.origen}->${p.destino}`
      ).sort()
    ).toEqual(['P6->t', 's->P1']);
    expect(analisis.verificacion.todoValido).toBe(true);
  });

  it('Preset 2 (preset2-bloqueo): bloqueo de a9 (P6->t) eleva d_G a 4, reduce k* a 1 y C = {(s,P1)}', () => {
    const escenario = obtenerEscenarioLaberintoPorId('preset2-bloqueo');
    const pasilloBloqueado = escenario.laberinto.pasillos.find(
      (p) => p.id === 'a9'
    );
    expect(pasilloBloqueado?.activo).toBe(false);

    const analisis = analizarLaberinto(escenario.laberinto);
    expect(analisis.caminoMinimo).toEqual({
      existe: true,
      longitud: 4,
      nodos: ['s', 'P1', 'P4', 'P7', 't'],
      pasilloIds: ['a1', 'a4', 'a5', 'a6'],
    });
    expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(1);
    expect(analisis.caminosDisjuntos.caminos).toHaveLength(1);
    expect(analisis.corteMinimo.cardinalidad).toBe(1);
    expect(analisis.corteMinimo.pasillosCorte.map((p) => p.id)).toEqual(['a1']);
    expect(analisis.verificacion.todoValido).toBe(true);
  });

  it('Preset 3 (preset3-expansion): pasillo a17 (P8->t) deja d_G = 3, voraz = 2, k* = 3 y C = {(s,P1),(s,P2),(s,P3)}', () => {
    const escenario = obtenerEscenarioLaberintoPorId('preset3-expansion');
    const pasilloAgregado = escenario.laberinto.pasillos.find(
      (p) => p.id === 'a17'
    );
    expect(pasilloAgregado).toEqual({
      id: 'a17',
      origen: 'P8',
      destino: 't',
      activo: true,
      agregadoPorUsuario: true,
    });

    const voraz = calcularCaminosDisjuntosVoraz(escenario.laberinto);
    expect(voraz).toHaveLength(2);

    const analisis = analizarLaberinto(escenario.laberinto);
    expect(analisis.caminoMinimo.existe).toBe(true);
    if (analisis.caminoMinimo.existe) {
      expect(analisis.caminoMinimo.longitud).toBe(3);
    }
    expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(3);
    expect(analisis.caminosDisjuntos.caminos).toHaveLength(3);
    expect(analisis.corteMinimo.cardinalidad).toBe(3);
    expect(
      analisis.corteMinimo.pasillosCorte.map((p) => p.id).sort()
    ).toEqual(['a1', 'a2', 'a3']);
    expect(analisis.verificacion.todoValido).toBe(true);
  });

  it('Preset 4 (preset4-manual): laberinto compacto de 5 espacios con d_G = 2 (s->P2->t), k* = 2 y |C| = 2', () => {
    const escenario = obtenerEscenarioLaberintoPorId('preset4-manual');
    expect(escenario.laberinto.espacios).toHaveLength(5);
    expect(escenario.laberinto.pasillos).toHaveLength(7);

    const analisis = analizarLaberinto(escenario.laberinto);
    expect(analisis.caminoMinimo).toEqual({
      existe: true,
      longitud: 2,
      nodos: ['s', 'P2', 't'],
      pasilloIds: ['a2', 'a6'],
    });
    expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(2);
    expect(analisis.caminosDisjuntos.caminos).toHaveLength(2);
    expect(analisis.corteMinimo.cardinalidad).toBe(2);
    expect(
      analisis.corteMinimo.pasillosCorte.map(
        (p) => `${p.origen}->${p.destino}`
      ).sort()
    ).toEqual(['s->P1', 's->P2']);
    expect(analisis.verificacion.todoValido).toBe(true);
  });
});
