import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESCENARIOS_RED, obtenerEscenarioRedPorId } from '../src/datos/escenarios';
import { ejecutarSimulacionFlujo } from '../src/dominio/simulador';
import type {
  DetalleConservacionNodo,
  EscenarioPredefinido,
  FlujoPorRuta,
  IdEscenarioRed,
  ResultadoSimulacionRed,
} from '../src/dominio/tipos';
import { validarRedInicial } from '../src/dominio/validadores';

interface SimulacionEscenario {
  readonly escenario: EscenarioPredefinido;
  readonly bfs: ResultadoSimulacionRed;
  readonly dfs: ResultadoSimulacionRed;
}

const ARCHIVO_TABLAS_PRESETS = 'tablas_presets.tex';
const ARCHIVO_TABLAS_VERIFICACION = 'tablas_verificacion.tex';

/**
 * Determina si el módulo actual se está ejecutando directamente como punto de entrada CLI.
 *
 * @param metaUrl Valor `import.meta.url` del módulo que realiza la comprobación.
 * @returns `true` cuando el script fue invocado directamente desde línea de comandos.
 */
function esEjecucionCli(metaUrl: string): boolean {
  const rutaInvocada = process.argv[1];
  if (rutaInvocada === undefined || rutaInvocada.trim().length === 0) {
    return false;
  }

  const rutaModulo = path.resolve(fileURLToPath(metaUrl));
  const rutaArgumento = path.resolve(rutaInvocada);

  if (process.platform === 'win32') {
    const moduloMin = rutaModulo.toLowerCase();
    const argumentoMin = rutaArgumento.toLowerCase();
    return moduloMin === argumentoMin || moduloMin === `${argumentoMin}.ts`;
  }

  return rutaModulo === rutaArgumento || rutaModulo === `${rutaArgumento}.ts`;
}

/**
 * Resuelve la ruta absoluta raíz del proyecto `proyecto2-red-paquetes`.
 *
 * @returns Ruta absoluta del directorio raíz del proyecto.
 */
function obtenerRaizProyecto(): string {
  const archivoActual = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(archivoActual), '..');
}

/**
 * Escapa caracteres especiales de LaTeX en modo texto, manteniendo intactos comandos ya generados
 * y convirtiendo flechas `->` o `→` en `$\to$`.
 *
 * @param texto Cadena de texto plano a formatear para `pdfLaTeX` con `babel[spanish, es-tabla]`.
 * @returns Texto seguro para insertar en celdas o títulos LaTeX.
 */
export function escaparLatex(texto: string): string {
  return texto.replace(/->|→|[\\{}%&#$_~^]/g, (simbolo) => {
    switch (simbolo) {
      case '->':
      case '→':
        return '$\\to$';
      case '\\':
        return '\\textbackslash{}';
      case '{':
        return '\\{';
      case '}':
        return '\\}';
      case '%':
        return '\\%';
      case '&':
        return '\\&';
      case '#':
        return '\\#';
      case '$':
        return '\\$';
      case '_':
        return '\\_';
      case '~':
        return '\\textasciitilde{}';
      case '^':
        return '\\textasciicircum{}';
      default:
        return simbolo;
    }
  });
}

/**
 * Escapa caracteres reservados de LaTeX dentro de argumentos `\text{...}` en modo matemático,
 * sin insertar delimitadores `$` adicionales.
 *
 * @param texto Texto breve (por ejemplo, identificador de nodo o ruta).
 * @returns Texto seguro para utilizar dentro de `\text{...}`.
 */
function escaparTextoEnMatematica(texto: string): string {
  return texto.replace(/[\\{}%&#$_~^]/g, (simbolo) => {
    switch (simbolo) {
      case '\\':
        return '\\textbackslash{}';
      case '{':
        return '\\{';
      case '}':
        return '\\}';
      case '%':
        return '\\%';
      case '&':
        return '\\&';
      case '#':
        return '\\#';
      case '$':
        return '\\$';
      case '_':
        return '\\_';
      case '~':
        return '\\textasciitilde{}';
      case '^':
        return '\\textasciicircum{}';
      default:
        return simbolo;
    }
  });
}

