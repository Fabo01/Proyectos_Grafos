import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { generarTablasLatex } from './exportarLatex';

interface ArchivoRecolectado {
  readonly rutaAbsoluta: string;
  readonly rutaRelativaPosix: string;
}

interface EntradaCentralZip {
  readonly nombreBytes: Buffer;
  readonly metodoCompresion: number;
  readonly dosTime: number;
  readonly dosDate: number;
  readonly crc32: number;
  readonly tamanoComprimido: number;
  readonly tamanoOriginal: number;
  readonly offsetLocal: number;
}

const CARPETA_PAQUETE_OVERLEAF = 'paquete-overleaf';
const NOMBRE_ARCHIVO_ZIP = 'informe-proyecto1-overleaf.zip';

const SUFIJOS_AUXILIARES_EXCLUIDOS: readonly string[] = [
  '.aux',
  '.log',
  '.out',
  '.toc',
  '.synctex.gz',
  '.bbl',
  '.blg',
  '.fls',
  '.fdb_latexmk',
  '.zip',
];

const ARCHIVOS_SISTEMA_EXCLUIDOS: ReadonlySet<string> = new Set([
  '.ds_store',
  'thumbs.db',
]);

const TABLA_CRC32: Uint32Array = construirTablaCrc32();

/**
 * Construye la tabla de búsqueda de 256 entradas para el cálculo estándar CRC-32 (IEEE 802.3).
 *
 * @returns Arreglo tipado de 256 valores de 32 bits sin signo.
 */
function construirTablaCrc32(): Uint32Array {
  const tabla = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 1) !== 0 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    tabla[i] = crc >>> 0;
  }
  return tabla;
}

/**
 * Calcula la suma de verificación CRC-32 de una secuencia de bytes en TypeScript puro.
 *
 * @param datos Arreglo de bytes original sin comprimir.
 * @returns Valor CRC-32 de 32 bits sin signo.
 */
