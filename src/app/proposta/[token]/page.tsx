
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database.types";

export const instant = false;

type PublicPlan = {
    plano?: string;
    nome?: string;
    selecionado?: boolean;
    mensalidade_final_centavos?: number;
    adesao_final_centavos?: number;
    servicos?: string[];
};

type PublicSnapshot = {
    cliente?: {
        nome?: string;
    };
    veiculo?: {
        tipo?: string;
        marca?: string;
        modelo?: string;
        ano_modelo?: number | null;
    };
    fipe?: {
        valor_centavos?: number;
    };
    cotacao?: {
        status?: string;
        regional?: string;
        tabela?: string;
        categoria?: string | null;
        participacao?: {
            valor_centavos?: number;
            percentual_bps?: number;
        };
        planos?: PublicPlan[];
        motivo?: string;
    };
};

type PublicProposal = {
    valida_ate: string;
    snapshot: PublicSnapshot;
};

function isRecord(value: Json): value is { [key: string]: Json | undefined } {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parsePublicProposal(value: Json): PublicProposal | null {
    if (!isRecord(value)) return null;

    const validaAte = value.valida_ate;
    const snapshot = value.snapshot;

    if (typeof validaAte !== "string" || !snapshot || !isRecord(snapshot)) {
        return null;
    }

    return {
        valida_ate: validaAte,
        snapshot: snapshot as unknown as PublicSnapshot,
    };
}

function money(value?: number): string {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
    }).format((value ?? 0) / 100);
}

function getTodayInSaoPaulo(): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());
}

function formatDate(value: string): string {
    const [year, month, day] = value.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString("pt-BR");
}

export default async function PublicProposalPage({
    params,
}: {
    params: Promise<{ token: string }>;
}) {
    const { token } = await params;

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
        notFound();
    }

    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.rpc("open_public_proposal", {
        p_token: token,
    });

    if (error || !data) {
        notFound();
    }

    const proposal = parsePublicProposal(data);

    if (!proposal) {
        notFound();
    }

    const expired = proposal.valida_ate < getTodayInSaoPaulo();

    if (expired) {
        return (
            <main className="mx-auto max-w-3xl p-6">
                <h1 className="text-2xl font-bold">Proposta expirada</h1>

                <p className="mt-3 text-gray-600">
                    Esta proposta não está mais dentro do prazo de validade.
                </p>
            </main>
        );
    }

    const snapshot = proposal.snapshot;
    const cotacao = snapshot.cotacao;
    const planos = cotacao?.planos ?? [];

    const planoEscolhido = planos.find((plano) => plano.selecionado);

    return (
        <main className="mx-auto min-h-screen max-w-4xl bg-white p-5 text-gray-900 sm:p-10">
            <header className="border-b pb-6">
                <p className="text-sm font-semibold uppercase tracking-widest text-blue-700">
                    Pancore - VERTICE Proteção Veicular
                </p>

                <h1 className="mt-4 text-3xl font-bold">
                    Proposta de proteção veicular
                </h1>

                <p className="mt-2 text-sm text-gray-500">
                    Válida até {formatDate(proposal.valida_ate)}
                </p>
            </header>

            <section className="grid gap-5 border-b py-6 sm:grid-cols-2">
                <div>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                        Cliente
                    </p>

                    <p className="mt-1 font-semibold">
                        {snapshot.cliente?.nome ?? "Cliente"}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                        Veículo
                    </p>

                    <p className="mt-1 font-semibold">
                        {[
                            snapshot.veiculo?.marca,
                            snapshot.veiculo?.modelo,
                            snapshot.veiculo?.ano_modelo,
                        ]
                            .filter(Boolean)
                            .join(" ") || "Não informado"}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                        Valor FIPE
                    </p>

                    <p className="mt-1 font-semibold">
                        {money(snapshot.fipe?.valor_centavos)}
                    </p>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase text-gray-500">
                        Regional
                    </p>

                    <p className="mt-1 font-semibold">
                        {cotacao?.regional ?? "Não informada"}
                    </p>
                </div>
            </section>

            {cotacao?.status === "fora_da_tabela" ? (
                <section className="py-8">
                    <h2 className="text-xl font-bold">
                        Veículo fora da tabela
                    </h2>

                    <p className="mt-2 text-gray-600">
                        Não foi possível disponibilizar planos para este veículo.
                    </p>

                    <p className="mt-2 font-medium">
                        Motivo: {cotacao.motivo ?? "Não informado"}
                    </p>
                </section>
            ) : (
                <>
                    <section className="py-8">
                        <h2 className="mb-5 text-xl font-bold">
                            Planos disponíveis
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-2">
                            {planos.map((plano, index) => (
                                <article
                                    key={`${plano.plano ?? "plano"}-${index}`}
                                    className={`rounded-xl border p-5 ${plano.selecionado
                                        ? "border-blue-700 bg-blue-50"
                                        : "border-gray-200"
                                        }`}
                                >
                                    {plano.selecionado && (
                                        <p className="mb-2 text-xs font-bold uppercase text-blue-700">
                                            Plano escolhido
                                        </p>
                                    )}

                                    <h3 className="text-lg font-bold">
                                        {plano.nome ?? plano.plano ?? "Plano"}
                                    </h3>

                                    <p className="mt-4 text-2xl font-bold">
                                        {money(plano.mensalidade_final_centavos)}

                                        <span className="text-sm font-normal text-gray-500">
                                            /mês
                                        </span>
                                    </p>

                                    <p className="mt-2 text-sm text-gray-600">
                                        Adesão: {money(plano.adesao_final_centavos)}
                                    </p>

                                    {plano.servicos && plano.servicos.length > 0 && (
                                        <ul className="mt-5 space-y-2 text-sm text-gray-700">
                                            {plano.servicos.map((servico, serviceIndex) => (
                                                <li key={`${serviceIndex}-${servico}`}>
                                                    • {servico}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </article>
                            ))}
                        </div>
                    </section>

                    {planoEscolhido && (
                        <section className="rounded-xl bg-gray-50 p-5">
                            <h2 className="font-bold">
                                Resumo do plano escolhido
                            </h2>

                            <p className="mt-3">
                                Plano:{" "}
                                <strong>
                                    {planoEscolhido.nome ?? planoEscolhido.plano}
                                </strong>
                            </p>

                            <p className="mt-2">
                                Mensalidade:{" "}
                                <strong>
                                    {money(planoEscolhido.mensalidade_final_centavos)}
                                </strong>
                            </p>

                            <p className="mt-2">
                                Adesão:{" "}
                                <strong>
                                    {money(planoEscolhido.adesao_final_centavos)}
                                </strong>
                            </p>
                        </section>
                    )}
                </>
            )}

            <footer className="mt-10 border-t pt-5 text-center text-xs text-gray-500">
                Proposta gerada eletronicamente. Os valores e condições apresentados
                correspondem ao momento da cotação.
            </footer>
        </main>
    );
}