/**
 * Formatea un conjunto de identificadores de nodos para mostrarlo como conjunto matemático en LaTeX.
 *
 * @param nodos Lista ordenada de identificadores de nodos.
 * @returns Expresión LaTeX de conjunto, por ejemplo `\{\text{s}, \text{C1}\}`.
 */
function formatearConjuntoLatex(nodos: readonly string[]): string {
  const elementos = nodos.map(
    (nodoId) => `\\text{${escaparTextoEnMatematica(nodoId)}}`
  );
  return `\\{${elementos.join(', ')}\\}`;
}

/**
 * Formatea una variación numérica respecto a la configuración inicial para mostrarla en LaTeX.
 *
 * @param diferencia Diferencia de flujo máximo (`|x| - |x|_inicial`).
 * @returns Cadena LaTeX formateada (`Base`, `$+k$` o `$-k$`).
 */
function formatearVariacionLatex(diferencia: number): string {
  if (diferencia === 0) {
    return 'Base';
  }
  if (diferencia > 0) {
    return `$+${diferencia}$`;
  }
  return `$${diferencia}$`;
}

/**
 * Clasifica la observación de una ruta según su rol en el corte mínimo, saturación o estado activo.
 *
 * @param flujoRuta Flujo asignado y propiedades de la ruta.
 * @param rutasCorteIds Conjunto de identificadores de rutas pertenecientes al corte `S -> T`.
 * @param rutasInversasIds Conjunto de identificadores de rutas inversas `T -> S`.
 * @returns Etiqueta descriptiva en LaTeX para la columna de observación.
 */
function describirObservacionRuta(
  flujoRuta: FlujoPorRuta,
  rutasCorteIds: ReadonlySet<string>,
  rutasInversasIds: ReadonlySet<string>
): string {
  if (!flujoRuta.activa) {
    return 'Inactiva';
  }
  if (rutasCorteIds.has(flujoRuta.rutaId)) {
    return 'Corte $S \\to T$ (saturada)';
  }
  if (rutasInversasIds.has(flujoRuta.rutaId)) {
    return 'Inversa $T \\to S$';
  }
  if (flujoRuta.saturada) {
    return 'Saturada';
  }
  return 'Con holgura';
}

/**
 * Ejecuta Edmonds-Karp (BFS) y Ford-Fulkerson (DFS) sobre los 5 escenarios predefinidos,
 * validando las restricciones iniciales de `preset1-inicial` y todas las propiedades del verificador.
 * Si alguna validación falla, imprime un diagnóstico detallado y finaliza con código 1.
 *
 * @returns Arreglo con las simulaciones verificadas de los 5 escenarios.
 */
