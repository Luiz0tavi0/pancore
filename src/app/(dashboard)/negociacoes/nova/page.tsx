import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import { CreateNegotiationForm } from "@/features/negociacoes/create-negotiation-form";
import { getAvailableStates } from "@/server/repositories/operations";
import { loadCurrentProfile } from "@/server/services/current-user";

export const metadata: Metadata = {
  title: "Nova negociação",
};

export default async function NewNegotiationPage() {
  const [profileResult, statesResult] = await Promise.all([
    loadCurrentProfile(),
    getAvailableStates(),
  ]);

  if (profileResult.status === "unauthenticated") redirect("/login");

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeading
        breadcrumbs={[
          { label: "Início", href: "/inicio" },
          { label: "Negociações", href: "/negociacoes" },
          { label: "Nova negociação" },
        ]}
        description="Registre os dados do cliente e do veículo para acompanhar uma nova oportunidade."
        title="Nova negociação"
      />

      {profileResult.status !== "ready" ? (
        <Notice tone="error">
          Não foi possível confirmar seu perfil. Atualize a página ou entre novamente.
        </Notice>
      ) : !profileResult.profile.base_id ? (
        <Notice tone="warning">
          Seu perfil ainda não possui uma base associada. Solicite o ajuste ao administrador antes de iniciar uma negociação.
        </Notice>
      ) : statesResult.status === "error" ? (
        <Notice tone="error">{statesResult.message}</Notice>
      ) : statesResult.data.length === 0 ? (
        <Notice tone="warning">
          Não há UFs disponíveis para atendimento no momento. Tente novamente mais tarde.
        </Notice>
      ) : (
        <CreateNegotiationForm availableStates={statesResult.data} />
      )}
    </div>
  );
}
