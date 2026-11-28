import { describe, expect, it } from 'vitest';
import { ESCENARIOS_RED } from '../../src/datos/escenarios';
import { resolverEdmondsKarp } from '../../src/dominio/edmondsKarp';
import { resolverFordFulkersonDfs } from '../../src/dominio/fordFulkersonDfs';
import {
  aplicarAumentoEnResidual,
  construirGrafoResidual,
  extraerAristasResidualesActivas,
  obtenerCapacidadResidual,
} from '../../src/dominio/grafoResidual';
import {
  ejecutarSimulacionFlujo,
  obtenerResolvedorPorEstrategia,
} from '../../src/dominio/simulador';
import type {
  NodoLogistico,
  RedDistribucion,
  RutaTransporte,
} from '../../src/dominio/tipos';

function crearNodos(ids: readonly string[]): NodoLogistico[] {
  return ids.map((id, indice) => ({
    id,
    etiqueta: `Nodo ${id}`,
    descripcion: `Nodo de prueba ${id}`,
    x: 80 + indice * 70,
    y: 160,
  }));
}

function crearRuta(
  id: string,
  origen: string,
  destino: string,
  capacidad: number,
  activa = true
): RutaTransporte {
  return { id, origen, destino, capacidad, activa };
}

describe('Motor de flujo máximo (Edmonds-Karp BFS vs Ford-Fulkerson DFS)', () => {
  it('obtiene el mismo flujo máximo en ambos algoritmos sobre todos los escenarios', () => {
    for (const escenario of ESCENARIOS_RED) {
      const simBfs = ejecutarSimulacionFlujo(escenario.red, 'edmonds-karp');
      const simDfs = ejecutarSimulacionFlujo(
        escenario.red,
        'ford-fulkerson-dfs'
      );

      expect(simBfs.flujo.valorFlujoMaximo).toBe(
        simDfs.flujo.valorFlujoMaximo
      );
      expect(simBfs.verificacion.todoValido).toBe(true);
      expect(simDfs.verificacion.todoValido).toBe(true);
    }
  });

  it('Caso Borde #4: deriva el flujo de cada ruta desde la red residual tras cancelación por arco inverso', () => {
    const red: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'A', 'B', 'C', 'D', 't']),
      rutas: [
        crearRuta('r1', 's', 'A', 1),
        crearRuta('r2', 's', 'C', 1),
        crearRuta('r3', 'A', 'B', 1),
        crearRuta('r4', 'A', 'D', 1),
        crearRuta('r5', 'C', 'B', 1),
        crearRuta('r6', 'B', 't', 1),
        crearRuta('r7', 'D', 't', 1),
      ],
    };

    const resBfs = resolverEdmondsKarp(red);
    expect(resBfs.valorFlujoMaximo).toBe(2);
    expect(resBfs.pasosAumento[0]?.caminoNodos).toEqual(['s', 'A', 'B', 't']);
    expect(resBfs.pasosAumento[1]?.caminoNodos).toEqual([
      's',
      'C',
      'B',
      'A',
      'D',
      't',
    ]);

    // Al usar el arco inverso B -> A en la segunda iteración, r3 (A -> B) queda con flujo neto 0.
    const flujoR3 = resBfs.flujosPorRuta.find((f) => f.rutaId === 'r3');
    expect(flujoR3).toEqual({
      rutaId: 'r3',
      origen: 'A',
      destino: 'B',
      capacidad: 1,
      flujo: 0,
      activa: true,
      saturada: false,
    });

    const resDfs = resolverFordFulkersonDfs(red);
    expect(resDfs.valorFlujoMaximo).toBe(2);

    const simBfs = ejecutarSimulacionFlujo(red, 'edmonds-karp');
    const simDfs = ejecutarSimulacionFlujo(red, 'ford-fulkerson-dfs');
    expect(simBfs.verificacion.todoValido).toBe(true);
    expect(simDfs.verificacion.todoValido).toBe(true);
  });

  it('demuestra en una red diamante con desvío que BFS usa menos iteraciones que DFS', () => {
    const redDiamante: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'D', 'B', 'A', 'E', 'C', 't']),
      rutas: [
        crearRuta('r1', 's', 'D', 5),
        crearRuta('r2', 'D', 'B', 5),
        crearRuta('r3', 'B', 't', 5),
        crearRuta('r4', 's', 'A', 5),
        crearRuta('r5', 'A', 'E', 5),
        crearRuta('r6', 'E', 't', 5),
        crearRuta('r7', 'A', 'C', 1),
        crearRuta('r8', 'C', 'B', 1),
      ],
    };

    const simBfs = ejecutarSimulacionFlujo(redDiamante, 'edmonds-karp');
    const simDfs = ejecutarSimulacionFlujo(redDiamante, 'ford-fulkerson-dfs');

    expect(simBfs.flujo.valorFlujoMaximo).toBe(10);
    expect(simDfs.flujo.valorFlujoMaximo).toBe(10);
    expect(simBfs.flujo.pasosAumento.length).toBe(2);
    expect(simDfs.flujo.pasosAumento.length).toBe(4);
    expect(simBfs.flujo.pasosAumento.length).toBeLessThan(
      simDfs.flujo.pasosAumento.length
    );

    // En DFS, el flujo inicial de 1 unidad por A -> C -> B termina cancelado por el arco inverso.
    expect(
      simDfs.flujo.flujosPorRuta.find((f) => f.rutaId === 'r7')?.flujo
    ).toBe(0);
    expect(
      simDfs.flujo.flujosPorRuta.find((f) => f.rutaId === 'r8')?.flujo
    ).toBe(0);
    expect(simBfs.verificacion.todoValido).toBe(true);
    expect(simDfs.verificacion.todoValido).toBe(true);
  });

  it('Caso Borde #2: calcula el flujo neto correctamente cuando el origen s tiene arcos entrantes', () => {
    const redConEntrantesEnOrigen: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'A', 'B', 'C', 't']),
      rutas: [
        crearRuta('r1', 'A', 's', 4),
        crearRuta('r2', 's', 'B', 6),
        crearRuta('r3', 's', 'C', 5),
        crearRuta('r4', 'B', 'A', 3),
        crearRuta('r5', 'B', 't', 4),
        crearRuta('r6', 'C', 't', 5),
      ],
    };

    const simBfs = ejecutarSimulacionFlujo(
      redConEntrantesEnOrigen,
      'edmonds-karp'
    );
    const simDfs = ejecutarSimulacionFlujo(
      redConEntrantesEnOrigen,
      'ford-fulkerson-dfs'
    );

    expect(simBfs.flujo.valorFlujoMaximo).toBe(9);
    expect(simDfs.flujo.valorFlujoMaximo).toBe(9);
    expect(simBfs.verificacion.flujoNetoOrigen).toBe(9);
    expect(simBfs.verificacion.flujoNetoDestino).toBe(9);
    expect(simBfs.verificacion.todoValido).toBe(true);
    expect(simDfs.verificacion.todoValido).toBe(true);
  });

  it('Caso Borde #3: maneja limpiamente una red desconectada con flujo máximo 0', () => {
    const redDesconectada: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'A', 'B', 't']),
      rutas: [
        crearRuta('r1', 's', 'A', 7),
        crearRuta('r2', 'A', 'B', 4, false),
        crearRuta('r3', 'B', 't', 6),
      ],
    };

    const simBfs = ejecutarSimulacionFlujo(redDesconectada, 'edmonds-karp');
    const simDfs = ejecutarSimulacionFlujo(
      redDesconectada,
      'ford-fulkerson-dfs'
    );

    for (const sim of [simBfs, simDfs]) {
      expect(sim.flujo.valorFlujoMaximo).toBe(0);
      expect(sim.flujo.pasosAumento).toHaveLength(0);
      expect(sim.flujo.corteMinimo.capacidadCorte).toBe(0);
      expect(sim.flujo.corteMinimo.conjuntoS).toEqual(['s', 'A']);
      expect(sim.flujo.corteMinimo.conjuntoT).toEqual(['B', 't']);
      expect(sim.flujo.flujosPorRuta.every((item) => item.flujo === 0)).toBe(
        true
      );
      expect(sim.verificacion.todoValido).toBe(true);
    }
  });

  it('opera correctamente las utilidades del grafo residual y la fachada del simulador', () => {
    const red: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'A', 't']),
      rutas: [
        crearRuta('r1', 's', 'A', 5),
        crearRuta('r2', 'A', 't', 3),
        crearRuta('r3', 's', 't', 4, false),
      ],
    };

    const grafo = construirGrafoResidual(red);
    expect(obtenerCapacidadResidual(grafo, 's', 'A')).toBe(5);
    expect(obtenerCapacidadResidual(grafo, 'A', 's')).toBe(0);
    expect(obtenerCapacidadResidual(grafo, 's', 't')).toBe(0);

    aplicarAumentoEnResidual(grafo, ['s', 'A', 't'], 3);
    expect(obtenerCapacidadResidual(grafo, 's', 'A')).toBe(2);
    expect(obtenerCapacidadResidual(grafo, 'A', 's')).toBe(3);
    expect(obtenerCapacidadResidual(grafo, 'A', 't')).toBe(0);
    expect(obtenerCapacidadResidual(grafo, 't', 'A')).toBe(3);

    const aristasResiduales = extraerAristasResidualesActivas(grafo, red);
    expect(aristasResiduales).toContainEqual({
      origen: 's',
      destino: 'A',
      capacidadResidual: 2,
      esInversa: false,
    });
    expect(aristasResiduales).toContainEqual({
      origen: 'A',
      destino: 's',
      capacidadResidual: 3,
      esInversa: true,
    });

    expect(obtenerResolvedorPorEstrategia('edmonds-karp').id).toBe(
      'edmonds-karp'
    );
    expect(obtenerResolvedorPorEstrategia('ford-fulkerson-dfs').id).toBe(
      'ford-fulkerson-dfs'
    );
    expect(ejecutarSimulacionFlujo(red).flujo.estrategia).toBe('edmonds-karp');
  });
});
