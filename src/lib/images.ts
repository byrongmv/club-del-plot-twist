export type Treatment =
  | "hero"
  | "card"
  | "cover"
  | "avatar"
  | "portrait"
  | "none";

export type ImageAsset = {
  src: string;
  alt: string;
  credit?: string;
  creditUrl?: string;
  treatment?: Treatment;
  focal?: string;
};

export const IMAGES = {
  heroBackground: {
    src: "/images/hero/hero-main.jpg",
    alt: "Mujer leyendo un libro bajo una lámpara cálida en una habitación en penumbra",
    credit: "Foto de Shixart1985 — Wikimedia Commons (CC BY 2.0)",
    creditUrl:
      "https://commons.wikimedia.org/wiki/File:Middle-aged_businesswoman_reading_a_book_under_warm_light_in_a_quiet_room_during_evening_hours,_surrounded_by_notebooks_and_a_cozy_atmosphere.jpg",
    treatment: "hero",
    focal: "center 40%",
  },
  bookCardBackground: {
    src: "/images/cards/books-bg.jpg",
    alt: "Estantería de libros en una librería de segunda mano",
    credit: "Foto de Nick-D — Wikimedia Commons (CC BY-SA 4.0)",
    creditUrl:
      "https://commons.wikimedia.org/wiki/File:Interior_of_Cantys_Bookshop_July_2022.jpg",
    treatment: "card",
    focal: "center",
  },
  movieCardBackground: {
    src: "/images/cards/movies-bg.jpg",
    alt: "Sala de cine vacía con la pantalla encendida",
    credit: "Foto de Famartin — Wikimedia Commons (CC BY-SA 4.0)",
    creditUrl:
      "https://commons.wikimedia.org/wiki/File:2017-10-19_15_21_12_Empty_movie_theater_at_the_AMC_Worldgate_9_Theater_in_Herndon,_Fairfax_County,_Virginia.jpg",
    treatment: "card",
    focal: "center",
  },
  recommendationCover: {
    src: "/images/covers/recommendation-placeholder.jpg",
    alt: "Portada de la recomendación del club",
    credit: "Open Library Covers API",
    treatment: "cover",
    focal: "center",
  },
  // Carrusel de Meli (§3.10). Tres fotos reales — el mecanismo de 4
  // posiciones (centro + 2 laterales + 1 oculta detrás) colapsa solo a
  // "centro + 2 laterales" con 3 fotos, ver comentario en MeliCarousel.tsx.
  meliPhotos: [
    {
      src: "/images/meli/meli-1.jpeg",
      alt: "Meli leyendo 'Misery' de Stephen King en un sillón azul, con Spider-Man: Across the Spider-Verse de fondo en la televisión",
      treatment: "portrait",
      focal: "center",
    },
    {
      src: "/images/meli/meli-2.jpeg",
      alt: "Meli escribiendo una reseña en la laptop para El Club del Plot Twist, con el celular en la otra mano reproduciendo un video",
      treatment: "portrait",
      focal: "center",
    },
    {
      src: "/images/meli/meli-3.jpeg",
      alt: "Meli de niña comiendo palomitas en una sala de cine en casa, viendo una película de Spider-Man en la pantalla grande",
      treatment: "portrait",
      focal: "center",
    },
  ] satisfies ImageAsset[],
  reviewCovers: {
    "evelyn-hugo": {
      src: "/images/covers/evelyn-hugo.jpg",
      alt: "Portada de 'Los siete maridos de Evelyn Hugo'",
      credit: "Open Library Covers API",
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
      credit: "Open Library Covers API",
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
} satisfies Record<string, ImageAsset | ImageAsset[] | Record<string, ImageAsset>>;
