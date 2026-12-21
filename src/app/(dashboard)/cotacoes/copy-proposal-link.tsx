"use client";

import { useState } from "react";

export function CopyProposalLink({ path }: { path: string }) {
  const [feedback, setFeedback] = useState("");

  async function copyLink() {
    try {
      const url = new URL(path, window.location.origin);
      await navigator.clipboard.writeText(url.href);
      setFeedback("Link copiado.");
    } catch {
      setFeedback("Não foi possível copiar o link.");
    }
    setTimeout(() => setFeedback(""), 2000);
  }

  return (
    <div className="relative inline-flex h-8 items-center">
      <button
        className="text-sm text-muted hover:text-institutional"
        onClick={copyLink}
        type="button"
      >
        Copiar
      </button>
      <span
        className="pointer-events-none absolute left-1/2 top-6 mt-0.5 -translate-x-1/2 whitespace-nowrap text-xs text-muted"
        role="status"
      >
        {feedback}
      </span>
    </div>
  );
}