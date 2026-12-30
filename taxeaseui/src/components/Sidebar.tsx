"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Leaf, LayoutDashboard, FileCheck2, FileText, Table2, Scale, MessageSquare, LogOut } from "lucide-react";

const NAV = [
  { name: "Home", href: "/", Icon: LayoutDashboard },
  { name: "Form check", href: "/check", Icon: FileCheck2 },
  { name: "Form 16", href: "/upload", Icon: FileText },
  { name: "Mapping", href: "/mapping", Icon: Table2 },
  { name: "Tax regimes", href: "/regime", Icon: Scale },
  { name: "Assistant", href: "/assistant", Icon: MessageSquare },
];

/** Left-hand menu on wide screens; a brand bar with a scrolling row of links on phones. */
export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("taxease_user");
      if (raw) setName(JSON.parse(raw).name ?? "");
    } catch {}
  }, []);

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("taxease_user");
    sessionStorage.removeItem("taxease_ocr_result"); // the next user of this tab must not see these figures
    sessionStorage.removeItem("taxease_itr");
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="flex flex-wrap items-center gap-x-3 border-b border-rule bg-surface px-4 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-x-0 lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
      <Link href="/" className="flex h-16 items-center gap-3 lg:h-auto lg:px-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
          <Leaf className="size-5" aria-hidden />
        </span>
        <span className="flex flex-col leading-tight">
          <span className="text-base font-semibold tracking-tight">TaxEase</span>
          <span className="text-xs text-muted">AY 2026-27</span>
        </span>
      </Link>

      <nav
        className="order-last flex w-full gap-1 overflow-x-auto pb-3 lg:order-none lg:mt-8 lg:w-auto lg:flex-col lg:overflow-visible lg:pb-0"
        aria-label="Main"
      >
        {NAV.map(({ name: label, href, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-10 shrink-0 items-center gap-3 rounded-lg px-3 text-sm transition-smooth ${
                active
                  ? "bg-primary-light font-medium text-primary-dark"
                  : "text-muted hover:bg-primary-tint hover:text-foreground"
              }`}
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-2 lg:ml-0 lg:mt-auto lg:flex-col lg:items-stretch lg:border-t lg:border-rule lg:pt-4">
        {name && (
          <p className="hidden items-center gap-3 px-2 lg:flex">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-medium text-primary-dark"
            >
              {name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 truncate text-sm font-medium">{name}</span>
          </p>
        )}
        <button type="button" onClick={signOut} className="pill lg:justify-start lg:border-transparent lg:bg-transparent">
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </div>
    </aside>
  );
}
