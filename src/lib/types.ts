import type { ImageAsset } from "@/lib/images";

export type MediaType = "libro" | "pelicula";

export type Review = {
  title: string;
  author: string;
  mediaType: MediaType;
  rating: number;
  cover: ImageAsset;
};

export type ActivityItem = {
  line1: string;
  workTitle: string;
  time: string;
  avatar: ImageAsset;
};
