import Link from "next/link";
import { BarChart2 } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#080d14] flex flex-col">
      {/* Subtle background */}
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
        <div
          className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] opacity-10 rounded-full"
          style={{
            background: "radial-gradient(ellipse at center, #4c6ef5 0%, transparent 70%)",
            filter: "blur(80px)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      {/* Header */}
      <header className="flex items-center justify-center py-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 group select-none"
          aria-label="Meridian Capital Research"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10 border border-brand-500/20 group-hover:bg-brand-500/20 transition-all">
            <BarChart2 size={17} className="text-brand-400" />
          </div>
          <span className="font-display font-bold tracking-tight leading-none">
            <span className="text-brand-400 text-base">MERIDIAN</span>
            <span className="ml-1.5 text-gold-500 text-base">CAPITAL</span>
          </span>
        </Link>
      </header>

      {/* Main content */}
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center">
        <p className="text-xs text-surface-700">
          &copy; {new Date().getFullYear()} Meridian Capital Research LLC.{" "}
          <Link href="/disclaimer" className="hover:text-surface-500 transition-colors">
            Disclaimer
          </Link>
          {" · "}
          <Link href="/contact" className="hover:text-surface-500 transition-colors">
            Contact
          </Link>
        </p>
      </footer>
    </div>
  );
}
