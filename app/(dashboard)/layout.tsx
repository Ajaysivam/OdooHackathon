"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { usePLM } from "@/lib/plm-context";
import { Sidebar } from "@/components/plm/sidebar";
import { MotionProvider } from "@/components/plm/motion-provider";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, user } = usePLM();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/");
      return;
    }

    // Role-based route protection
    if (user?.role === "Operations User" && (pathname.startsWith("/eco") || pathname.startsWith("/reports") || pathname.startsWith("/settings"))) {
      router.push("/dashboard");
    } else if (user?.role === "Engineering User" && (pathname.startsWith("/settings") || pathname.startsWith("/reports"))) {
      router.push("/dashboard");
    } else if (user?.role === "Approver" && pathname.startsWith("/settings")) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, user, pathname, router]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-primary/5 blur-[120px] rounded-full" />
        <div className="absolute top-[40%] -right-[10%] w-[30%] h-[50%] bg-primary/5 blur-[100px] rounded-full" />
      </div>

      <Sidebar />
      <main className="pl-64 min-h-screen flex flex-col relative z-10">
        <MotionProvider>
          {children}
        </MotionProvider>
      </main>
    </div>
  );
}
