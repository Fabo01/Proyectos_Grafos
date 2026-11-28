/** Modos visuales disponibles para la interfaz y la exportación de diagramas. */
export type TemaInterfaz = 'oscuro' | 'claro';

/** Tema aplicado por defecto al iniciar el simulador. */
export const TEMA_INICIAL: TemaInterfaz = 'oscuro';

/** Color de fondo sólido que se usa al exportar el diagrama en SVG o PNG. */
export const COLOR_FONDO_EXPORTACION: Record<TemaInterfaz, string> = {
  oscuro: '#0f172a',
  claro: '#ffffff',
};
