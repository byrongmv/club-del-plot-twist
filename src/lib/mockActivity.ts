import { IMAGES } from "@/lib/images";
import type { ActivityItem } from "@/lib/types";

export const MOCK_ACTIVITY: ActivityItem[] = [
  {
    line1: "Sofía comentó en la reseña de",
    workTitle: "Los juegos del hambre",
    time: "Hace 2 horas",
    avatar: IMAGES.avatars.sofia,
  },
  {
    line1: "Andrés agregó una nueva",
    workTitle: "reseña de El Padrino",
    time: "Hace 5 horas",
    avatar: IMAGES.avatars.andres,
  },
  {
    line1: "Valeria recomendó",
    workTitle: "Orgullo y prejuicio",
    time: "Hace 1 día",
    avatar: IMAGES.avatars.valeria,
  },
];
