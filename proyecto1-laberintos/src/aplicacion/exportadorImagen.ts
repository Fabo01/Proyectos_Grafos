const ANCHO_POR_DEFECTO = 820;
const ALTO_POR_DEFECTO = 460;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const COLOR_FONDO_POR_DEFECTO = '#ffffff';

function asegurarExtensionArchivo(
  nombreArchivo: string,
  extension: '.svg' | '.png'
): string {
  const limpio = nombreArchivo.trim();
  const base = limpio.length > 0 ? limpio : 'laberinto-rutas';
  return base.toLowerCase().endsWith(extension) ? base : `${base}${extension}`;
}

function normalizarColorFondo(colorFondo: string): string | null {
  if (typeof colorFondo !== 'string') {
    return null;
  }

  const limpio = colorFondo.trim();
  if (limpio.length === 0 || /[;<>{}]/.test(limpio)) {
    return null;
  }

  // Cuando el navegador expone CSS.supports, validamos el color antes de insertarlo en el SVG o canvas.
  if (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    !CSS.supports('color', limpio)
  ) {
    return null;
  }

  return limpio;
}

function obtenerDimensionesDesdeSvg(svgElemento: SVGSVGElement): {
  readonly minX: number;
  readonly minY: number;
  readonly ancho: number;
  readonly alto: number;
  readonly viewBox: string;
} {
  // Priorizamos el viewBox porque conserva el sistema de coordenadas real independiente del zoom en pantalla.
  const atributoViewBox = svgElemento.getAttribute('viewBox');
  if (atributoViewBox !== null) {
    const partes = atributoViewBox
      .trim()
      .split(/[\s,]+/)
      .map((parte) => Number(parte));
    if (
      partes.length === 4 &&
      partes.every((valor) => Number.isFinite(valor)) &&
      partes[2] > 0 &&
      partes[3] > 0
    ) {
      return {
        minX: partes[0],
        minY: partes[1],
        ancho: partes[2],
        alto: partes[3],
        viewBox: `${partes[0]} ${partes[1]} ${partes[2]} ${partes[3]}`,
      };
    }
  }

  const anchoAtributo = Number(svgElemento.getAttribute('width'));
  const altoAtributo = Number(svgElemento.getAttribute('height'));
  const ancho =
    Number.isFinite(anchoAtributo) && anchoAtributo > 0
      ? anchoAtributo
      : ANCHO_POR_DEFECTO;
  const alto =
    Number.isFinite(altoAtributo) && altoAtributo > 0
      ? altoAtributo
      : ALTO_POR_DEFECTO;

  return {
    minX: 0,
    minY: 0,
    ancho,
    alto,
    viewBox: `0 0 ${ancho} ${alto}`,
  };
}

function asegurarFondoEnClon(
  clon: SVGSVGElement,
  dimensiones: {
    readonly minX: number;
    readonly minY: number;
    readonly ancho: number;
    readonly alto: number;
  },
  colorFondo: string
): void {
  const documento = clon.ownerDocument;
  const rectFondo = documento.createElementNS(SVG_NAMESPACE, 'rect');
  rectFondo.setAttribute('x', String(dimensiones.minX));
  rectFondo.setAttribute('y', String(dimensiones.minY));
  rectFondo.setAttribute('width', String(dimensiones.ancho));
  rectFondo.setAttribute('height', String(dimensiones.alto));
  rectFondo.setAttribute('fill', colorFondo);
  // Lo insertamos al inicio para que quede detrás de todos los espacios, pasillos y etiquetas.
  clon.insertBefore(rectFondo, clon.firstChild);
}

function serializarSvgClonado(
  svgElemento: SVGSVGElement,
  escalaDimensiones = 1,
  colorFondo = COLOR_FONDO_POR_DEFECTO
): {
  readonly cadenaSvg: string;
  readonly anchoBase: number;
  readonly altoBase: number;
} {
  const dimensiones = obtenerDimensionesDesdeSvg(svgElemento);
  // Clonamos el nodo SVG para no alterar el diagrama interactivo que ve el usuario en pantalla.
  const clon = svgElemento.cloneNode(true) as SVGSVGElement;

  clon.setAttribute('xmlns', SVG_NAMESPACE);
  clon.setAttribute('viewBox', dimensiones.viewBox);
  clon.setAttribute(
    'width',
    String(Math.round(dimensiones.ancho * escalaDimensiones))
  );
  clon.setAttribute(
    'height',
    String(Math.round(dimensiones.alto * escalaDimensiones))
  );

  const colorFondoValido = normalizarColorFondo(colorFondo);
  if (colorFondoValido !== null) {
    asegurarFondoEnClon(clon, dimensiones, colorFondoValido);
  }

  const serializador = new XMLSerializer();
  const contenido = serializador.serializeToString(clon);
  const cadenaSvg = contenido.startsWith('<?xml')
    ? contenido
    : `<?xml version="1.0" encoding="UTF-8"?>\n${contenido}`;

  return {
    cadenaSvg,
    anchoBase: dimensiones.ancho,
    altoBase: dimensiones.alto,
  };
}

