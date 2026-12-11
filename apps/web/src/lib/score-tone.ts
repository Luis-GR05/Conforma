/** Color de una puntuación de 0 a 100. */
export function scoreTone(score: number): string {
  if (score < 50) return "text-critical";
  if (score < 75) return "text-medium";
  return "text-primary";
}
