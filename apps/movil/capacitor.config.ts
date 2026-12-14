import type { CapacitorConfig } from "@capacitor/cli";

/**
 * La app abre la web de Conforma de la empresa (la que vende la licencia la aloja en su dominio).
 * La dirección se fija al compilar con CONFORMA_URL, por ejemplo https://fichajes.miempresa.es
 */
const url = (process.env.CONFORMA_URL ?? "").replace(/\/+$/, "");
if (process.env.CONFORMA_REQUIRE_URL === "1" && !/^https:\/\//.test(url)) {
  throw new Error("Falta CONFORMA_URL con la dirección https de la web de Conforma.");
}

const config: CapacitorConfig = {
  appId: "es.conforma.app",
  appName: "Conforma",
  webDir: "www",
  backgroundColor: "#fafafa",
  server: url
    ? {
        url: `${url}/app`,
        errorPath: "sin-conexion.html",
        cleartext: false,
      }
    : undefined,
  android: {
    // Sin esto Android corta las posiciones a los cinco minutos en segundo plano.
    useLegacyBridge: true,
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_conforma",
      iconColor: "#16A34A",
    },
  },
};

export default config;
