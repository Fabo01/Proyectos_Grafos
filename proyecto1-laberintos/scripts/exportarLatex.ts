import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ESCENARIOS_LABERINTO,
  obtenerEscenarioLaberintoPorId,
} from '../src/datos/escenarios';
import { analizarLaberinto } from '../src/dominio/analizarLaberinto';
import { buscarCaminoDfs } from '../src/dominio/caminoDfs';
import { calcularCaminosDisjuntosVoraz } from '../src/dominio/caminosVoraces';
import type {
  CaminoDirigido,
  EscenarioLaberinto,
  IdEscenarioLaberinto,
  PasilloDirigido,
  ResultadoAnalisisLaberinto,
  ResultadoCaminoMinimo,
} from '../src/dominio/tipos';
import {
  validarInvariantesEstructura,
  validarLaberintoInicial,
} from '../src/dominio/validadores';

interface AnalisisEscenario {
  readonly escenario: EscenarioLaberinto;
  readonly analisis: ResultadoAnalisisLaberinto;
  readonly caminoDfs: ResultadoCaminoMinimo;
  readonly caminosVoraz: readonly CaminoDirigido[];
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

  return rutaModulo === rutaArgumento || moduloMinSinExtension(rutaModulo, rutaArgumento);
}

/**
 * Compara rutas en sistemas POSIX contemplando la posible omisión de la extensión `.ts`.
 *
 * @param rutaModulo Ruta absoluta resuelta del módulo actual.
 * @param rutaArgumento Ruta absoluta resuelta del argumento CLI.
 * @returns `true` si ambas rutas corresponden al mismo archivo fuente.
 */
function moduloMinSinExtension(
  rutaModulo: string,
  rutaArgumento: string
): boolean {
  return rutaModulo === `${rutaArgumento}.ts`;
}

/**
 * Resuelve la ruta absoluta raíz del proyecto `proyecto1-laberintos`.
 *
 * @returns Ruta absoluta del directorio raíz del proyecto.
 */
function obtenerRaizProyecto(): string {
  const archivoActual = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(archivoActual), '..');
}

/**
 * Escapa caracteres especiales de LaTeX en modo texto, manteniendo intacta la legibilidad
 * y convirtiendo flechas `->` o `→` en `$\to$`.
 *
 * @param texto Cadena de texto plano a formatear para `pdfLaTeX` con `babel[spanish, es-tabla]`.
 * @returns Texto seguro para insertar en celdas, títulos o leyendas LaTeX.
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
 * sin introducir delimitadores `$` adicionales.
 *
 * @param texto Texto breve (por ejemplo, identificador de espacio o pasillo).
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
 * Formatea un conjunto de identificadores de espacios como conjunto matemático en LaTeX.
 *
 * @param espacios Lista ordenada de identificadores de espacios.
 * @returns Expresión LaTeX de conjunto, por ejemplo `\{\text{s}, \text{P1}\}`.
 */
function formatearConjuntoLatex(espacios: readonly string[]): string {
  if (espacios.length === 0) {
    return '\\emptyset';
  }
  const elementos = espacios.map(
    (espacioId) => `\\text{${escaparTextoEnMatematica(espacioId)}}`
  );
  return `\\{${elementos.join(', ')}\\}`;
}

/**
 * Formatea una secuencia de espacios como recorrido dirigido en texto LaTeX.
 *
 * @param nodos Secuencia ordenada de identificadores de espacios.
 * @returns Cadena LaTeX con flechas `$\to$` entre espacios consecutivos.
 */
function formatearRecorridoEspaciosLatex(nodos: readonly string[]): string {
  return nodos.map((nodoId) => escaparLatex(nodoId)).join(' $\\to$ ');
}

/**
 * Formatea una lista de identificadores de pasillos separados por coma para LaTeX.
 *
 * @param pasilloIds Arreglo de identificadores de pasillos.
 * @returns Cadena LaTeX separada por comas o `---` si la lista está vacía.
 */
function formatearListaPasillosLatex(pasilloIds: readonly string[]): string {
  if (pasilloIds.length === 0) {
    return '---';
  }
  return pasilloIds.map((pasilloId) => escaparLatex(pasilloId)).join(', ');
}

