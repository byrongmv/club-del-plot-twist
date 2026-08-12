import type { ImageAsset } from "@/lib/images";

export type MediaType = "libro" | "pelicula";

export type Review = {
  slug: string;
  title: string;
  author: string;
  mediaType: MediaType;
  rating: number;
  cover: ImageAsset;
};
