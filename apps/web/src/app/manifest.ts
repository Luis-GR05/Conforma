import type { MetadataRoute } from "next";

/** La app se instala desde el navegador y abre directamente en el acceso, sin la web comercial. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app",
    name: "Conforma · Control horario",
    short_name: "Conforma",
    description: "Ficha tu jornada y tus desplazamientos desde el móvil.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fafafa",
    theme_color: "#fafafa",
    lang: "es",
    categories: ["business", "productivity"],
    icons: [
      { src: "/brand/icono-app-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icono-app-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icono-app-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