/**
 * Formatea los pasillos pertenecientes al corte mínimo mostrando identificador y dirección.
 *
 * @param pasillos Lista de pasillos dirigidos que cruzan de `S` hacia `T`.
 * @returns Cadena LaTeX legible con formato `id (u $\to$ v)`.
 */
function formatearPasillosCorteConIdLatex(
  pasillos: readonly PasilloDirigido[]
): string {
  if (pasillos.length === 0) {
    return '$\\emptyset$';
  }
  return pasillos
    .map(
      (pasillo) =>
        `${escaparLatex(pasillo.id)} (${escaparLatex(pasillo.origen)} $\\to$ ${escaparLatex(pasillo.destino)})`
    )
    .join(', ');
}

/**
 * Formatea únicamente los tramos dirigidos `(u -> v)` de los pasillos de un corte mínimo.
 *
 * @param pasillos Lista de pasillos dirigidos del corte mínimo.
 * @returns Cadena LaTeX con cada par `(u $\to$ v)` o `$\emptyset$` si está vacío.
 */
function formatearTramosCorteLatex(
  pasillos: readonly PasilloDirigido[]
): string {
  if (pasillos.length === 0) {
    return '$\\emptyset$';
  }
  return pasillos
    .map(
      (pasillo) =>
        `(${escaparLatex(pasillo.origen)} $\\to$ ${escaparLatex(pasillo.destino)})`
    )
    .join(', ');
}

/**
 * Ejecuta `analizarLaberinto`, `buscarCaminoDfs` y `calcularCaminosDisjuntosVoraz` sobre los
 * 5 escenarios de `ESCENARIOS_LABERINTO`, validando las reglas iniciales de `preset1-inicial`
 * y comprobando que `verificacion.todoValido === true` en todos ellos.
 * Si alguna comprobación falla, imprime el error y termina con código `1`.
 *
 * @returns Arreglo con los análisis verificados de los 5 escenarios del catálogo.
 */
function ejecutarYValidarEscenarios(): readonly AnalisisEscenario[] {
  if (ESCENARIOS_LABERINTO.length === 0) {
    console.error(
      '[exportarLatex] Error: el catálogo ESCENARIOS_LABERINTO está vacío.'
    );
    process.exit(1);
  }

  const escenarioInicial = obtenerEscenarioLaberintoPorId('preset1-inicial');
  const validacionInicial = validarLaberintoInicial(escenarioInicial.laberinto);
  if (!validacionInicial.valido) {
    console.error(
      '[exportarLatex] Error: preset1-inicial no cumple validarLaberintoInicial():'
    );
    for (const detalle of validacionInicial.errores) {
      console.error(`  - ${detalle}`);
    }
    process.exit(1);
  }

  const resultados: AnalisisEscenario[] = [];

  for (const escenario of ESCENARIOS_LABERINTO) {
    const validacionEstructura = validarInvariantesEstructura(
      escenario.laberinto
    );
    if (!validacionEstructura.valido) {
      console.error(
        `[exportarLatex] Error: el escenario "${escenario.id}" incumple validarInvariantesEstructura():`
      );
      for (const detalle of validacionEstructura.errores) {
        console.error(`  - ${detalle}`);
      }
      process.exit(1);
    }

    if (escenario.exigeRestriccionesIniciales) {
      const validacion = validarLaberintoInicial(escenario.laberinto);
      if (!validacion.valido) {
        console.error(
          `[exportarLatex] Error: el escenario "${escenario.id}" incumple validarLaberintoInicial():`
        );
        for (const detalle of validacion.errores) {
          console.error(`  - ${detalle}`);
        }
        process.exit(1);
      }
    }

    const analisis = analizarLaberinto(escenario.laberinto);
    const caminoDfs = buscarCaminoDfs(escenario.laberinto);
    const caminosVoraz = calcularCaminosDisjuntosVoraz(escenario.laberinto);

    if (!analisis.verificacion.todoValido) {
      console.error(
        `[exportarLatex] Error de verificación matemática en "${escenario.id}":`
      );
      console.error(JSON.stringify(analisis.verificacion, null, 2));
      process.exit(1);
    }

    if (caminoDfs.existe !== analisis.caminoMinimo.existe) {
      console.error(
        `[exportarLatex] Error de consistencia en "${escenario.id}": BFS reporta existe=${analisis.caminoMinimo.existe} y DFS reporta existe=${caminoDfs.existe}.`
      );
      process.exit(1);
    }

    if (
      caminoDfs.existe &&
      analisis.caminoMinimo.existe &&
      caminoDfs.longitud < analisis.caminoMinimo.longitud
    ) {
      console.error(
        `[exportarLatex] Error de optimalidad en "${escenario.id}": DFS obtuvo longitud ${caminoDfs.longitud} menor que BFS ${analisis.caminoMinimo.longitud}.`
      );
      process.exit(1);
    }

    if (caminosVoraz.length > analisis.caminosDisjuntos.cantidadMaxima) {
      console.error(
        `[exportarLatex] Error de consistencia en "${escenario.id}": el enfoque voraz obtuvo ${caminosVoraz.length} rutas, superando k*=${analisis.caminosDisjuntos.cantidadMaxima}.`
      );
      process.exit(1);
    }

    resultados.push({
      escenario,
      analisis,
      caminoDfs,
      caminosVoraz,
    });
  }

  return resultados;
}

