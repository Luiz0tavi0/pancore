import { isValidElement, Suspense } from "react";
import { describe, expect, it, vi } from "vitest";

const { ioMock, getNegotiationsOverviewMock, loadCurrentProfileMock } = vi.hoisted(() => ({
  ioMock: vi.fn(),
  getNegotiationsOverviewMock: vi.fn(),
  loadCurrentProfileMock: vi.fn(),
}));

vi.mock("next/cache", () => ({ io: ioMock }));
vi.mock("@/server/repositories/operations", () => ({
  getNegotiationsOverview: getNegotiationsOverviewMock,
  formatCommercialDate: vi.fn(),
  getStageLabel: vi.fn(),
}));
vi.mock("@/server/services/current-user", () => ({ loadCurrentProfile: loadCurrentProfileMock }));
vi.mock("@/features/negociacoes/actions", () => ({ changeNegotiationStage: vi.fn() }));

import NegotiationsPage from "@/app/(dashboard)/negociacoes/page";

describe("renderização da página de negociações", () => {
  it("espera o momento da requisição antes de acessar o Supabase", async () => {
    let resume = () => {};
    ioMock.mockReturnValueOnce(new Promise<void>((resolve) => { resume = resolve; }));
    getNegotiationsOverviewMock.mockResolvedValueOnce({ status: "ok", data: [] });
    loadCurrentProfileMock.mockResolvedValueOnce({ status: "ready", profile: { base_id: null } });

    const page = NegotiationsPage({ searchParams: Promise.resolve({}) });
    expect(page.type).toBe(Suspense);
    const content = page.props.children;
    expect(isValidElement(content)).toBe(true);
    const renderedContent = content.type(content.props);
    expect(ioMock).toHaveBeenCalledOnce();
    expect(getNegotiationsOverviewMock).not.toHaveBeenCalled();
    expect(loadCurrentProfileMock).not.toHaveBeenCalled();

    resume();
    await renderedContent;
    expect(getNegotiationsOverviewMock).toHaveBeenCalledOnce();
    expect(loadCurrentProfileMock).toHaveBeenCalledOnce();
  });
});
