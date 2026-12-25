import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-offwhite px-6 py-24 text-ink">
      {/* Subtle editorial grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #111111 1px, transparent 1px), linear-gradient(to bottom, #111111 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/70 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.22em] text-ink/70 backdrop-blur-md">
          <Compass className="h-3.5 w-3.5" />
          Error 404
        </span>

        <h1 className="font-serif text-[clamp(4.5rem,14vw,9rem)] font-normal leading-none tracking-tightest text-ink">
          404
        </h1>

        <h2 className="mt-4 text-xl font-medium tracking-tight text-ink sm:text-2xl">
          This page could not be found.
        </h2>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/65 sm:text-base">
          The drop or route you&apos;re looking for doesn&apos;t exist or has been moved. Head back to the main collection to continue exploring.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-offwhite transition-transform duration-200 hover:-translate-y-0.5 hover:bg-ink/90"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <Link
            href="/#product-showcase"
            className="inline-flex items-center rounded-full border border-ink/20 bg-white/70 px-6 py-3 text-sm font-medium text-ink backdrop-blur-md transition-colors duration-200 hover:border-ink/40 hover:bg-white"
          >
            Explore Collection
          </Link>
        </div>
      </div>
    </main>
  );
}