function dispararDescargaUrl(url: string, nombreArchivo: string): void {
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.rel = 'noopener';
  enlace.style.display = 'none';
  document.body.appendChild(enlace);

  try {
    enlace.click();
  } finally {
    if (enlace.parentNode !== null) {
      enlace.parentNode.removeChild(enlace);
    }
  }
}

/**
 * Clona el elemento SVG del DOM asegurándose de incluir `xmlns`, `viewBox`
 * y un fondo sólido acorde al tema, y descarga el archivo `.svg` resultante.
 *
 * @param svgElemento Elemento SVG renderizado en pantalla.
 * @param nombreArchivo Nombre base o completo del archivo SVG a descargar.
 * @param colorFondo Color de fondo CSS para el diagrama exportado (por defecto `'#ffffff'`).
 * @returns Nada (`void`); inicia la descarga del archivo SVG y libera el Blob URL temporal.
 */
export function descargarSvg(
  svgElemento: SVGSVGElement,
  nombreArchivo: string,
  colorFondo = COLOR_FONDO_POR_DEFECTO
): void {
  const archivoFinal = asegurarExtensionArchivo(nombreArchivo, '.svg');
  const { cadenaSvg } = serializarSvgClonado(svgElemento, 1, colorFondo);
  const blob = new Blob([cadenaSvg], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);

  try {
    dispararDescargaUrl(url, archivoFinal);
  } finally {
    // Liberamos el Object URL en finally para no dejar memoria colgada aunque falle la descarga.
    URL.revokeObjectURL(url);
  }
}

/**
 * Convierte el SVG del DOM en una imagen PNG de alta resolución sobre un canvas con el color
 * de fondo indicado y dispara la descarga, liberando las URLs temporales al terminar
 * (por ejemplo, `#ffffff` en modo Claro para LaTeX o `#0f172a` en modo Oscuro).
 *
 * @param svgElemento Elemento SVG renderizado en pantalla.
 * @param nombreArchivo Nombre base o completo del archivo PNG a descargar.
 * @param escala Factor de resolución de salida (por defecto `2`).
 * @param colorFondo Color de fondo CSS aplicado en el SVG y en el canvas PNG (por defecto `'#ffffff'`).
 * @returns Promesa que se resuelve al iniciar la descarga y liberar los recursos temporales.
 */
export function descargarPngDesdeSvg(
  svgElemento: SVGSVGElement,
  nombreArchivo: string,
  escala = 2,
  colorFondo = COLOR_FONDO_POR_DEFECTO
): Promise<void> {
  // Escala >= 2 por defecto para que las figuras queden nítidas al incluirlas en el informe LaTeX.
  const factorEscala = Number.isFinite(escala) && escala > 0 ? escala : 2;
  const colorFondoCanvas =
    normalizarColorFondo(colorFondo) ?? COLOR_FONDO_POR_DEFECTO;
  const archivoFinal = asegurarExtensionArchivo(nombreArchivo, '.png');
  const { cadenaSvg, anchoBase, altoBase } = serializarSvgClonado(
    svgElemento,
    factorEscala,
    colorFondo
  );

  const svgBlob = new Blob([cadenaSvg], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise<void>((resolve, reject) => {
    const imagen = new Image();

    imagen.onload = () => {
      try {
        const lienzo = document.createElement('canvas');
        const anchoSalida = Math.round(anchoBase * factorEscala);
        const altoSalida = Math.round(altoBase * factorEscala);
        lienzo.width = anchoSalida;
        lienzo.height = altoSalida;

        const contexto = lienzo.getContext('2d');
        if (contexto === null) {
          reject(
            new Error(
              'No se pudo inicializar el contexto 2D del lienzo para exportar la imagen PNG.'
            )
          );
          return;
        }

        // Pintamos primero el fondo sólido del tema (blanco para LaTeX en modo Claro, oscuro en modo Oscuro).
        contexto.fillStyle = colorFondoCanvas;
        contexto.fillRect(0, 0, anchoSalida, altoSalida);
        contexto.drawImage(imagen, 0, 0, anchoSalida, altoSalida);

        lienzo.toBlob((pngBlob) => {
          if (pngBlob === null) {
            reject(
              new Error(
                'No se pudo generar el archivo PNG a partir del diagrama SVG.'
              )
            );
            return;
          }

          const pngUrl = URL.createObjectURL(pngBlob);
          try {
            dispararDescargaUrl(pngUrl, archivoFinal);
            resolve();
          } finally {
            URL.revokeObjectURL(pngUrl);
          }
        }, 'image/png');
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(svgUrl);
      }
    };

    imagen.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      reject(
        new Error(
          'No se pudo cargar el diagrama SVG para convertirlo en imagen PNG.'
        )
      );
    };

    imagen.src = svgUrl;
  });
}
