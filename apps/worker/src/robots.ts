import robotsParser from "robots-parser";

export interface RobotsRules {
  isAllowed(url: string): boolean;
}

const ALLOW_ALL: RobotsRules = { isAllowed: () => true };
const ROBOTS_TIMEOUT_MS = 5000;
const ROBOTS_MAX_BYTES = 500_000;

/**
 * Descarga y aplica robots.txt. Sin archivo, con error o con redirección a otro origen: se permite todo,
 * como hacen los rastreadores habituales. Las redirecciones no se siguen para no salir del host validado.
 */
export async function loadRobots(origin: string, userAgent: string): Promise<RobotsRules> {
  const robotsUrl = new URL("/robots.txt", origin).toString();
  try {
    const response = await fetch(robotsUrl, {
      redirect: "manual",
      headers: { "user-agent": userAgent, accept: "text/plain" },
      signal: AbortSignal.timeout(ROBOTS_TIMEOUT_MS),
    });
    if (!response.ok) return ALLOW_ALL;
    const body = (await response.text()).slice(0, ROBOTS_MAX_BYTES);
    const parser = robotsParser(robotsUrl, body);
    const agent = userAgent.split("/")[0] ?? userAgent;
    return { isAllowed: (url) => parser.isAllowed(url, agent) !== false };
  } catch {
    return ALLOW_ALL;
  }
}
