/** Error con un mensaje apto para mostrar al usuario en la página de resultado. */
export class ScanError extends Error {
  constructor(
    readonly userMessage: string,
    options?: { cause?: unknown },
  ) {
    super(userMessage, options);
    this.name = "ScanError";
  }
}

export const SCAN_ERRORS = {
  unreachable: "No hemos podido abrir la web. Comprueba que está en línea e inténtalo de nuevo.",
  internal: "No se pueden analizar direcciones internas o privadas.",
  robots: "El archivo robots.txt de la web no permite el análisis automático de la página de inicio.",
  timeout: "El análisis ha tardado más de 60 segundos y se ha detenido. Inténtalo de nuevo más tarde.",
  httpStatus: (status: number) => `La web ha respondido con un error (código ${status}) y no se ha podido analizar.`,
  notHtml: "La dirección no devuelve una página web (HTML).",
  unexpected: "Se ha producido un error inesperado durante el análisis. Inténtalo de nuevo más tarde.",
} as const;