/**
 * Busca el análisis verificado correspondiente a un identificador de escenario.
 *
 * @param analisisLista Lista completa de análisis ejecutados sobre el catálogo.
 * @param id Identificador del escenario requerido.
 * @returns Registro de análisis del escenario solicitado.
 */
function obtenerAnalisisPorId(
  analisisLista: readonly AnalisisEscenario[],
  id: IdEscenarioLaberinto
): AnalisisEscenario {
  const encontrado = analisisLista.find((item) => item.escenario.id === id);
  if (encontrado === undefined) {
    console.error(
      `[exportarLatex] Error: no se encontró el escenario obligatorio "${id}" en ESCENARIOS_LABERINTO.`
    );
    process.exit(1);
  }
  return encontrado;
}

/**
 * Construye la tabla LaTeX comparativa entre las configuraciones 1, 2 y 3
 * (`tab:p1-comparacion-configuraciones`).
 *
 * @param analisisLista Análisis verificados de los 5 escenarios predefinidos.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaComparacionConfiguraciones(
  analisisLista: readonly AnalisisEscenario[]
): string {
  const comparadas: readonly AnalisisEscenario[] = [
    obtenerAnalisisPorId(analisisLista, 'preset1-inicial'),
    obtenerAnalisisPorId(analisisLista, 'preset2-bloqueo'),
    obtenerAnalisisPorId(analisisLista, 'preset3-expansion'),
  ];

  const filas = comparadas.map((item) => {
    const { laberinto } = item.escenario;
    const { analisis } = item;
    const activos = laberinto.pasillos.filter((pasillo) => pasillo.activo).length;
    const bloqueados = laberinto.pasillos.length - activos;
    const extremos = `${escaparLatex(laberinto.entradaId)} $\\to$ ${escaparLatex(laberinto.salidaId)}`;
    const existeTexto = analisis.caminoMinimo.existe ? 'Sí' : 'No';
    const longitudTexto = analisis.caminoMinimo.existe
      ? String(analisis.caminoMinimo.longitud)
      : '---';
    const pasillosCorte = formatearPasillosCorteConIdLatex(
      analisis.corteMinimo.pasillosCorte
    );

    return `    \\parbox[t]{2.8cm}{\\raggedright ${escaparLatex(item.escenario.nombre)}} & ${extremos} & ${laberinto.espacios.length} & ${activos} / ${bloqueados} & ${existeTexto} & ${longitudTexto} & ${analisis.caminosDisjuntos.cantidadMaxima} & ${analisis.corteMinimo.cardinalidad} & \\parbox[t]{3.5cm}{\\raggedright ${pasillosCorte}} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Comparación de métricas de accesibilidad mínima, rutas arista-disjuntas y corte mínimo entre las configuraciones de estudio (manteniendo fijos los extremos $s$ y $t$).}',
    '  \\label{tab:p1-comparacion-configuraciones}',
    '  \\footnotesize',
    '  \\setlength{\\tabcolsep}{4pt}',
    '  \\begin{tabular}{l c c c c r r r l}',
    '    \\toprule',
    '    Configuración & Extremos & $|V|$ & Act./Bloq. & Camino & $d_G(s,t)$ & $k^*$ & $|C|$ & Pasillos del corte $C$ \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX de desglose de soluciones de la Configuración 1
 * (`tab:p1-rutas-config1`), detallando camino mínimo BFS, cada ruta arista-disjunta,
 * los pasillos del corte mínimo $C$ y la partición $(S, T)$.
 *
 * @param analisisInicial Análisis verificado correspondiente a `preset1-inicial`.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaRutasConfig1(analisisInicial: AnalisisEscenario): string {
  const { caminoMinimo, caminosDisjuntos, corteMinimo } =
    analisisInicial.analisis;

  const filaCaminoMinimo = caminoMinimo.existe
    ? `    Camino mínimo (BFS) & \\parbox[t]{5.4cm}{\\raggedright ${formatearRecorridoEspaciosLatex(caminoMinimo.nodos)}} & \\parbox[t]{3.0cm}{\\raggedright ${formatearListaPasillosLatex(caminoMinimo.pasilloIds)}} & ${caminoMinimo.longitud} \\\\`
    : `    Camino mínimo (BFS) & \\parbox[t]{5.4cm}{\\raggedright ${escaparLatex(caminoMinimo.mensaje)}} & --- & --- \\\\`;

  const filasDisjuntas = caminosDisjuntos.caminos.map(
    (camino) =>
      `    Ruta disjunta ${camino.indice} & \\parbox[t]{5.4cm}{\\raggedright ${formatearRecorridoEspaciosLatex(camino.nodos)}} & \\parbox[t]{3.0cm}{\\raggedright ${formatearListaPasillosLatex(camino.pasilloIds)}} & ${camino.longitud} \\\\`
  );

  const tramosCorte = formatearTramosCorteLatex(corteMinimo.pasillosCorte);
  const idsCorte = formatearListaPasillosLatex(
    corteMinimo.pasillosCorte.map((pasillo) => pasillo.id)
  );
  const conjuntoS = formatearConjuntoLatex(corteMinimo.conjuntoS);
  const conjuntoT = formatearConjuntoLatex(corteMinimo.conjuntoT);

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    `  \\caption{Desglose de soluciones de la Configuración 1 (laberinto inicial): camino mínimo BFS, familia máxima de rutas arista-disjuntas ($k^* = ${caminosDisjuntos.cantidadMaxima}$) y corte mínimo $C$ ($|C| = ${corteMinimo.cardinalidad}$).}`,
    '  \\label{tab:p1-rutas-config1}',
    '  \\small',
    '  \\begin{tabular}{l l l r}',
    '    \\toprule',
    '    Componente & Espacios ($u \\to v$) & Pasillos & Long.\\ / $|C|$ \\\\',
    '    \\midrule',
    filaCaminoMinimo,
    '    \\midrule',
    ...filasDisjuntas,
    '    \\midrule',
    `    Corte mínimo $C$ & \\parbox[t]{5.4cm}{\\raggedright ${tramosCorte}} & \\parbox[t]{3.0cm}{\\raggedright ${idsCorte}} & $|C| = ${corteMinimo.cardinalidad}$ \\\\`,
    '    \\midrule',
    `    \\multicolumn{4}{l}{\\parbox[t]{14.2cm}{\\raggedright\\footnotesize \\textbf{Partición del corte mínimo ($k^* = |C| = ${corteMinimo.cardinalidad}$):} $S = ${conjuntoS}$, $T = ${conjuntoT}$.}} \\\\`,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX de contraste empírico sobre los 5 escenarios entre BFS y DFS
 * (longitud hallada) y entre enfoque voraz y flujo unitario Edmonds-Karp
 * (`tab:p1-contraste-voraz-unitario`).
 *
 * @param analisisLista Análisis verificados de los 5 escenarios predefinidos.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaContrasteVorazUnitario(
  analisisLista: readonly AnalisisEscenario[]
): string {
  const filas = analisisLista.map((item) => {
    const { caminoMinimo, caminosDisjuntos } = item.analisis;
    const longBfs = caminoMinimo.existe ? String(caminoMinimo.longitud) : '---';
    const longDfs = item.caminoDfs.existe
      ? String(item.caminoDfs.longitud)
      : '---';
    const cantVoraz = item.caminosVoraz.length;
    const cantOptima = caminosDisjuntos.cantidadMaxima;
    const contraste =
      cantVoraz < cantOptima
        ? `Subóptimo ($${cantVoraz} < ${cantOptima}$)`
        : `Óptimo ($${cantVoraz} = ${cantOptima}$)`;

    return `    \\parbox[t]{3.8cm}{\\raggedright ${escaparLatex(item.escenario.nombre)}} & ${longBfs} & ${longDfs} & ${cantVoraz} & ${cantOptima} & ${contraste} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Contraste empírico sobre los cinco escenarios predefinidos: longitud de camino entre BFS y DFS, y cantidad de rutas arista-disjuntas entre el enfoque voraz y el flujo unitario de Edmonds-Karp (evidencia del contraejemplo anti-greedy).}',
    '  \\label{tab:p1-contraste-voraz-unitario}',
    '  \\small',
    '  \\setlength{\\tabcolsep}{4.5pt}',
    '  \\begin{tabular}{l r r r r l}',
    '    \\toprule',
    '    & \\multicolumn{2}{c}{Camino simple (arcos)} & \\multicolumn{3}{c}{Caminos arista-disjuntos} \\\\',
    '    \\cmidrule(lr){2-3} \\cmidrule(lr){4-6}',
    '    Escenario & BFS ($d_G$) & DFS & Voraz & Edmonds-Karp ($k^*$) & Contraste voraz vs.\\ $k^*$ \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX con el resumen de los 6 chequeos de verificación independiente
 * sobre los 5 escenarios (`tab:p1-verificacion-global`).
 *
 * @param analisisLista Análisis verificados de los 5 escenarios predefinidos.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaVerificacionGlobal(
  analisisLista: readonly AnalisisEscenario[]
): string {
  const filas = analisisLista.map((item) => {
    const { caminosDisjuntos, corteMinimo, verificacion } = item.analisis;
    const colCaminoMinimo = verificacion.caminoMinimoValido ? 'Cumple' : 'Falla';
    const colSentidoActivos = verificacion.caminosRespetanSentidoYActivos
      ? 'Cumple'
      : 'Falla';
    const colSinCompartidos = verificacion.sinPasillosCompartidos
      ? 'Cumple'
      : 'Falla';
    const colMenger = verificacion.cardinalidadCoincideConCorte
      ? `${caminosDisjuntos.cantidadMaxima} = ${corteMinimo.cardinalidad}`
      : `${caminosDisjuntos.cantidadMaxima} $\\neq$ ${corteMinimo.cardinalidad}`;
    const colDesconexion = verificacion.corteDesconectaLaberinto
      ? 'Cumple'
      : 'Falla';
    const colConsistencia = verificacion.casoDesconexionConsistente
      ? 'Cumple'
      : 'Falla';
    const colGlobal = verificacion.todoValido ? 'Aprobado' : 'Rechazado';

    return `    \\parbox[t]{3.3cm}{\\raggedright ${escaparLatex(item.escenario.nombre)}} & ${colCaminoMinimo} & ${colSentidoActivos} & ${colSinCompartidos} & ${colMenger} & ${colDesconexion} & ${colConsistencia} & ${colGlobal} \\\\`;
  });

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    '  \\caption{Auditoría matemática independiente de los cinco escenarios predefinidos con los seis criterios de \\texttt{verificarAnalisisLaberinto}: \\texttt{caminoMinimoValido}, \\texttt{caminosRespetanSentidoYActivos}, \\texttt{sinPasillosCompartidos}, igualdad de Menger ($k^* = |C|$), desconexión BFS en $G - C$ y consistencia.}',
    '  \\label{tab:p1-verificacion-global}',
    '  \\footnotesize',
    '  \\setlength{\\tabcolsep}{3.5pt}',
    '  \\begin{tabular}{l c c c c c c c}',
    '    \\toprule',
    '    Escenario & Camino mín. & Sentido/act. & Sin comp. & $k^* = |C|$ & BFS en $G-C$ & Consist. & Global \\\\',
    '    \\midrule',
    ...filas,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Construye la tabla LaTeX de contraste 1:1 para el caso independiente de verificación manual
 * `preset4-manual` (`tab:p1-contraste-manual`).
 *
 * @param analisisManual Análisis verificado correspondiente a `preset4-manual`.
 * @returns Código LaTeX completo del entorno `table` con `booktabs`.
 */
