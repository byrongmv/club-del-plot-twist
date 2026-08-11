import Link from "next/link";
import ReviewForm from "@/components/admin/ReviewForm";
import { saveReview } from "./actions";

export default function NuevaResenaPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link
        href="/admin"
        className="text-sm text-sand transition-colors duration-300 hover:text-cream"
      >
        ← Volver al panel
      </Link>

      <div className="mt-6 mb-12">
        <p className="text-xs tracking-[0.3em] text-sand uppercase">
          Escritorio de Meli
        </p>
        <h1 className="mt-3 font-display text-4xl text-cream">
          Nueva reseña<sup className="text-lg text-gold">✦</sup>
        </h1>
      </div>

      <ReviewForm mode="create" action={saveReview} />
    </div>
  );
}