function ejecutarYValidarEscenarios(): readonly SimulacionEscenario[] {
  if (ESCENARIOS_RED.length === 0) {
    console.error(
      '[exportarLatex] Error: el catálogo ESCENARIOS_RED está vacío.'
    );
    process.exit(1);
  }

  const escenarioInicial = obtenerEscenarioRedPorId('preset1-inicial');
  const validacionInicial = validarRedInicial(escenarioInicial.red);
  if (!validacionInicial.valido) {
    console.error(
      '[exportarLatex] Error: preset1-inicial no cumple validarRedInicial():'
    );
    for (const detalle of validacionInicial.errores) {
      console.error(`  - ${detalle}`);
    }
    process.exit(1);
  }

  const resultados: SimulacionEscenario[] = [];

  for (const escenario of ESCENARIOS_RED) {
    if (escenario.exigeRestriccionesIniciales) {
      const validacion = validarRedInicial(escenario.red);
      if (!validacion.valido) {
        console.error(
          `[exportarLatex] Error: el escenario "${escenario.id}" no cumple validarRedInicial():`
        );
        for (const detalle of validacion.errores) {
          console.error(`  - ${detalle}`);
        }
        process.exit(1);
      }
    }

    const bfs = ejecutarSimulacionFlujo(escenario.red, 'edmonds-karp');
    const dfs = ejecutarSimulacionFlujo(escenario.red, 'ford-fulkerson-dfs');

    if (!bfs.verificacion.todoValido) {
      console.error(
        `[exportarLatex] Error de verificación matemática en "${escenario.id}" con Edmonds-Karp (BFS):`
      );
      console.error(JSON.stringify(bfs.verificacion, null, 2));
      process.exit(1);
    }

    if (!dfs.verificacion.todoValido) {
      console.error(
        `[exportarLatex] Error de verificación matemática en "${escenario.id}" con Ford-Fulkerson (DFS):`
      );
      console.error(JSON.stringify(dfs.verificacion, null, 2));
      process.exit(1);
    }

    if (bfs.flujo.valorFlujoMaximo !== dfs.flujo.valorFlujoMaximo) {
      console.error(
        `[exportarLatex] Error de consistencia en "${escenario.id}": BFS obtuvo ${bfs.flujo.valorFlujoMaximo} y DFS obtuvo ${dfs.flujo.valorFlujoMaximo}.`
      );
      process.exit(1);
    }

    resultados.push({ escenario, bfs, dfs });
  }

  return resultados;
}

/**
 * Busca la simulación verificada correspondiente a un identificador de escenario.
 *
 * @param simulaciones Lista completa de simulaciones ejecutadas.
 * @param id Identificador del escenario requerido.
 * @returns Simulación correspondiente al escenario solicitado.
 */
function obtenerSimulacionPorId(
  simulaciones: readonly SimulacionEscenario[],
  id: IdEscenarioRed
): SimulacionEscenario {
  const encontrada = simulaciones.find((item) => item.escenario.id === id);
  if (encontrada === undefined) {
    console.error(
      `[exportarLatex] Error: no se encontró el escenario obligatorio "${id}" en ESCENARIOS_RED.`
    );
    process.exit(1);
  }
  return encontrada;
}

