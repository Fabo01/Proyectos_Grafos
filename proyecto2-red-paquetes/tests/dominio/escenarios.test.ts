import { describe, expect, it } from 'vitest';
import {
  ESCENARIOS_RED,
  obtenerEscenarioRedPorId,
} from '../../src/datos/escenarios';
import { ejecutarSimulacionFlujo } from '../../src/dominio/simulador';

describe('Escenarios predefinidos de Proyecto 2 — verificación matemática completa', () => {
  it('ejecuta y verifica todoValido en los 5 escenarios con ambos algoritmos', () => {
    expect(ESCENARIOS_RED).toHaveLength(5);

    for (const escenario of ESCENARIOS_RED) {
      const simBfs = ejecutarSimulacionFlujo(escenario.red, 'edmonds-karp');
      const simDfs = ejecutarSimulacionFlujo(
        escenario.red,
        'ford-fulkerson-dfs'
      );

      expect(simBfs.verificacion.todoValido).toBe(true);
      expect(simDfs.verificacion.todoValido).toBe(true);
      expect(simBfs.flujo.valorFlujoMaximo).toBe(
        simDfs.flujo.valorFlujoMaximo
      );
      expect(simBfs.flujo.valorFlujoMaximo).toBe(
        simBfs.flujo.corteMinimo.capacidadCorte
      );
    }
  });

  it('Preset 0 (preset0-figura1): flujo máximo 14, corte {(O,A), (O,B)} y 3 iteraciones BFS', () => {
    const escenario = obtenerEscenarioRedPorId('preset0-figura1');
    const sim = ejecutarSimulacionFlujo(escenario.red, 'edmonds-karp');

    expect(sim.flujo.valorFlujoMaximo).toBe(14);
    expect(sim.flujo.pasosAumento).toHaveLength(3);
    expect(sim.flujo.corteMinimo.conjuntoS).toEqual(['O']);
    expect(sim.flujo.corteMinimo.conjuntoT).toEqual(['A', 'B', 'C', 'D', 'T']);
    expect(sim.flujo.corteMinimo.rutasCorte.map((r) => r.id)).toEqual([
      'r1',
      'r2',
    ]);
    expect(sim.flujo.corteMinimo.capacidadCorte).toBe(14);
    expect(sim.verificacion.todoValido).toBe(true);
  });

  it('Preset 1 (preset1-inicial): flujo máximo 16, corte de capacidad 16 y arco inverso C7 -> C5 en rutasInversasTS', () => {
    const escenario = obtenerEscenarioRedPorId('preset1-inicial');
    const sim = ejecutarSimulacionFlujo(escenario.red, 'edmonds-karp');

    expect(sim.flujo.valorFlujoMaximo).toBe(16);
    expect(sim.flujo.pasosAumento).toHaveLength(5);
    expect(sim.flujo.corteMinimo.conjuntoS).toEqual([
      's',
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
    ]);
    expect(sim.flujo.corteMinimo.conjuntoT).toEqual(['C6', 'C7', 'C8', 't']);
    expect(sim.flujo.corteMinimo.rutasCorte.map((r) => r.id)).toEqual([
      'r8',
      'r9',
      'r10',
      'r11',
    ]);
    expect(sim.flujo.corteMinimo.rutasInversasTS.map((r) => r.id)).toEqual([
      'r12',
    ]);
    expect(sim.flujo.corteMinimo.capacidadCorte).toBe(16);
    expect(sim.verificacion.todoValido).toBe(true);
  });

  it('Preset 2 (preset2-disrupcion): flujo máximo cae a 12 (-4 respecto a inicial) con r10 desactivada', () => {
    const inicial = obtenerEscenarioRedPorId('preset1-inicial');
    const disrupcion = obtenerEscenarioRedPorId('preset2-disrupcion');

    const simInicial = ejecutarSimulacionFlujo(inicial.red, 'edmonds-karp');
    const simDisrupcion = ejecutarSimulacionFlujo(
      disrupcion.red,
      'edmonds-karp'
    );

    expect(simDisrupcion.flujo.valorFlujoMaximo).toBe(12);
    expect(
      simDisrupcion.flujo.valorFlujoMaximo - simInicial.flujo.valorFlujoMaximo
    ).toBe(-4);
    expect(simDisrupcion.flujo.pasosAumento).toHaveLength(3);
    expect(simDisrupcion.flujo.corteMinimo.conjuntoS).toEqual([
      's',
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
    ]);
    expect(simDisrupcion.flujo.corteMinimo.conjuntoT).toEqual([
      'C6',
      'C7',
      'C8',
      't',
    ]);
    expect(
      simDisrupcion.flujo.corteMinimo.rutasCorte.map((r) => r.id)
    ).toEqual(['r8', 'r9', 'r11']);
    expect(simDisrupcion.flujo.corteMinimo.capacidadCorte).toBe(12);
    expect(
      simDisrupcion.flujo.flujosPorRuta.find((f) => f.rutaId === 'r10')
    ).toEqual({
      rutaId: 'r10',
      origen: 'C4',
      destino: 'C7',
      capacidad: 4,
      flujo: 0,
      activa: false,
      saturada: false,
    });
    expect(simDisrupcion.verificacion.todoValido).toBe(true);
  });

  it('Preset 3 (preset3-expansion): flujo máximo 21 (+5), cuello desplazado a S={s}, BFS=5 vs DFS=6 iteraciones', () => {
    const inicial = obtenerEscenarioRedPorId('preset1-inicial');
    const expansion = obtenerEscenarioRedPorId('preset3-expansion');

    const simInicial = ejecutarSimulacionFlujo(inicial.red, 'edmonds-karp');
    const simBfs = ejecutarSimulacionFlujo(expansion.red, 'edmonds-karp');
    const simDfs = ejecutarSimulacionFlujo(
      expansion.red,
      'ford-fulkerson-dfs'
    );

    expect(simBfs.flujo.valorFlujoMaximo).toBe(21);
    expect(simDfs.flujo.valorFlujoMaximo).toBe(21);
    expect(
      simBfs.flujo.valorFlujoMaximo - simInicial.flujo.valorFlujoMaximo
    ).toBe(5);
    expect(simBfs.flujo.pasosAumento).toHaveLength(5);
    expect(simDfs.flujo.pasosAumento).toHaveLength(6);
    expect(simBfs.flujo.corteMinimo.conjuntoS).toEqual(['s']);
    expect(simBfs.flujo.corteMinimo.conjuntoT).toEqual([
      'C1',
      'C2',
      'C3',
      'C4',
      'C5',
      'C6',
      'C7',
      'C8',
      't',
    ]);
    expect(simBfs.flujo.corteMinimo.rutasCorte.map((r) => r.id)).toEqual([
      'r1',
      'r2',
    ]);
    expect(simBfs.flujo.corteMinimo.capacidadCorte).toBe(21);
    expect(simBfs.verificacion.todoValido).toBe(true);
    expect(simDfs.verificacion.todoValido).toBe(true);
  });

  it('Preset 4 (preset4-manual): flujo máximo 9, S={s,A,B}, T={C,t} y traza exacta de 4 pasos BFS', () => {
    const manual = obtenerEscenarioRedPorId('preset4-manual');
    const sim = ejecutarSimulacionFlujo(manual.red, 'edmonds-karp');

    expect(sim.flujo.valorFlujoMaximo).toBe(9);
    expect(sim.flujo.pasosAumento).toEqual([
      {
        iteracion: 1,
        caminoNodos: ['s', 'B', 't'],
        cuelloBotella: 3,
        flujoAcumulado: 3,
      },
      {
        iteracion: 2,
        caminoNodos: ['s', 'A', 'C', 't'],
        cuelloBotella: 3,
        flujoAcumulado: 6,
      },
      {
        iteracion: 3,
        caminoNodos: ['s', 'B', 'C', 't'],
        cuelloBotella: 2,
        flujoAcumulado: 8,
      },
      {
        iteracion: 4,
        caminoNodos: ['s', 'A', 'B', 'C', 't'],
        cuelloBotella: 1,
        flujoAcumulado: 9,
      },
    ]);
    expect(sim.flujo.corteMinimo.conjuntoS).toEqual(['s', 'A', 'B']);
    expect(sim.flujo.corteMinimo.conjuntoT).toEqual(['C', 't']);
    expect(sim.flujo.corteMinimo.rutasCorte.map((r) => r.id)).toEqual([
      'r4',
      'r5',
      'r6',
    ]);
    expect(sim.flujo.corteMinimo.capacidadCorte).toBe(9);
    expect(sim.verificacion.todoValido).toBe(true);
  });
});
