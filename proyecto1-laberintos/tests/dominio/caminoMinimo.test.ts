import { describe, expect, it } from 'vitest';
import { obtenerEscenarioLaberintoPorId } from '../../src/datos/escenarios';
import { buscarCaminoDfs } from '../../src/dominio/caminoDfs';
import {
  buscarCaminoMinimoBfs,
  resolvedorCaminoMinimoBfs,
} from '../../src/dominio/caminoMinimoBfs';
import type {
  EspacioLaberinto,
  Laberinto,
  PasilloDirigido,
} from '../../src/dominio/tipos';

function crearEspacios(ids: readonly string[]): EspacioLaberinto[] {
  return ids.map((id, indice) => ({
    id,
    etiqueta: `Espacio ${id}`,
    descripcion: `Espacio ${id}`,
    x: 80 + indice * 70,
    y: 180,
  }));
}

function crearPasillo(
  id: string,
  origen: string,
  destino: string,
  activo = true
): PasilloDirigido {
  return { id, origen, destino, activo };
}

describe('Camino mínimo mediante BFS y contraste frente a DFS', () => {
  it('expone el resolvedor estándar con nombre descriptivo en español', () => {
    expect(resolvedorCaminoMinimoBfs.nombre).toBe('Búsqueda en anchura (BFS)');
  });

  it('encuentra la distancia mínima exacta en todos los presets del estudio e ignora pasillos bloqueados', () => {
    const p0 = obtenerEscenarioLaberintoPorId('preset0-figura1').laberinto;
    const r0 = resolvedorCaminoMinimoBfs.buscar(p0);
    expect(r0.existe).toBe(true);
    if (r0.existe) {
      expect(r0.longitud).toBe(4);
      expect(r0.pasilloIds).toHaveLength(4);
      expect(r0.nodos[0]).toBe('s');
      expect(r0.nodos[r0.nodos.length - 1]).toBe('t');
    }

    const p1 = obtenerEscenarioLaberintoPorId('preset1-inicial').laberinto;
    const r1 = buscarCaminoMinimoBfs(p1);
    expect(r1).toEqual({
      existe: true,
      longitud: 3,
      nodos: ['s', 'P1', 'P6', 't'],
      pasilloIds: ['a1', 'a10', 'a9'],
    });

    const p2 = obtenerEscenarioLaberintoPorId('preset2-bloqueo').laberinto;
    const r2 = buscarCaminoMinimoBfs(p2);
    expect(r2).toEqual({
      existe: true,
      longitud: 4,
      nodos: ['s', 'P1', 'P4', 'P7', 't'],
      pasilloIds: ['a1', 'a4', 'a5', 'a6'],
    });

    const p4 = obtenerEscenarioLaberintoPorId('preset4-manual').laberinto;
    const r4 = buscarCaminoMinimoBfs(p4);
    expect(r4).toEqual({
      existe: true,
      longitud: 2,
      nodos: ['s', 'P2', 't'],
      pasilloIds: ['a2', 'a6'],
    });
  });

  it('demuestra en preset1-inicial y en un grafo dedicado que DFS no garantiza longitud mínima', () => {
    const p1 = obtenerEscenarioLaberintoPorId('preset1-inicial').laberinto;
    const bfsP1 = buscarCaminoMinimoBfs(p1);
    const dfsP1 = buscarCaminoDfs(p1);

    expect(bfsP1.existe).toBe(true);
    expect(dfsP1.existe).toBe(true);
    if (bfsP1.existe && dfsP1.existe) {
      expect(bfsP1.longitud).toBe(3);
      expect(dfsP1.longitud).toBe(4);
      expect(dfsP1.longitud).toBeGreaterThan(bfsP1.longitud);
    }

    const grafoContraste: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', 'A', 'B', 'C', 'D', 'E', 't']),
      pasillos: [
        crearPasillo('a1', 's', 'A'),
        crearPasillo('a2', 'A', 'B'),
        crearPasillo('a3', 'B', 'C'),
        crearPasillo('a4', 'C', 'D'),
        crearPasillo('a5', 'D', 't'),
        crearPasillo('a6', 's', 'E'),
        crearPasillo('a7', 'E', 't'),
      ],
    };

    const resBfs = buscarCaminoMinimoBfs(grafoContraste);
    const resDfs = buscarCaminoDfs(grafoContraste);

    expect(resBfs).toEqual({
      existe: true,
      longitud: 2,
      nodos: ['s', 'E', 't'],
      pasilloIds: ['a6', 'a7'],
    });
    expect(resDfs).toEqual({
      existe: true,
      longitud: 5,
      nodos: ['s', 'A', 'B', 'C', 'D', 't'],
      pasilloIds: ['a1', 'a2', 'a3', 'a4', 'a5'],
    });
  });

  it('Caso Borde #3: en desconexión o extremos inválidos retorna { existe: false, mensaje } sin propiedad longitud', () => {
    const labDesconectado: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', 'A', 'B', 't']),
      pasillos: [
        crearPasillo('a1', 's', 'A', true),
        crearPasillo('a2', 'A', 'B', false),
        crearPasillo('a3', 'B', 't', true),
        crearPasillo('a4', 't', 's', true), // sentido contrario no sirve
      ],
    };

    const resBfs = buscarCaminoMinimoBfs(labDesconectado);
    const resDfs = buscarCaminoDfs(labDesconectado);

    for (const resultado of [resBfs, resDfs]) {
      expect(resultado.existe).toBe(false);
      expect(Object.prototype.hasOwnProperty.call(resultado, 'longitud')).toBe(
        false
      );
      expect('longitud' in resultado).toBe(false);
      if (!resultado.existe) {
        expect(resultado.mensaje).toBe(
          'No existe un camino dirigido activo desde s hasta t.'
        );
      }
    }

    const labExtremosIguales: Laberinto = {
      ...labDesconectado,
      entradaId: 's',
      salidaId: 's',
    };
    const resIguales = buscarCaminoMinimoBfs(labExtremosIguales);
    expect(resIguales.existe).toBe(false);
    expect('longitud' in resIguales).toBe(false);
  });
});
