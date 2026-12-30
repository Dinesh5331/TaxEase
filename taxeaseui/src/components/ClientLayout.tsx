"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";

const AUTH_PATHS = ["/login", "/signup"];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Sign-in and sign-up pages stand alone.
  if (AUTH_PATHS.includes(pathname)) return <>{children}</>;

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar />
      <main className="mx-auto w-full min-w-0 max-w-6xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
