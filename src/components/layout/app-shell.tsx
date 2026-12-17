"use client";

import {
  BarChart3,
  ChevronRight,
  FileClock,
  Home,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { logoutAction } from "@/features/auth/actions";
import type { Profile } from "@/types/database.types";

interface AppShellProps {
  children: ReactNode;
  profile: Profile;
  email: string | null;
  baseName: string | null;
}

const baseNavigation = [
  { href: "/inicio", label: "Início", icon: Home },
  { href: "/negociacoes", label: "Negociações", icon: BarChart3 },
  { href: "/cotacoes", label: "Cotações", icon: FileClock },
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("pt-BR") ?? "")
    .join("");
}

export function AppShell({ children, profile, email, baseName }: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdministrator = profile.role === "administrador";
  const navigation = isAdministrator
    ? [...baseNavigation, { href: "/configuracoes", label: "Configurações", icon: Settings }]
    : baseNavigation;
  const roleLabel = isAdministrator ? "Administrador" : "Vendedor";

  function renderNavigation(mobile = false) {
    return (
      <nav aria-label="Navegação principal" className="mt-8 flex-1 space-y-1">
        {navigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                active
                  ? "bg-white/15 text-white"
                  : "text-blue-100 hover:bg-white/10 hover:text-white"
              } ${collapsed && !mobile ? "justify-center px-2" : ""}`}
              href={href}
              key={href}
              onClick={() => mobile && setMobileOpen(false)}
              title={collapsed && !mobile ? label : undefined}
            >
              <Icon aria-hidden="true" className="shrink-0" size={19} strokeWidth={1.9} />
              {(!collapsed || mobile) && <span className="truncate">{label}</span>}
              {active && (!collapsed || mobile) && (
                <span className="ml-auto size-1.5 rounded-full bg-green" />
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  function renderBrand(mobile = false) {
    return (
      <div className={`flex h-14 items-center ${collapsed && !mobile ? "justify-center" : "gap-3 px-1"}`}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-green">
          <ShieldCheck aria-hidden="true" size={23} strokeWidth={1.8} />
        </span>
        {(!collapsed || mobile) && (
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-wide text-white">Pancore</p>
            <p className="truncate text-[11px] text-blue-200">Vértice Proteção Veicular</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col bg-[#14283F] px-3 py-5 text-white transition-[width] duration-200 lg:flex ${
          collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        {renderBrand()}
        {renderNavigation()}
        <div className={`mt-8 border-t border-white/10 pt-5 text-xs text-blue-200 ${collapsed ? "text-center" : "px-2"}`}>
          {collapsed ? "VPV" : "Proteção para seguir em frente."}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Fechar menu"
            className="absolute inset-0 size-full cursor-default bg-[#0b1725]/55"
            onClick={() => setMobileOpen(false)}
            type="button"
          />
          <aside
            aria-label="Menu principal"
            aria-modal="true"
            className="relative flex h-full w-[min(18rem,calc(100vw-2rem))] flex-col bg-[#14283F] px-4 py-5 text-white shadow-2xl"
            role="dialog"
          >
            <div className="flex items-center justify-between">
              {renderBrand(true)}
              <button
                aria-label="Fechar menu"
                className="flex size-10 items-center justify-center rounded-lg text-blue-100 hover:bg-white/10"
                onClick={() => setMobileOpen(false)}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>
            {renderNavigation(true)}
            <div className="mt-8 border-t border-white/10 px-2 pt-5 text-xs text-blue-200">
              Proteção para seguir em frente.
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              aria-label="Abrir menu"
              className="flex size-10 shrink-0 items-center justify-center rounded-lg text-foreground hover:bg-background lg:hidden"
              onClick={() => setMobileOpen(true)}
              type="button"
            >
              <Menu aria-hidden="true" size={21} />
            </button>
            <button
              aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
              className="hidden size-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-foreground lg:flex"
              onClick={() => setCollapsed((value) => !value)}
              type="button"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" size={19} />
              ) : (
                <PanelLeftClose aria-hidden="true" size={19} />
              )}
            </button>
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-medium">{baseName ?? "Perfil sem base associada"}</p>
              <p className="text-xs text-muted">{roleLabel}</p>
            </div>
          </div>

          <details className="relative shrink-0">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-1 hover:bg-background sm:gap-3 sm:px-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-institutional text-sm font-semibold text-white">
                {getInitials(profile.nome) || "P"}
              </span>
              <span className="hidden max-w-40 text-left sm:block">
                <span className="block truncate text-sm font-medium">{profile.nome}</span>
                <span className="block truncate text-xs text-muted">{email ?? roleLabel}</span>
              </span>
              <ChevronRight aria-hidden="true" className="hidden text-muted sm:block" size={15} />
            </summary>
            <div className="absolute right-0 top-[calc(100%+0.5rem)] z-40 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-surface p-4 shadow-xl">
              <p className="truncate text-sm font-semibold">{profile.nome}</p>
              <p className="mt-1 truncate text-xs text-muted">{email ?? "E-mail indisponível"}</p>
              <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted">
                <p>Perfil: {roleLabel}</p>
                <p>Base: {baseName ?? "Não associada"}</p>
                {profile.whatsapp && <p>WhatsApp: {profile.whatsapp}</p>}
              </div>
              <form action={logoutAction} className="mt-4 border-t border-border pt-3">
                <button className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-sm font-medium text-danger transition-colors hover:bg-red-50" type="submit">
                  <LogOut aria-hidden="true" size={17} />
                  Sair da conta
                </button>
              </form>
            </div>
          </details>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {!profile.base_id && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950" role="status">
              <strong>Base não associada.</strong> Um administrador precisa vincular uma base ao seu perfil antes que você possa iniciar negociações.
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
