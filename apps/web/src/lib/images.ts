// Fotografías de Unsplash bajo la Licencia Unsplash (uso libre, sin atribución obligatoria),
// descargadas a 2400 px y servidas desde /public por el optimizador de Next.
// Origen: transporte.jpg (photo-1592805144716), informatica.jpg (photo-1581092919535),
// fotografia.jpg (photo-1601934025804), tren.jpg (photo-1508745453110), conductor.jpg (photo-1600320254374).

export const PHOTOS = {
  transport: {
    src: "/images/transporte.jpg",
    alt: "Camión con las luces encendidas en una autopista al atardecer",
  },
  it: {
    src: "/images/informatica.jpg",
    alt: "Técnico conectando cables en un armario de servidores",
  },
  photo: {
    src: "/images/fotografia.jpg",
    alt: "Fotógrafa con su cámara durante una sesión en exteriores",
  },
  train: {
    src: "/images/tren.jpg",
    alt: "Persona trabajando con un portátil en un tren",
  },
  driver: {
    src: "/images/conductor.jpg",
    alt: "Conductor con el móvil en el soporte del salpicadero",
  },
} as const;