function construirTablaContrasteManual(
  analisisManual: AnalisisEscenario
): string {
  const { laberinto } = analisisManual.escenario;
  const { caminoMinimo, caminosDisjuntos, corteMinimo, verificacion } =
    analisisManual.analisis;

  const filaCaminoMinimo = caminoMinimo.existe
    ? `    Camino mínimo (BFS) & ${formatearRecorridoEspaciosLatex(caminoMinimo.nodos)} & ${formatearListaPasillosLatex(caminoMinimo.pasilloIds)} & $d_G = ${caminoMinimo.longitud}$ \\\\`
    : `    Camino mínimo (BFS) & ${escaparLatex(caminoMinimo.mensaje)} & --- & --- \\\\`;

  const filasDisjuntas = caminosDisjuntos.caminos.map(
    (camino) =>
      `    Ruta arista-disjunta ${camino.indice} & ${formatearRecorridoEspaciosLatex(camino.nodos)} & ${formatearListaPasillosLatex(camino.pasilloIds)} & Long.\\ $= ${camino.longitud}$ \\\\`
  );

  const tramosCorte = formatearTramosCorteLatex(corteMinimo.pasillosCorte);
  const idsCorte = formatearListaPasillosLatex(
    corteMinimo.pasillosCorte.map((pasillo) => pasillo.id)
  );

  const pasillosCaminoMinimo = new Set(
    caminoMinimo.existe ? caminoMinimo.pasilloIds : []
  );
  const pasilloARutaDisjunta = new Map<string, number>();
  for (const camino of caminosDisjuntos.caminos) {
    for (const pasilloId of camino.pasilloIds) {
      pasilloARutaDisjunta.set(pasilloId, camino.indice);
    }
  }
  const pasillosCorteIds = new Set(
    corteMinimo.pasillosCorte.map((pasillo) => pasillo.id)
  );

  const filasPasillos = laberinto.pasillos.map((pasillo) => {
    const estadoTexto = pasillo.activo ? 'Activo' : 'Bloqueado';
    const enMinimo = pasillosCaminoMinimo.has(pasillo.id) ? 'Sí' : 'No';
    const indiceRuta = pasilloARutaDisjunta.get(pasillo.id);
    const enDisjunta = indiceRuta !== undefined ? `Ruta ${indiceRuta}` : '---';
    const enCorte = pasillosCorteIds.has(pasillo.id) ? 'Sí ($S \\to T$)' : 'No';

    return `    ${escaparLatex(pasillo.id)} & ${escaparLatex(pasillo.origen)} $\\to$ ${escaparLatex(pasillo.destino)} & ${estadoTexto} & ${enMinimo} & ${enDisjunta} & ${enCorte} \\\\`;
  });

  const conjuntoS = formatearConjuntoLatex(corteMinimo.conjuntoS);
  const conjuntoT = formatearConjuntoLatex(corteMinimo.conjuntoT);
  const paresCorteMath = corteMinimo.pasillosCorte
    .map(
      (pasillo) =>
        `(\\text{${escaparTextoEnMatematica(pasillo.origen)}},\\text{${escaparTextoEnMatematica(pasillo.destino)}})`
    )
    .join(', ');
  const longitudResumen = caminoMinimo.existe
    ? `$d_G(s,t) = ${caminoMinimo.longitud}$`
    : 'sin camino';
  const estadoGMenosC = verificacion.corteDesconectaLaberinto
    ? 'sin camino dirigido de $s$ a $t$ (Cumple)'
    : 'Falla';
  const estadoGlobal = verificacion.todoValido ? 'Aprobado' : 'Rechazado';

  return [
    '\\begin{table}[htbp]',
    '  \\centering',
    `  \\caption{Contraste 1:1 del caso independiente de verificación manual (\\texttt{preset4-manual}, ${laberinto.espacios.length} espacios y ${laberinto.pasillos.length} pasillos): camino mínimo BFS, rutas arista-disjuntas, corte mínimo $C$ y verificación BFS en $G - C$.}`,
    '  \\label{tab:p1-contraste-manual}',
    '  \\small',
    '  \\begin{tabular}{l l l r}',
    '    \\toprule',
    '    Componente & Espacios ($u \\to v$) & Pasillos & Medida \\\\',
    '    \\midrule',
    filaCaminoMinimo,
    '    \\midrule',
    ...filasDisjuntas,
    '    \\midrule',
    `    Corte mínimo $C$ & ${tramosCorte} & ${idsCorte} & $|C| = ${corteMinimo.cardinalidad}$ \\\\`,
    '    \\bottomrule',
    '  \\end{tabular}',
    '  \\par\\vspace{0.75em}',
    '  \\begin{tabular}{l l c c c c}',
    '    \\toprule',
    '    ID & Pasillo ($u \\to v$) & Estado & En camino mín. & En ruta disjunta & En corte $C$ \\\\',
    '    \\midrule',
    ...filasPasillos,
    '    \\midrule',
    `    \\multicolumn{6}{l}{\\parbox[t]{12.6cm}{\\raggedright\\footnotesize \\textbf{Resumen verificado en $G - C$ (coincidencia 1:1 con cálculo manual):} ${longitudResumen}; $k^* = |C| = ${corteMinimo.cardinalidad}$; $S = ${conjuntoS}$; $T = ${conjuntoT}$; $C = \\{${paresCorteMath}\\}$; desconexión BFS en $G - C$: ${estadoGMenosC}; auditoría global: ${estadoGlobal}.}} \\\\`,
    '    \\bottomrule',
    '  \\end{tabular}',
    '\\end{table}',
  ].join('\n');
}

