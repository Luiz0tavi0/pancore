import type { LucideIcon } from "lucide-react";

interface NoticeProps {
  children: React.ReactNode;
  tone?: "warning" | "error" | "success" | "info";
}

const noticeStyles = {
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  error: "border-red-200 bg-red-50 text-red-900",
  success: "border-green-200 bg-green-50 text-green-900",
  info: "border-blue-200 bg-blue-50 text-blue-950",
};

export function Notice({ children, tone = "info" }: NoticeProps) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${noticeStyles[tone]}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-5 py-10 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-background text-institutional">
        <Icon aria-hidden="true" size={23} strokeWidth={1.8} />
      </span>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 max-w-lg text-sm leading-6 text-muted">{description}</p>
    </div>
  );
}

export function LoadingRows() {
  return (
    <div aria-label="Carregando" className="space-y-3" role="status">
      <span className="sr-only">Carregando conteúdo</span>
      {Array.from({ length: 4 }, (_, index) => (
        <div
          className="h-16 animate-pulse rounded-xl border border-border bg-surface"
          key={index}
        />
      ))}
    </div>
  );
}
