"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/authSchema";

export type LoginState = { error: string | null };

const GENERIC_ERROR = "Credenciales incorrectas";

export async function login(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  // Formato inválido (correo mal escrito, contraseña vacía) recibe el mismo
  // mensaje genérico que unas credenciales que sí tienen formato válido
  // pero no existen: revelar la diferencia permitiría enumerar cuentas.
  if (!parsed.success) {
    return { error: GENERIC_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: GENERIC_ERROR };
  }

  redirect("/admin");
}