/**
 * Construye la tabla LaTeX comparativa entre las configuraciones 1, 2 y 3
 * (`tab:p2-comparacion-configuraciones`).
 *
 * @param simulaciones Simulaciones verificadas de los 5 escenarios.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaComparacionConfiguraciones(
  simulaciones: readonly SimulacionEscenario[]
): string {
  const comparadas: readonly SimulacionEscenario[] = [
    obtenerSimulacionPorId(simulaciones, 'preset1-inicial'),
    obtenerSimulacionPorId(simulaciones, 'preset2-disrupcion'),
    obtenerSimulacionPorId(simulaciones, 'preset3-expansion'),
  ];

  const flujoBase = comparadas[0].bfs.flujo.valorFlujoMaximo;

  const filas = comparadas.map((sim) => {
    const { red } = sim.escenario;
    const { flujo } = sim.bfs;
    const activas = red.rutas.filter((ruta) => ruta.activa).length;
    const inactivas = red.rutas.length - activas;
    const variacion = formatearVariacionLatex(
      flujo.valorFlujoMaximo - flujoBase
    );
    const arcosCorte = flujo.corteMinimo.rutasCorte
      .map(
        (ruta) =>
          `(${escaparLatex(ruta.origen)} $\\to$ ${escaparLatex(ruta.destino)})[${ruta.capacidad}]`
      )
      .join(', ');

    return `    \\parbox[t]{2.7cm}{\\raggedright ${escaparLatex(sim.escenario.nombre)}} & ${red.nodos.length} & ${activas} / ${inactivas} & ${flujo.valorFlujoMaximo} & ${variacion} & ${flujo.corteMinimo.capacidadCorte} & ${flujo.pasosAumento.length} & \\parbox[t]{3.9cm}{\\raggedright ${arcosCorte}} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Comparación de métricas de flujo máximo y corte mínimo entre las configuraciones de estudio mediante Edmonds-Karp (flujos y capacidades en pq/h).}',
    '  \\label{tab:p2-comparacion-configuraciones}',
    '  \\footnotesize',
    '  \\setlength{\\tabcolsep}{4pt}',
    '  \\begin{tabular}{l c c r c r c l}',
    '    \\toprule',
    '    Configuración & $|V|$ & Act./Inact. & $|x|$ & Var.\\ vs.\\ inicial & $c(S,T)$ & Iter.\\ BFS & Arcos del corte ($S \\to T$) \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX de flujos asignados por ruta para la Configuración 1
 * (`tab:p2-flujos-config1`).
 *
 * @param simInicial Simulación verificada correspondiente a `preset1-inicial`.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaFlujosConfig1(simInicial: SimulacionEscenario): string {
  const { flujo } = simInicial.bfs;
  const rutasCorteIds = new Set(
    flujo.corteMinimo.rutasCorte.map((ruta) => ruta.id)
  );
  const rutasInversasIds = new Set(
    flujo.corteMinimo.rutasInversasTS.map((ruta) => ruta.id)
  );

  const filas = flujo.flujosPorRuta.map((item) => {
    const holgura = item.capacidad - item.flujo;
    const observacion = describirObservacionRuta(
      item,
      rutasCorteIds,
      rutasInversasIds
    );
    return `    ${escaparLatex(item.rutaId)} & ${escaparLatex(item.origen)} $\\to$ ${escaparLatex(item.destino)} & ${item.capacidad} & ${item.flujo} & ${holgura} & ${observacion} \\\\`;
  });

  const conjuntoS = formatearConjuntoLatex(flujo.corteMinimo.conjuntoS);
  const conjuntoT = formatearConjuntoLatex(flujo.corteMinimo.conjuntoT);

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    `  \\caption{Flujo asignado por ruta en la Configuración 1 (red inicial, $|x| = c(S,T) = ${flujo.valorFlujoMaximo}$\\,pq/h, $S = ${conjuntoS}$, $T = ${conjuntoT}$).}`,
    '  \\label{tab:p2-flujos-config1}',
    '  \\small',
    '  \\begin{tabular}{l l r r r l}',
    '    \\toprule',
    '    ID & Arco ($u \\to v$) & Cap.\\ $c$ & Flujo $x$ & Holgura ($c-x$) & Observación \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX comparativa entre Edmonds-Karp (BFS) y Ford-Fulkerson (DFS)
 * sobre los 5 escenarios (`tab:p2-comparacion-bfs-dfs`).
 *
 * @param simulaciones Simulaciones verificadas de los 5 escenarios.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaComparacionBfsDfs(
  simulaciones: readonly SimulacionEscenario[]
): string {
  const filas = simulaciones.map((sim) => {
    const valorBfs = sim.bfs.flujo.valorFlujoMaximo;
    const valorDfs = sim.dfs.flujo.valorFlujoMaximo;
    const iterBfs = sim.bfs.flujo.pasosAumento.length;
    const iterDfs = sim.dfs.flujo.pasosAumento.length;
    const igualdad = valorBfs === valorDfs ? 'Sí' : 'No';

    return `    ${escaparLatex(sim.escenario.nombre)} & ${valorBfs} & ${valorDfs} & ${iterBfs} & ${iterDfs} & ${igualdad} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Comparación empírica entre Edmonds-Karp (BFS) y Ford-Fulkerson (DFS) sobre los cinco escenarios predefinidos (flujos en pq/h).}',
    '  \\label{tab:p2-comparacion-bfs-dfs}',
    '  \\small',
    '  \\begin{tabular}{l r r r r c}',
    '    \\toprule',
    '    Escenario & $|x|_{\\text{BFS}}$ & $|x|_{\\text{DFS}}$ & Iter.\\ BFS & Iter.\\ DFS & Igualdad ($|x|_{\\text{BFS}}=|x|_{\\text{DFS}}$) \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX de verificación matemática global de los 5 escenarios
 * (`tab:p2-verificacion-global`).
 *
 * @param simulaciones Simulaciones verificadas de los 5 escenarios.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaVerificacionGlobal(
  simulaciones: readonly SimulacionEscenario[]
): string {
  const filas = simulaciones.map((sim) => {
    const { flujo, verificacion } = sim.bfs;
    const capacidades = verificacion.cumpleCapacidades ? 'Cumple' : 'Falla';
    const conservacion = verificacion.cumpleConservacion ? 'Cumple' : 'Falla';
    const netoExtremos = `${verificacion.flujoNetoOrigen} / ${verificacion.flujoNetoDestino}`;
    const particion = verificacion.particionValida ? 'Válida' : 'Inválida';
    const igualdadCorte = `${flujo.valorFlujoMaximo} = ${flujo.corteMinimo.capacidadCorte}`;
    const resultadoGlobal =
      verificacion.todoValido && sim.dfs.verificacion.todoValido
        ? 'Aprobado'
        : 'Rechazado';

    return `    \\parbox[t]{3.4cm}{\\raggedright ${escaparLatex(sim.escenario.nombre)}} & ${capacidades} & ${conservacion} & ${netoExtremos} & ${particion} & ${igualdadCorte} & ${resultadoGlobal} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Auditoría matemática global de los cinco escenarios predefinidos (verificación aprobada tanto en Edmonds-Karp BFS como en Ford-Fulkerson DFS).}',
    '  \\label{tab:p2-verificacion-global}',
    '  \\footnotesize',
    '  \\setlength{\\tabcolsep}{4pt}',
    '  \\begin{tabular}{l c c c c c c}',
    '    \\toprule',
    '    Escenario & Capacidades & Conservación & Flujo neto ($s$ / $t$) & Partición $(S,T)$ & $|x| = c(S,T)$ & Global \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Busca el registro de balance de conservación de un vértice intermedio dentro de un reporte.
 *
 * @param detalles Lista de balances por nodo intermedio.
 * @param nodoId Identificador del nodo buscado.
 * @param nombreEscenario Nombre del escenario para mensajes de error.
 * @returns Detalle de conservación del nodo solicitado.
 */