export function calcularCrc32(datos: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < datos.length; i++) {
    crc = TABLA_CRC32[(crc ^ datos[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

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
 * Resuelve la ruta absoluta raíz del proyecto `proyecto1-laberintos`.
 *
 * @returns Ruta absoluta del directorio raíz del proyecto.
 */
function obtenerRaizProyecto(): string {
  const archivoActual = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(archivoActual), '..');
}

/**
 * Determina si un archivo debe excluirse del empaquetado por tratarse de un auxiliar
 * de compilación LaTeX o un archivo residual del sistema operativo.
 *
 * @param nombreArchivo Nombre base del archivo evaluado.
 * @returns `true` si el archivo debe omitirse al recolectar fuentes para Overleaf.
 */
function esArchivoExcluido(nombreArchivo: string): boolean {
  const nombreMin = nombreArchivo.toLowerCase();
  if (ARCHIVOS_SISTEMA_EXCLUIDOS.has(nombreMin)) {
    return true;
  }
  return SUFIJOS_AUXILIARES_EXCLUIDOS.some((sufijo) =>
    nombreMin.endsWith(sufijo)
  );
}

/**
 * Recolecta recursivamente todos los archivos válidos dentro de `informe-latex/`,
 * omitiendo `paquete-overleaf/` y archivos auxiliares o temporales.
 *
 * @param dirInforme Ruta absoluta al directorio `informe-latex/`.
 * @returns Lista ordenada alfabéticamente con los archivos a empaquetar.
 */
function recolectarArchivosInforme(
  dirInforme: string
): readonly ArchivoRecolectado[] {
  const recolectados: ArchivoRecolectado[] = [];

  function recorrer(dirActual: string): void {
    const entradas = fs
      .readdirSync(dirActual, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, 'en'));

    for (const entrada of entradas) {
      const rutaCompleta = path.join(dirActual, entrada.name);
      const rutaRelativa = path.relative(dirInforme, rutaCompleta);
      const rutaRelativaPosix = rutaRelativa.split(path.sep).join('/');

      if (entrada.isDirectory()) {
        if (entrada.name.toLowerCase() === CARPETA_PAQUETE_OVERLEAF) {
          continue;
        }
        recorrer(rutaCompleta);
        continue;
      }

      if (entrada.isFile() && !esArchivoExcluido(entrada.name)) {
        recolectados.push({
          rutaAbsoluta: rutaCompleta,
          rutaRelativaPosix,
        });
      }
    }
  }

  recorrer(dirInforme);
  return recolectados;
}

/**
 * Convierte una fecha JavaScript al formato de hora y fecha MS-DOS requerido por la especificación PKZIP.
 *
 * @param fecha Marca temporal de modificación del archivo.
 * @returns Par `{ dosTime, dosDate }` codificado en enteros de 16 bits sin signo.
 */
function convertirFechaADos(fecha: Date): {
  readonly dosTime: number;
  readonly dosDate: number;
} {
  const anio = Math.min(Math.max(fecha.getFullYear(), 1980), 2107);
  const mes = fecha.getMonth() + 1;
  const dia = fecha.getDate();
  const horas = fecha.getHours();
  const minutos = fecha.getMinutes();
  const segundos = Math.floor(fecha.getSeconds() / 2);

  const dosTime =
    ((horas & 0x1f) << 11) | ((minutos & 0x3f) << 5) | (segundos & 0x1f);
  const dosDate =
    (((anio - 1980) & 0x7f) << 9) | ((mes & 0x0f) << 5) | (dia & 0x1f);

  return {
    dosTime: dosTime & 0xffff,
    dosDate: dosDate & 0xffff,
  };
}

/**
 * Empaqueta una lista de archivos en un búfer ZIP estándar utilizando compresión `deflateRawSync`
 * y suma de verificación CRC-32, compatible con Overleaf y el Explorador de Windows.
 *
 * @param archivos Lista de archivos con su ruta absoluta y su ruta relativa POSIX dentro del ZIP.
 * @returns Búfer binario completo del archivo `.zip`.
 */
function construirArchivoZip(archivos: readonly ArchivoRecolectado[]): Buffer {
  const partesLocales: Buffer[] = [];
  const entradasCentrales: EntradaCentralZip[] = [];
  let offsetActual = 0;

  // Bandera bit 11 (0x0800): nombres de archivo codificados en UTF-8.
  const banderaUtf8 = 0x0800;
  const metodoDeflate = 8;
  const versionNecesaria = 20;
  const versionCreador = 20;

  for (const archivo of archivos) {
    const contenido = fs.readFileSync(archivo.rutaAbsoluta);
    const estadisticas = fs.statSync(archivo.rutaAbsoluta);
    const comprimido = zlib.deflateRawSync(contenido, { level: 6 });
    const crc = calcularCrc32(contenido);
    const nombreBytes = Buffer.from(archivo.rutaRelativaPosix, 'utf8');
    const { dosTime, dosDate } = convertirFechaADos(estadisticas.mtime);

    const cabeceraLocal = Buffer.allocUnsafe(30);
    cabeceraLocal.writeUInt32LE(0x04034b50, 0);
    cabeceraLocal.writeUInt16LE(versionNecesaria, 4);
    cabeceraLocal.writeUInt16LE(banderaUtf8, 6);
    cabeceraLocal.writeUInt16LE(metodoDeflate, 8);
    cabeceraLocal.writeUInt16LE(dosTime, 10);
    cabeceraLocal.writeUInt16LE(dosDate, 12);
    cabeceraLocal.writeUInt32LE(crc >>> 0, 14);
    cabeceraLocal.writeUInt32LE(comprimido.length >>> 0, 18);
    cabeceraLocal.writeUInt32LE(contenido.length >>> 0, 22);
    cabeceraLocal.writeUInt16LE(nombreBytes.length & 0xffff, 26);
    cabeceraLocal.writeUInt16LE(0, 28);

    partesLocales.push(cabeceraLocal, nombreBytes, comprimido);

    entradasCentrales.push({
      nombreBytes,
      metodoCompresion: metodoDeflate,
      dosTime,
      dosDate,
      crc32: crc,
      tamanoComprimido: comprimido.length,
      tamanoOriginal: contenido.length,
      offsetLocal: offsetActual,
    });

    offsetActual +=
      cabeceraLocal.length + nombreBytes.length + comprimido.length;
  }

  const partesCentrales: Buffer[] = [];
  let tamanoDirectorioCentral = 0;

  for (const entrada of entradasCentrales) {
    const cabeceraCentral = Buffer.allocUnsafe(46);
    cabeceraCentral.writeUInt32LE(0x02014b50, 0);
    cabeceraCentral.writeUInt16LE(versionCreador, 4);
    cabeceraCentral.writeUInt16LE(versionNecesaria, 6);
    cabeceraCentral.writeUInt16LE(banderaUtf8, 8);
    cabeceraCentral.writeUInt16LE(entrada.metodoCompresion, 10);
    cabeceraCentral.writeUInt16LE(entrada.dosTime, 12);
    cabeceraCentral.writeUInt16LE(entrada.dosDate, 14);
    cabeceraCentral.writeUInt32LE(entrada.crc32 >>> 0, 16);
    cabeceraCentral.writeUInt32LE(entrada.tamanoComprimido >>> 0, 20);
    cabeceraCentral.writeUInt32LE(entrada.tamanoOriginal >>> 0, 24);
    cabeceraCentral.writeUInt16LE(entrada.nombreBytes.length & 0xffff, 28);
    cabeceraCentral.writeUInt16LE(0, 30);
    cabeceraCentral.writeUInt16LE(0, 32);
    cabeceraCentral.writeUInt16LE(0, 34);
    cabeceraCentral.writeUInt16LE(0, 36);
    cabeceraCentral.writeUInt32LE(0x20, 38);
    cabeceraCentral.writeUInt32LE(entrada.offsetLocal >>> 0, 42);

    partesCentrales.push(cabeceraCentral, entrada.nombreBytes);
    tamanoDirectorioCentral +=
      cabeceraCentral.length + entrada.nombreBytes.length;
  }

  const finDirectorio = Buffer.allocUnsafe(22);
  finDirectorio.writeUInt32LE(0x06054b50, 0);
  finDirectorio.writeUInt16LE(0, 4);
  finDirectorio.writeUInt16LE(0, 6);
  finDirectorio.writeUInt16LE(entradasCentrales.length & 0xffff, 8);
  finDirectorio.writeUInt16LE(entradasCentrales.length & 0xffff, 10);
  finDirectorio.writeUInt32LE(tamanoDirectorioCentral >>> 0, 12);
  finDirectorio.writeUInt32LE(offsetActual >>> 0, 16);
  finDirectorio.writeUInt16LE(0, 20);

  return Buffer.concat([...partesLocales, ...partesCentrales, finDirectorio]);
}

/**
 * Copia la estructura limpia de archivos del informe en `informe-latex/paquete-overleaf/`
 * y escribe el archivo ZIP estándar `informe-proyecto1-overleaf.zip`.
 *
 * @param dirInforme Directorio raíz `informe-latex/`.
 * @param dirPaquete Directorio destino `informe-latex/paquete-overleaf/`.
 * @param archivos Archivos recolectados a incluir en el paquete.
 * @returns Ruta absoluta del archivo `.zip` generado y su tamaño en bytes.
 */
function escribirPaqueteOverleaf(
  dirInforme: string,
  dirPaquete: string,
  archivos: readonly ArchivoRecolectado[]
): { readonly rutaZip: string; readonly bytesZip: number } {
  fs.rmSync(dirPaquete, { recursive: true, force: true });
  fs.mkdirSync(dirPaquete, { recursive: true });

  for (const archivo of archivos) {
    const rutaRelativaSistema = path.relative(dirInforme, archivo.rutaAbsoluta);
    const destinoCopia = path.join(dirPaquete, rutaRelativaSistema);
    fs.mkdirSync(path.dirname(destinoCopia), { recursive: true });
    fs.copyFileSync(archivo.rutaAbsoluta, destinoCopia);
  }

  const bufferZip = construirArchivoZip(archivos);
  const rutaZip = path.join(dirPaquete, NOMBRE_ARCHIVO_ZIP);
  fs.writeFileSync(rutaZip, bufferZip);

  return {
    rutaZip,
    bytesZip: bufferZip.length,
  };
}

/**
 * Actualiza las tablas LaTeX generadas, recrea `informe-latex/paquete-overleaf/`
 * con los archivos del informe y genera `informe-proyecto1-overleaf.zip`.
 * Si falta `main.tex`, empaqueta igualmente los archivos presentes mostrando un aviso.
 *
 * @returns Nada (`void`).
 */
export function empaquetarLatex(): void {
  generarTablasLatex();

  const raizProyecto = obtenerRaizProyecto();
  const dirInforme = path.join(raizProyecto, 'informe-latex');
  const dirPaquete = path.join(dirInforme, CARPETA_PAQUETE_OVERLEAF);

  if (!fs.existsSync(dirInforme)) {
    console.error(
      `[empaquetarLatex] Error: no existe el directorio ${dirInforme}.`
    );
    process.exit(1);
  }

  const archivos = recolectarArchivosInforme(dirInforme);
  if (archivos.length === 0) {
    console.error(
      '[empaquetarLatex] Error: no se encontraron archivos válidos para empaquetar en informe-latex/.'
    );
    process.exit(1);
  }

  const { rutaZip, bytesZip } = escribirPaqueteOverleaf(
    dirInforme,
    dirPaquete,
    archivos
  );

  const existeMainTex = archivos.some(
    (archivo) => archivo.rutaRelativaPosix === 'main.tex'
  );

  if (!existeMainTex) {
    console.log(
      '[empaquetarLatex] Aviso: aún no existe informe-latex/main.tex (pendiente de P1-T12). Se empaquetaron sin error los archivos presentes.'
    );
  } else {
    console.log(
      '[empaquetarLatex] Informe completo empaquetado correctamente (incluye main.tex).'
    );
  }

  console.log(
    `[empaquetarLatex] Carpeta Overleaf lista: ${dirPaquete} (${archivos.length} archivo(s) copiado(s)).`
  );
  console.log(
    `[empaquetarLatex] Archivo ZIP generado: ${rutaZip} (${bytesZip} bytes).`
  );
  for (const archivo of archivos) {
    console.log(`  - ${archivo.rutaRelativaPosix}`);
  }
}

if (esEjecucionCli(import.meta.url)) {
  empaquetarLatex();
}
