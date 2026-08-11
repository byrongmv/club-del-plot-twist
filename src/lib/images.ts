export type Treatment = "hero" | "card" | "cover" | "avatar" | "none";

export type ImageAsset = {
  src: string;
  alt: string;
  credit?: string;
  treatment?: Treatment;
  focal?: string;
};

export const IMAGES = {
  heroBackground: {
    src: "/images/hero/hero-main.jpg",
    alt: "Sala de lectura íntima con luz cálida",
    credit: "Foto pendiente — Unsplash",
    treatment: "hero",
    focal: "center 40%",
  },
  bookCardBackground: {
    src: "/images/cards/books-bg.jpg",
    alt: "Estantería de libros en penumbra",
    credit: "Foto pendiente — Unsplash",
    treatment: "card",
    focal: "center",
  },
  movieCardBackground: {
    src: "/images/cards/movies-bg.jpg",
    alt: "Sala de cine vacía con proyector encendido",
    credit: "Foto pendiente — Unsplash",
    treatment: "card",
    focal: "center",
  },
  recommendationCover: {
    src: "/images/covers/recommendation-placeholder.jpg",
    alt: "Portada de la recomendación del club",
    treatment: "cover",
    focal: "center",
  },
  reviewCovers: {
    "evelyn-hugo": {
      src: "/images/covers/evelyn-hugo.jpg",
      alt: "Portada de 'Los siete maridos de Evelyn Hugo'",
      treatment: "cover",
      focal: "center",
    },
    interstellar: {
      src: "/images/covers/interstellar.jpg",
      alt: "Póster de 'Interstellar'",
      treatment: "cover",
      focal: "center",
    },
    "hipotesis-del-amor": {
      src: "/images/covers/hipotesis-del-amor.jpg",
      alt: "Portada de 'La hipótesis del amor'",
      treatment: "cover",
      focal: "center",
    },
    "club-de-la-pelea": {
      src: "/images/covers/club-de-la-pelea.jpg",
      alt: "Póster de 'El club de la pelea'",
      treatment: "cover",
      focal: "center",
    },
  },
  avatars: {
    sofia: {
      src: "/images/avatars/sofia.jpg",
      alt: "Avatar de Sofía",
      treatment: "avatar",
      focal: "center",
    },
    andres: {
      src: "/images/avatars/andres.jpg",
      alt: "Avatar de Andrés",
      treatment: "avatar",
      focal: "center",
    },
    valeria: {
      src: "/images/avatars/valeria.jpg",
      alt: "Avatar de Valeria",
      treatment: "avatar",
      focal: "center",
    },
  },
} satisfies Record<string, ImageAsset | Record<string, ImageAsset>>;