function obtenerDetalleConservacionNodo(
  detalles: readonly DetalleConservacionNodo[],
  nodoId: string,
  nombreEscenario: string
): DetalleConservacionNodo {
  const encontrado = detalles.find((detalle) => detalle.nodoId === nodoId);
  if (encontrado === undefined) {
    console.error(
      `[exportarLatex] Error: falta el detalle de conservación del vértice "${nodoId}" en "${nombreEscenario}".`
    );
    process.exit(1);
  }
  return encontrado;
}

/**
 * Construye la tabla LaTeX de comprobación de conservación de flujo en `C1..C8`
 * para las tres configuraciones comparadas (`tab:p2-conservacion-config1`).
 *
 * @param simulaciones Simulaciones verificadas de los 5 escenarios.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaConservacionConfig1(
  simulaciones: readonly SimulacionEscenario[]
): string {
  const sim1 = obtenerSimulacionPorId(simulaciones, 'preset1-inicial');
  const sim2 = obtenerSimulacionPorId(simulaciones, 'preset2-disrupcion');
  const sim3 = obtenerSimulacionPorId(simulaciones, 'preset3-expansion');

  const nodosIntermedios = sim1.bfs.verificacion.detalleConservacion.map(
    (detalle) => detalle.nodoId
  );

  const filas = nodosIntermedios.map((nodoId) => {
    const d1 = obtenerDetalleConservacionNodo(
      sim1.bfs.verificacion.detalleConservacion,
      nodoId,
      sim1.escenario.id
    );
    const d2 = obtenerDetalleConservacionNodo(
      sim2.bfs.verificacion.detalleConservacion,
      nodoId,
      sim2.escenario.id
    );
    const d3 = obtenerDetalleConservacionNodo(
      sim3.bfs.verificacion.detalleConservacion,
      nodoId,
      sim3.escenario.id
    );

    const estado = d1.cumple && d2.cumple && d3.cumple ? 'Cumple' : 'Falla';

    return `    ${escaparLatex(nodoId)} & ${d1.flujoEntrante} & ${d1.flujoSaliente} & ${d2.flujoEntrante} & ${d2.flujoSaliente} & ${d3.flujoEntrante} & ${d3.flujoSaliente} & ${estado} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Comprobación de conservación de flujo ($\\sum x_{\\text{ent}} = \\sum x_{\\text{sal}}$) para los vértices intermedios C1--C8 en las tres configuraciones comparadas (en pq/h).}',
    '  \\label{tab:p2-conservacion-config1}',
    '  \\small',
    '  \\begin{tabular}{c r r r r r r c}',
    '    \\toprule',
    '    & \\multicolumn{2}{c}{Config.\\ 1 (Inicial)} & \\multicolumn{2}{c}{Config.\\ 2 (Disrupción)} & \\multicolumn{2}{c}{Config.\\ 3 (Expansión)} & \\\\',
    '    \\cmidrule(lr){2-3} \\cmidrule(lr){4-5} \\cmidrule(lr){6-7}',
    '    Vértice & $\\sum x_{\\text{ent}}$ & $\\sum x_{\\text{sal}}$ & $\\sum x_{\\text{ent}}$ & $\\sum x_{\\text{sal}}$ & $\\sum x_{\\text{ent}}$ & $\\sum x_{\\text{sal}}$ & Balance \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX de contraste paso a paso y flujos finales para `preset4-manual`
 * (`tab:p2-contraste-manual`).
 *
 * @param simManual Simulación verificada correspondiente a `preset4-manual`.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaContrasteManual(
  simManual: SimulacionEscenario
): string {
  const { flujo } = simManual.bfs;
  const rutasCorteIds = new Set(
    flujo.corteMinimo.rutasCorte.map((ruta) => ruta.id)
  );
  const rutasInversasIds = new Set(
    flujo.corteMinimo.rutasInversasTS.map((ruta) => ruta.id)
  );

  const filasPasos = flujo.pasosAumento.map((paso) => {
    const caminoTexto = paso.caminoNodos
      .map((nodoId) => escaparLatex(nodoId))
      .join(' $\\to$ ');
    return `    ${paso.iteracion} & ${caminoTexto} & ${paso.cuelloBotella} & ${paso.flujoAcumulado} \\\\`;
  });

  const filasRutas = flujo.flujosPorRuta.map((item) => {
    const holgura = item.capacidad - item.flujo;
    const observacion = describirObservacionRuta(
      item,
      rutasCorteIds,
      rutasInversasIds
    );
    return `    ${escaparLatex(item.rutaId)} & ${escaparLatex(item.origen)} $\\to$ ${escaparLatex(item.destino)} & ${item.capacidad} & ${item.flujo} & ${holgura} & ${observacion} \\\\`;
  });

  const conjuntoS = formatearConjuntoLatex(flujo.corteMinimo.conjuntoS);
  const conjuntoT = formatearConjuntoLatex(flujo.corteMinimo.conjuntoT);
  const arcosCorte = flujo.corteMinimo.rutasCorte
    .map(
      (ruta) =>
        `(\\text{${escaparTextoEnMatematica(ruta.origen)}},\\text{${escaparTextoEnMatematica(ruta.destino)}})[${ruta.capacidad}]`
    )
    .join(', ');

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Contraste del caso independiente de verificación manual (5 vértices y 7 rutas): secuencia de pasos aumentantes BFS, flujo final por ruta y corte mínimo.}',
    '  \\label{tab:p2-contraste-manual}',
    '  \\small',
    '  \\begin{tabular}{c l r r}',
    '    \\toprule',
    '    Iteración & Camino aumentante (BFS) & Cuello de botella & Flujo acumulado \\\\',
    '    \\midrule',
    ...filasPasos,
    '    \\bottomrule',
    '  \\end{tabular}',
    '  \\par\\vspace{0.75em}',
    '  \\begin{tabular}{l l r r r l}',
    '    \\toprule',
    '    ID & Arco ($u \\to v$) & Cap.\\ $c$ & Flujo $x$ & Holgura ($c-x$) & Observación \\\\',
    '    \\midrule',
    ...filasRutas,
    '    \\midrule',
    `    \\multicolumn{6}{l}{\\parbox[t]{12.2cm}{\\raggedright\\footnotesize \\textbf{Resumen verificado (coincidencia 1:1 con cálculo manual):} $|x| = c(S,T) = ${flujo.valorFlujoMaximo}$\\,pq/h; $S = ${conjuntoS}$; $T = ${conjuntoT}$; arcos del corte $\\{${arcosCorte}\\}$.}} \\\\`,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Genera el contenido completo de `informe-latex/generado/tablas_presets.tex`.
 *
 * @param simulaciones Simulaciones verificadas de los 5 escenarios.
 * @returns Contenido LaTeX listo para escribir en disco.
 */
