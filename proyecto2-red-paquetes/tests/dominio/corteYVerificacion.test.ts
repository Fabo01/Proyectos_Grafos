import { describe, expect, it } from 'vitest';
import { obtenerEscenarioRedPorId } from '../../src/datos/escenarios';
import { resolverEdmondsKarp } from '../../src/dominio/edmondsKarp';
import { ejecutarSimulacionFlujo } from '../../src/dominio/simulador';
import type {
  NodoLogistico,
  RedDistribucion,
  ResultadoFlujoMaximo,
  RutaTransporte,
} from '../../src/dominio/tipos';
import { verificarResultadoFlujo } from '../../src/dominio/verificador';

function crearNodos(ids: readonly string[]): NodoLogistico[] {
  return ids.map((id, indice) => ({
    id,
    etiqueta: `Nodo ${id}`,
    descripcion: `Nodo ${id}`,
    x: 60 + indice * 80,
    y: 180,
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

describe('Corte mínimo y verificador matemático independiente', () => {
  it('cumple el teorema flujo máximo–corte mínimo en una red con múltiples arcos inversos T -> S (Caso Borde #5)', () => {
    const red: RedDistribucion = {
      origenId: 's',
      destinoId: 't',
      nodos: crearNodos(['s', 'A', 'B', 'C', 'D', 't']),
      rutas: [
        crearRuta('r1', 's', 'A', 6),
        crearRuta('r2', 's', 'B', 5),
        crearRuta('r3', 'A', 'C', 3),
        crearRuta('r4', 'B', 'C', 4),
        crearRuta('r5', 'C', 'D', 10),
        crearRuta('r6', 'D', 'A', 9), // T -> S en el corte óptimo (sin reciprocidad)
        crearRuta('r7', 'D', 'B', 8), // T -> S en el corte óptimo (sin reciprocidad)
        crearRuta('r8', 'D', 't', 10),
      ],
    };

    const sim = ejecutarSimulacionFlujo(red, 'edmonds-karp');
    expect(sim.flujo.valorFlujoMaximo).toBe(7);
    expect(sim.flujo.corteMinimo.conjuntoS).toEqual(['s', 'A', 'B']);
    expect(sim.flujo.corteMinimo.conjuntoT).toEqual(['C', 'D', 't']);
    expect(sim.flujo.corteMinimo.rutasCorte.map((r) => r.id)).toEqual([
      'r3',
      'r4',
    ]);
    expect(sim.flujo.corteMinimo.rutasInversasTS.map((r) => r.id)).toEqual([
      'r6',
      'r7',
    ]);
    expect(sim.flujo.corteMinimo.capacidadCorte).toBe(7);
    expect(sim.verificacion.coincideFlujoYCorte).toBe(true);
    expect(sim.verificacion.todoValido).toBe(true);
  });

  it('detecta violación de capacidad por exceso, valor negativo, no entero y ruta desactivada con flujo', () => {
    const { red } = obtenerEscenarioRedPorId('preset2-disrupcion');
    const base = resolverEdmondsKarp(red);

    const conExceso: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.map((item) =>
        item.rutaId === 'r1' ? { ...item, flujo: item.capacidad + 1 } : item
      ),
    };
    const repExceso = verificarResultadoFlujo(red, conExceso);
    expect(repExceso.cumpleCapacidades).toBe(false);
    expect(repExceso.violacionesCapacidad.length).toBeGreaterThan(0);
    expect(repExceso.todoValido).toBe(false);

    const conNegativo: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.map((item) =>
        item.rutaId === 'r1' ? { ...item, flujo: -1 } : item
      ),
    };
    expect(verificarResultadoFlujo(red, conNegativo).cumpleCapacidades).toBe(
      false
    );

    const conDecimal: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.map((item) =>
        item.rutaId === 'r1' ? { ...item, flujo: 2.5 } : item
      ),
    };
    expect(verificarResultadoFlujo(red, conDecimal).cumpleCapacidades).toBe(
      false
    );

    const conInactivaConFlujo: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.map((item) =>
        item.rutaId === 'r10' ? { ...item, flujo: 1 } : item
      ),
    };
    const repInactiva = verificarResultadoFlujo(red, conInactivaConFlujo);
    expect(repInactiva.cumpleCapacidades).toBe(false);
    expect(repInactiva.todoValido).toBe(false);

    const sinUnaRuta: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.slice(0, -1),
    };
    const repFaltante = verificarResultadoFlujo(red, sinUnaRuta);
    expect(repFaltante.cumpleCapacidades).toBe(false);
    expect(repFaltante.todoValido).toBe(false);
  });

  it('detecta ruptura de conservación de flujo en nodos intermedios y discrepancia con valorFlujoMaximo', () => {
    const { red } = obtenerEscenarioRedPorId('preset4-manual');
    const base = resolverEdmondsKarp(red);

    const sinConservacion: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.map((item) =>
        item.rutaId === 'r4' ? { ...item, flujo: 0 } : item
      ),
    };
    const repConservacion = verificarResultadoFlujo(red, sinConservacion);
    expect(repConservacion.cumpleConservacion).toBe(false);
    expect(
      repConservacion.detalleConservacion.find((d) => d.nodoId === 'A')?.cumple
    ).toBe(false);
    expect(
      repConservacion.detalleConservacion.find((d) => d.nodoId === 'C')?.cumple
    ).toBe(false);
    expect(repConservacion.todoValido).toBe(false);

    const conFlujoOrigenAlterado: ResultadoFlujoMaximo = {
      ...base,
      flujosPorRuta: base.flujosPorRuta.map((item) =>
        item.rutaId === 'r1' ? { ...item, flujo: item.flujo - 1 } : item
      ),
    };
    const repOrigenAlterado = verificarResultadoFlujo(
      red,
      conFlujoOrigenAlterado
    );
    expect(repOrigenAlterado.cumpleConservacion).toBe(false);
    expect(repOrigenAlterado.coincideValorOrigen).toBe(false);
    expect(repOrigenAlterado.todoValido).toBe(false);

    const conValorAlterado: ResultadoFlujoMaximo = {
      ...base,
      valorFlujoMaximo: base.valorFlujoMaximo + 1,
    };
    const repValor = verificarResultadoFlujo(red, conValorAlterado);
    expect(repValor.coincideValorOrigen).toBe(false);
    expect(repValor.coincideFlujoYCorte).toBe(false);
    expect(repValor.todoValido).toBe(false);
  });

  it('detecta particiones (S, T) inválidas y capacidad de corte inconsistente', () => {
    const { red } = obtenerEscenarioRedPorId('preset0-figura1');
    const base = resolverEdmondsKarp(red);

    const sinOrigenEnS: ResultadoFlujoMaximo = {
      ...base,
      corteMinimo: {
        ...base.corteMinimo,
        conjuntoS: [],
        conjuntoT: ['O', 'A', 'B', 'C', 'D', 'T'],
      },
    };
    const repSinOrigen = verificarResultadoFlujo(red, sinOrigenEnS);
    expect(repSinOrigen.particionValida).toBe(false);
    expect(repSinOrigen.todoValido).toBe(false);

    const conTraslape: ResultadoFlujoMaximo = {
      ...base,
      corteMinimo: {
        ...base.corteMinimo,
        conjuntoS: ['O', 'A'],
        conjuntoT: ['A', 'B', 'C', 'D', 'T'],
      },
    };
    const repTraslape = verificarResultadoFlujo(red, conTraslape);
    expect(repTraslape.particionValida).toBe(false);
    expect(repTraslape.todoValido).toBe(false);

    const conCorteAlterado: ResultadoFlujoMaximo = {
      ...base,
      corteMinimo: {
        ...base.corteMinimo,
        capacidadCorte: 99,
      },
    };
    const repCorte = verificarResultadoFlujo(red, conCorteAlterado);
    expect(repCorte.particionValida).toBe(true);
    expect(repCorte.coincideFlujoYCorte).toBe(false);
    expect(repCorte.todoValido).toBe(false);
  });
});
