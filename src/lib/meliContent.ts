// Contenido de ejemplo (§3.9): Meli lo reemplaza editando este archivo
// directamente — la página es estática, no hace falta panel de edición.

export const MELI_HERO = {
  eyebrow: "Mi club",
  title: "Hola, soy Meli",
  subtitle: "La voz detrás de cada reseña de este club.",
};

export type MeliSection = {
  heading: string;
  paragraphs: string[];
};

export const MELI_SECTIONS: MeliSection[] = [
  {
    heading: "Mi historia",
    paragraphs: [
      "Empecé anotando lo que sentía después de cada libro o película en un cuaderno que nadie más leía. Con el tiempo esas notas se volvieron más largas, más honestas, y me di cuenta de que quería compartirlas.",
      "No soy crítica de formación — soy lectora y espectadora antes que nada. Lo que escribo aquí es lo que le contaría a una amiga después de terminar algo que me movió el piso.",
    ],
  },
  {
    heading: "Qué es este proyecto",
    paragraphs: [
      "El Club del Plot Twist es un espacio con una sola voz curatorial: la mía. Cada reseña lleva mi nombre o el alias que elija, mi calificación y mi texto completo, sin editar por nadie más.",
      "Lo que sí es compartido es la conversación alrededor: cualquiera puede leer, calificar y comentar sin necesidad de crear una cuenta.",
    ],
  },
  {
    heading: "Mi visión",
    paragraphs: [
      "Quiero que este club sea un lugar donde las historias se queden dando vueltas un rato más después de cerrarse el libro o apagarse los créditos.",
      "Mi propósito no es tener la última palabra sobre nada, sino abrir la conversación. Si una reseña te hace releer un libro con otros ojos o discutir una película con alguien, ya cumplió su objetivo.",
    ],
  },
];
