import { IMAGES } from "@/lib/images";
import type { Review } from "@/lib/types";

export const MOCK_REVIEWS: Review[] = [
  {
    title: "Los siete maridos de Evelyn Hugo",
    author: "Taylor Jenkins Reid",
    mediaType: "libro",
    rating: 4.5,
    cover: IMAGES.reviewCovers["evelyn-hugo"],
  },
  {
    title: "Interstellar",
    author: "Christopher Nolan",
    mediaType: "pelicula",
    rating: 4,
    cover: IMAGES.reviewCovers.interstellar,
  },
  {
    title: "La hipótesis del amor",
    author: "Ali Hazelwood",
    mediaType: "libro",
    rating: 4,
    cover: IMAGES.reviewCovers["hipotesis-del-amor"],
  },
  {
    title: "El club de la pelea",
    author: "David Fincher",
    mediaType: "pelicula",
    rating: 4.5,
    cover: IMAGES.reviewCovers["club-de-la-pelea"],
  },
];
