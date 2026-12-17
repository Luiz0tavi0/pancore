"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import { getSafeInternalPath } from "@/lib/safe-internal-path";
import { loginSchema } from "./login-schema";

export type LoginActionState = { error: string | null };

function getFriendlyLoginError(error: { code?: string; message: string }): string {
  if (error.code === "invalid_credentials") {
    return "E-mail ou senha inválidos.";
  }
  if (error.code === "email_not_confirmed") {
    return "Confirme seu e-mail antes de entrar.";
  }
  if (error.code === "over_request_rate_limit") {
    return "Muitas tentativas. Aguarde um momento e tente novamente.";
  }
  return "Não foi possível entrar. Verifique seus dados e tente novamente.";
}

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Verifique os campos informados." };
  }
  if (!getPublicSupabaseConfig().configured) {
    return { error: "O serviço de autenticação não está configurado neste ambiente." };
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  console.log("[AUTH DEBUG]", {
    email: parsed.data.email,
    emailLength: parsed.data.email.length,
    passwordLength: parsed.data.password.length,
  });
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  // if (error) return { error: getFriendlyLoginError(error) };
  if (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("[AUTH LOGIN ERROR]", {
        name: error.name,
        code: error.code,
        message: error.message,
        status: error.status,
      });
    }

    return { error: getFriendlyLoginError(error) };
  }

  const nextPath = formData.get("next");
  redirect(
    getSafeInternalPath(typeof nextPath === "string" ? nextPath : null),
  );
}

export async function logoutAction(): Promise<void> {
  if (!getPublicSupabaseConfig().configured) {
    redirect("/login?error=configuration");
  }

  const supabase = await createSupabaseServerClient({ writeCookies: true });
  const { error } = await supabase.auth.signOut();
  if (error) redirect("/inicio?logout_error=1");
  redirect("/login?logged_out=1");
}
