import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";

// Defensa en profundidad (CLAUDE.md §4.2: "middleware + verificación en
// Server Component"): src/proxy.ts ya bloquea /admin/** a nivel de edge,
// pero esta capa vuelve a verificar sesión + is_admin() aquí, en el
// servidor, antes de renderizar cualquier hijo. Vive en el route group
// (protected) — que no aparece en la URL — para que /admin/login, un
// hermano fuera de este grupo, quede fuera del guard y no cause un loop
// de redirect hacia sí mismo.
export default async function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (!isAdmin) {
    redirect("/admin/login");
  }

  return <>{children}</>;
}