function generarContenidoTablasPresets(
  simulaciones: readonly SimulacionEscenario[]
): string {
  const simInicial = obtenerSimulacionPorId(simulaciones, 'preset1-inicial');

  return [
    '% Tablas de resultados exportadas desde el simulador.',
    '',
    construirTablaComparacionConfiguraciones(simulaciones),
    '',
    construirTablaFlujosConfig1(simInicial),
    '',
    construirTablaComparacionBfsDfs(simulaciones),
    '',
  ].join('\n');
}

/**
 * Genera el contenido completo de `informe-latex/generado/tablas_verificacion.tex`.
 *
 * @param simulaciones Simulaciones verificadas de los 5 escenarios.
 * @returns Contenido LaTeX listo para escribir en disco.
 */
function generarContenidoTablasVerificacion(
  simulaciones: readonly SimulacionEscenario[]
): string {
  const simManual = obtenerSimulacionPorId(simulaciones, 'preset4-manual');

  return [
    '% Tablas de resultados exportadas desde el simulador.',
    '',
    construirTablaVerificacionGlobal(simulaciones),
    '',
    construirTablaConservacionConfig1(simulaciones),
    '',
    construirTablaContrasteManual(simManual),
    '',
  ].join('\n');
}

/**
 * Ejecuta y valida las simulaciones de flujo máximo sobre todos los escenarios predefinidos
 * y genera los archivos `informe-latex/generado/tablas_presets.tex` y
 * `informe-latex/generado/tablas_verificacion.tex`.
 *
 * @returns Nada (`void`). Aborta con código de salida `1` si falla alguna verificación matemática.
 */
export function generarTablasLatex(): void {
  const raizProyecto = obtenerRaizProyecto();
  const dirGenerado = path.join(raizProyecto, 'informe-latex', 'generado');
  const rutaPresets = path.join(dirGenerado, ARCHIVO_TABLAS_PRESETS);
  const rutaVerificacion = path.join(dirGenerado, ARCHIVO_TABLAS_VERIFICACION);

  const simulaciones = ejecutarYValidarEscenarios();

  fs.mkdirSync(dirGenerado, { recursive: true });
  fs.writeFileSync(
    rutaPresets,
    generarContenidoTablasPresets(simulaciones),
    'utf8'
  );
  fs.writeFileSync(
    rutaVerificacion,
    generarContenidoTablasVerificacion(simulaciones),
    'utf8'
  );

  console.log(
    `[exportarLatex] Verificación matemática aprobada en ${simulaciones.length} escenarios (BFS y DFS).`
  );
  console.log(`[exportarLatex] Generado: ${rutaPresets}`);
  console.log(`[exportarLatex] Generado: ${rutaVerificacion}`);
}

if (esEjecucionCli(import.meta.url)) {
  generarTablasLatex();
}
