//src/app/(dashboard)/configuracoes/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Settings2 } from "lucide-react";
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
        description="Gerencie as configurações comerciais da operação."
        title="Configurações"
      />
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <span className="flex size-12 items-center justify-center rounded-xl bg-blue-50 text-institutional">
          <Settings2 aria-hidden="true" size={23} />
        </span>
        <h2 className="mt-5 text-lg font-semibold">Gestão comercial</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          As opções de configuração comercial estarão disponíveis aqui em breve.
        </p>
      </section>
    </div>
  );
}
