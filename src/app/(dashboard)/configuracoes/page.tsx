import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Settings2 } from "lucide-react";
import { Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import { loadCurrentProfile } from "@/server/services/current-user";

export const metadata: Metadata = {
  title: "Configurações",
};

export default async function SettingsPage() {
  const result = await loadCurrentProfile();
  if (result.status !== "ready") redirect("/login");
  if (result.profile.role !== "administrador") {
    redirect("/inicio?reason=forbidden");
  }

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeading
        breadcrumbs={[
          { label: "Início", href: "/inicio" },
          { label: "Configurações" },
        ]}
        description="Área administrativa protegida para as configurações comerciais do Pancore."
        title="Configurações"
      />
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <span className="flex size-12 items-center justify-center rounded-xl bg-blue-50 text-institutional">
          <Settings2 aria-hidden="true" size={23} />
        </span>
        <h2 className="mt-5 text-lg font-semibold">Acesso administrativo confirmado</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          As telas de manutenção de regionais, bases, serviços, planos e tabelas comerciais ainda não fazem parte desta etapa. Nenhum cadastro foi simulado.
        </p>
        <div className="mt-5 max-w-2xl">
          <Notice tone="info">
            A autorização é verificada no servidor usando o campo <code className="rounded bg-white/70 px-1 py-0.5">profiles.role</code>; ocultar este item na navegação não é a única proteção.
          </Notice>
        </div>
      </section>
    </div>
  );
}
