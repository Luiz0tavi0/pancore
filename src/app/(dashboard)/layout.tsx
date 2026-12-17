//src/app/(dashboard)/layout.tsx
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AppShell } from "@/components/layout/app-shell";
import { logoutAction } from "@/features/auth/actions";
import { Notice } from "@/components/shared/feedback";
import { loadCurrentProfile } from "@/server/services/current-user";

export const instant = false;

export default async function DashboardLayout({
  children,
}: LayoutProps<"/">) {
  await connection();
  const result = await loadCurrentProfile();
  if (result.status === "unauthenticated") redirect("/login");
  if (result.status === "not_configured") redirect("/login?error=configuration");

  if (result.status === "missing_profile" || result.status === "error") {
    const message =
      result.status === "missing_profile"
        ? "Seu usuário autenticado ainda não possui um perfil Pancore. Solicite ao administrador a regularização do cadastro."
        : "Não foi possível carregar seu perfil. Atualize a página ou tente novamente.";
    return (
      <main className="flex min-h-screen items-center justify-center px-4 py-10">
        <section className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-semibold">Acesso indisponível</h1>
          <div className="mt-4">
            <Notice tone="error">{message}</Notice>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-background" href="/inicio">
              Tentar novamente
            </a>
            <form action={logoutAction}>
              <button className="inline-flex min-h-10 items-center rounded-lg bg-institutional px-4 text-sm font-semibold text-white hover:bg-[#1d4a6b]" type="submit">
                Sair
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  return (
    <AppShell
      baseName={result.baseName}
      email={result.email}
      profile={result.profile}
    >
      {children}
    </AppShell>
  );
}