/**
 * Genera el contenido completo de `informe-latex/generado/tablas_presets.tex`.
 *
 * @param analisisLista Análisis verificados de los 5 escenarios predefinidos.
 * @returns Contenido LaTeX listo para escribir en disco.
 */
function generarContenidoTablasPresets(
  analisisLista: readonly AnalisisEscenario[]
): string {
  const analisisInicial = obtenerAnalisisPorId(
    analisisLista,
    'preset1-inicial'
  );

  return [
    '% Tablas de resultados exportadas desde el simulador.',
    '',
    construirTablaComparacionConfiguraciones(analisisLista),
    '',
    construirTablaRutasConfig1(analisisInicial),
    '',
    construirTablaContrasteVorazUnitario(analisisLista),
    '',
  ].join('\n');
}

/**
 * Genera el contenido completo de `informe-latex/generado/tablas_verificacion.tex`.
 *
 * @param analisisLista Análisis verificados de los 5 escenarios predefinidos.
 * @returns Contenido LaTeX listo para escribir en disco.
 */
function generarContenidoTablasVerificacion(
  analisisLista: readonly AnalisisEscenario[]
): string {
  const analisisManual = obtenerAnalisisPorId(analisisLista, 'preset4-manual');

  return [
    '% Tablas de resultados exportadas desde el simulador.',
    '',
    construirTablaVerificacionGlobal(analisisLista),
    '',
    construirTablaContrasteManual(analisisManual),
    '',
  ].join('\n');
}

