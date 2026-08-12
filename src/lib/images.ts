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
  // Pendiente: fotografías reales de Meli en public/images/meli/ (§3.10).
  // Hasta entonces cada una cae al placeholder de AtmosphericImage.
  meliPhotos: [
    {
      src: "/images/meli/meli-1.jpg",
      alt: "Meli, foto 1",
      treatment: "portrait",
      focal: "center",
    },
    {
      src: "/images/meli/meli-2.jpg",
      alt: "Meli, foto 2",
      treatment: "portrait",
      focal: "center",
    },
    {
      src: "/images/meli/meli-3.jpg",
      alt: "Meli, foto 3",
      treatment: "portrait",
      focal: "center",
    },
    {
      src: "/images/meli/meli-4.jpg",
      alt: "Meli, foto 4",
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
