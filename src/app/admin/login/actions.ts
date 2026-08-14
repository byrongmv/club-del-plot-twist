"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/authSchema";
import { getClientIp } from "@/lib/ipHash";
import { loginPerMinuteLimit } from "@/lib/rateLimit";

export type LoginState = { error: string | null };

const GENERIC_ERROR = "Credenciales incorrectas";

export async function login(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // Todo lo de acá adentro toca red (Upstash, Supabase) y nunca debe
  // escapar como excepción — un throw tumbaría la página de login entera
  // en vez de mostrar un error en el formulario. `redirect()` queda FUERA
  // de este bloque a propósito: internamente lanza una excepción especial
  // que Next.js necesita ver propagarse sin que un catch la intercepte.
  try {
    // Rate limiting (§3.7b, §4.4): 5/min por IP. Mensaje distinto del
    // genérico de credenciales — esto no es sobre si la cuenta existe.
    const ip = await getClientIp();
    const { success: withinLimit } = await loginPerMinuteLimit().limit(ip);
    if (!withinLimit) {
      return {
        error: "Demasiados intentos. Espera un momento y vuelve a intentarlo.",
      };
    }

    const parsed = loginSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    // Formato inválido (correo mal escrito, contraseña vacía) recibe el
    // mismo mensaje genérico que unas credenciales que sí tienen formato
    // válido pero no existen: revelar la diferencia permitiría enumerar
    // cuentas.
    if (!parsed.success) {
      return { error: GENERIC_ERROR };
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      return { error: GENERIC_ERROR };
    }
  } catch (err) {
    console.error("login error:", err);
    return { error: "No se pudo iniciar sesión. Intenta de nuevo." };
  }

  redirect("/admin");
}