/**
 * Ejecuta y valida el análisis de laberintos sobre todos los escenarios predefinidos
 * y genera los archivos `informe-latex/generado/tablas_presets.tex` y
 * `informe-latex/generado/tablas_verificacion.tex`.
 *
 * @returns Nada (`void`). Finaliza con código de salida `1` si alguna validación falla.
 */
export function generarTablasLatex(): void {
  const raizProyecto = obtenerRaizProyecto();
  const dirGenerado = path.join(raizProyecto, 'informe-latex', 'generado');
  const rutaPresets = path.join(dirGenerado, ARCHIVO_TABLAS_PRESETS);
  const rutaVerificacion = path.join(dirGenerado, ARCHIVO_TABLAS_VERIFICACION);

  const analisisLista = ejecutarYValidarEscenarios();

  fs.mkdirSync(dirGenerado, { recursive: true });
  fs.writeFileSync(
    rutaPresets,
    generarContenidoTablasPresets(analisisLista),
    'utf8'
  );
  fs.writeFileSync(
    rutaVerificacion,
    generarContenidoTablasVerificacion(analisisLista),
    'utf8'
  );

  console.log(
    `[exportarLatex] Verificación matemática aprobada en ${analisisLista.length} escenarios (BFS, DFS, Voraz y Edmonds-Karp unitario).`
  );
  console.log(`[exportarLatex] Generado: ${rutaPresets}`);
  console.log(`[exportarLatex] Generado: ${rutaVerificacion}`);
}

if (esEjecucionCli(import.meta.url)) {
  generarTablasLatex();
}
