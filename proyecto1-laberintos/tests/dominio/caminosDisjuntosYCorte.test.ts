import { describe, expect, it } from 'vitest';
import { obtenerEscenarioLaberintoPorId } from '../../src/datos/escenarios';
import { analizarLaberinto } from '../../src/dominio/analizarLaberinto';
import { calcularCaminosDisjuntosVoraz } from '../../src/dominio/caminosVoraces';
import { descomponerFlujoEnCaminos } from '../../src/dominio/descompositorCaminos';
import { resolvedorCaminosDisjuntosUnitario } from '../../src/dominio/edmondsKarpUnitario';
import type {
  EspacioLaberinto,
  Laberinto,
  PasilloDirigido,
  ResultadoAnalisisLaberinto,
} from '../../src/dominio/tipos';
import { verificarAnalisisLaberinto } from '../../src/dominio/verificador';

function crearEspacios(ids: readonly string[]): EspacioLaberinto[] {
  return ids.map((id, indice) => ({
    id,
    etiqueta: `Espacio ${id}`,
    descripcion: `Espacio ${id}`,
    x: 70 + indice * 70,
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

describe('Caminos arista-disjuntos, corte mínimo y verificador independiente', () => {
  it('Caso Borde #1: supera la trampa anti-greedy donde el enfoque voraz subestima k* en preset1-inicial y preset3-expansion', () => {
    const inicial = obtenerEscenarioLaberintoPorId('preset1-inicial').laberinto;
    const vorazInicial = calcularCaminosDisjuntosVoraz(inicial);
    const exactoInicial = resolvedorCaminosDisjuntosUnitario.resolver(inicial);

    expect(vorazInicial).toHaveLength(1);
    expect(vorazInicial[0].nodos).toEqual(['s', 'P1', 'P6', 't']);
    expect(exactoInicial.caminosDisjuntos.cantidadMaxima).toBe(2);
    expect(exactoInicial.caminosDisjuntos.caminos).toHaveLength(2);
    expect(exactoInicial.corteMinimo.cardinalidad).toBe(2);
    expect(
      exactoInicial.corteMinimo.pasillosCorte.map(
        (p) => `${p.origen}->${p.destino}`
      ).sort()
    ).toEqual(['P6->t', 's->P1']);

    const expansion = obtenerEscenarioLaberintoPorId('preset3-expansion').laberinto;
    const vorazExpansion = calcularCaminosDisjuntosVoraz(expansion);
    const exactoExpansion = resolvedorCaminosDisjuntosUnitario.resolver(expansion);

    expect(vorazExpansion).toHaveLength(2);
    expect(exactoExpansion.caminosDisjuntos.cantidadMaxima).toBe(3);
    expect(exactoExpansion.caminosDisjuntos.caminos).toHaveLength(3);
    expect(exactoExpansion.corteMinimo.cardinalidad).toBe(3);
    expect(
      exactoExpansion.corteMinimo.pasillosCorte.map(
        (p) => `${p.origen}->${p.destino}`
      ).sort()
    ).toEqual(['s->P1', 's->P2', 's->P3']);
  });

  it('Caso Borde #2: descompone caminos con vértice intermedio compartido sin compartir pasillos y evita ciclos internos', () => {
    const labRelojArena: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', 'A', 'B', 'X', 'C', 'D', 't']),
      pasillos: [
        crearPasillo('a1', 's', 'A'),
        crearPasillo('a2', 's', 'B'),
        crearPasillo('a3', 'A', 'X'),
        crearPasillo('a4', 'B', 'X'),
        crearPasillo('a5', 'X', 'C'),
        crearPasillo('a6', 'X', 'D'),
        crearPasillo('a7', 'C', 't'),
        crearPasillo('a8', 'D', 't'),
      ],
    };

    const analisis = analizarLaberinto(labRelojArena);
    expect(analisis.caminosDisjuntos.cantidadMaxima).toBe(2);
    expect(analisis.caminosDisjuntos.caminos).toHaveLength(2);
    expect(
      analisis.caminosDisjuntos.caminos.every((c) => c.nodos.includes('X'))
    ).toBe(true);
    expect(analisis.verificacion.sinPasillosCompartidos).toBe(true);
    expect(analisis.verificacion.caminosRespetanSentidoYActivos).toBe(true);
    expect(analisis.verificacion.todoValido).toBe(true);

    const labConCicloEnFlujo: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', 'A', 'B', 'C', 't']),
      pasillos: [
        crearPasillo('a1', 's', 'A'),
        crearPasillo('a2', 'A', 'B'),
        crearPasillo('a3', 'B', 'C'),
        crearPasillo('a4', 'C', 'A'),
        crearPasillo('a5', 'A', 't'),
      ],
    };

    const caminosExtraidos = descomponerFlujoEnCaminos(
      labConCicloEnFlujo,
      labConCicloEnFlujo.pasillos,
      1
    );
    expect(caminosExtraidos).toHaveLength(1);
    expect(caminosExtraidos[0]).toEqual({
      indice: 1,
      longitud: 2,
      nodos: ['s', 'A', 't'],
      pasilloIds: ['a1', 'a5'],
    });
  });

  it('Caso Borde #3: en desconexión total retorna k* = 0, caminos = [], pasillosCorte = [], cardinalidad = 0 y verificación válida', () => {
    const labDesconectado: Laberinto = {
      entradaId: 's',
      salidaId: 't',
      espacios: crearEspacios(['s', 'A', 'B', 't']),
      pasillos: [
        crearPasillo('a1', 's', 'A', true),
        crearPasillo('a2', 'A', 'B', false),
        crearPasillo('a3', 'B', 't', true),
      ],
    };

    const analisis = analizarLaberinto(labDesconectado);
    expect(analisis.caminoMinimo.existe).toBe(false);
    expect('longitud' in analisis.caminoMinimo).toBe(false);
    expect(analisis.caminosDisjuntos).toEqual({
      cantidadMaxima: 0,
      caminos: [],
      pasilloIdsConFlujo: [],
    });
    expect(analisis.corteMinimo).toEqual({
      conjuntoS: ['s', 'A'],
      conjuntoT: ['B', 't'],
      pasillosCorte: [],
      cardinalidad: 0,
    });
    expect(analisis.verificacion).toEqual({
      caminoMinimoValido: true,
      caminosRespetanSentidoYActivos: true,
      sinPasillosCompartidos: true,
      cardinalidadCoincideConCorte: true,
      corteDesconectaLaberinto: true,
      casoDesconexionConsistente: true,
      errores: [],
      todoValido: true,
    });
  });

  it('pruebas negativas de verificarAnalisisLaberinto: detecta corte insuficiente en G - C, pasillos compartidos, sentido/bloqueo inválido y k* != |C|', () => {
    const { laberinto } = obtenerEscenarioLaberintoPorId('preset1-inicial');
    const base = analizarLaberinto(laberinto);
    const parcialBase: Omit<ResultadoAnalisisLaberinto, 'verificacion'> = {
      entradaId: base.entradaId,
      salidaId: base.salidaId,
      caminoMinimo: base.caminoMinimo,
      caminosDisjuntos: base.caminosDisjuntos,
      corteMinimo: base.corteMinimo,
    };

    // 1. Corte que no desconecta G - C (se omite uno de los pasillos del corte).
    const corteInsuficiente = verificarAnalisisLaberinto(laberinto, {
      ...parcialBase,
      corteMinimo: {
        ...parcialBase.corteMinimo,
        pasillosCorte: parcialBase.corteMinimo.pasillosCorte.slice(0, 1),
        cardinalidad: 1,
      },
    });
    expect(corteInsuficiente.corteDesconectaLaberinto).toBe(false);
    expect(corteInsuficiente.cardinalidadCoincideConCorte).toBe(false);
    expect(corteInsuficiente.todoValido).toBe(false);

    // 2. Caminos disjuntos que comparten un pasillo (a1).
    const segundoCamino = parcialBase.caminosDisjuntos.caminos[1];
    const conPasilloCompartido = verificarAnalisisLaberinto(laberinto, {
      ...parcialBase,
      caminosDisjuntos: {
        ...parcialBase.caminosDisjuntos,
        caminos: [
          parcialBase.caminosDisjuntos.caminos[0],
          {
            ...segundoCamino,
            pasilloIds: ['a1', ...segundoCamino.pasilloIds.slice(1)],
          },
        ],
      },
    });
    expect(conPasilloCompartido.sinPasillosCompartidos).toBe(false);
    expect(conPasilloCompartido.caminosRespetanSentidoYActivos).toBe(false);
    expect(conPasilloCompartido.todoValido).toBe(false);

    // 3. Camino que usa un pasillo en sentido contrario o un pasillo bloqueado.
    const conSentidoInvertido = verificarAnalisisLaberinto(laberinto, {
      ...parcialBase,
      caminosDisjuntos: {
        ...parcialBase.caminosDisjuntos,
        caminos: [
          {
            indice: 1,
            longitud: 3,
            nodos: ['s', 'P1', 'P6', 't'],
            pasilloIds: ['a1', 'a10', 'a9'],
          },
          {
            indice: 2,
            longitud: 4,
            nodos: ['s', 'P2', 'P5', 'P4', 't'],
            // a14 es P4 -> P5, aquí se fuerza en sentido contrario P5 -> P4
            pasilloIds: ['a2', 'a7', 'a14', 'a6'],
          },
        ],
      },
    });
    expect(conSentidoInvertido.caminosRespetanSentidoYActivos).toBe(false);
    expect(conSentidoInvertido.todoValido).toBe(false);

    const labBloqueo = obtenerEscenarioLaberintoPorId('preset2-bloqueo').laberinto;
    const baseBloqueo = analizarLaberinto(labBloqueo);
    const conPasilloBloqueado = verificarAnalisisLaberinto(labBloqueo, {
      entradaId: baseBloqueo.entradaId,
      salidaId: baseBloqueo.salidaId,
      caminoMinimo: baseBloqueo.caminoMinimo,
      corteMinimo: baseBloqueo.corteMinimo,
      caminosDisjuntos: {
        cantidadMaxima: 1,
        pasilloIdsConFlujo: ['a1', 'a10', 'a9'],
        caminos: [
          {
            indice: 1,
            longitud: 3,
            nodos: ['s', 'P1', 'P6', 't'],
            pasilloIds: ['a1', 'a10', 'a9'], // a9 está bloqueado
          },
        ],
      },
    });
    expect(conPasilloBloqueado.caminosRespetanSentidoYActivos).toBe(false);
    expect(conPasilloBloqueado.todoValido).toBe(false);

    // 4. Desigualdad k* != |C|.
    const conDesigualdadMenger = verificarAnalisisLaberinto(laberinto, {
      ...parcialBase,
      corteMinimo: {
        ...parcialBase.corteMinimo,
        cardinalidad: 3,
      },
    });
    expect(conDesigualdadMenger.cardinalidadCoincideConCorte).toBe(false);
    expect(conDesigualdadMenger.todoValido).toBe(false);

    // 5. Camino mínimo no óptimo y desconexión inconsistente.
    const conCaminoNoOptimo = verificarAnalisisLaberinto(laberinto, {
      ...parcialBase,
      caminoMinimo: {
        existe: true,
        longitud: 4,
        nodos: ['s', 'P1', 'P4', 'P7', 't'],
        pasilloIds: ['a1', 'a4', 'a5', 'a6'],
      },
    });
    expect(conCaminoNoOptimo.caminoMinimoValido).toBe(false);
    expect(conCaminoNoOptimo.todoValido).toBe(false);

    const conDesconexionInconsistente = verificarAnalisisLaberinto(laberinto, {
      ...parcialBase,
      caminoMinimo: {
        existe: false,
        mensaje: 'Falso negativo simulado.',
      },
    });
    expect(conDesconexionInconsistente.caminoMinimoValido).toBe(false);
    expect(conDesconexionInconsistente.casoDesconexionConsistente).toBe(false);
    expect(conDesconexionInconsistente.todoValido).toBe(false);
  });
});
