import { IMAGES } from "@/lib/images";
import type { Review } from "@/lib/types";

export const MOCK_REVIEWS: Review[] = [
  {
    slug: "los-siete-maridos-de-evelyn-hugo",
    title: "Los siete maridos de Evelyn Hugo",
    author: "Taylor Jenkins Reid",
    mediaType: "libro",
    rating: 4.5,
    cover: IMAGES.reviewCovers["evelyn-hugo"],
  },
  {
    slug: "interstellar",
    title: "Interstellar",
    author: "Christopher Nolan",
    mediaType: "pelicula",
    rating: 4,
    cover: IMAGES.reviewCovers.interstellar,
  },
  {
    slug: "la-hipotesis-del-amor",
    title: "La hipótesis del amor",
    author: "Ali Hazelwood",
    mediaType: "libro",
    rating: 4,
    cover: IMAGES.reviewCovers["hipotesis-del-amor"],
  },
  {
    slug: "el-club-de-la-pelea",
    title: "El club de la pelea",
    author: "David Fincher",
    mediaType: "pelicula",
    rating: 4.5,
    cover: IMAGES.reviewCovers["club-de-la-pelea"],
  },
];
