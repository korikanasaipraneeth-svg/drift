"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";

export default function AuthShell({
  imageSrc,
  imageAlt,
  topRightLabel,
  eyebrow,
  headline,
  subheadline,
  bottomCaption,
  children,
}) {
  const [mounted, setMounted] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <main className="flex min-h-screen w-full bg-[#faf8f5] text-[#141414]">
      {/* Left Editorial Image Panel */}
      <section className="relative hidden w-1/2 overflow-hidden bg-[#161616] lg:flex lg:flex-col lg:justify-between">
        {/* Background Image with smooth scale & fade-in */}
        <img
          src={imageSrc}
          alt={imageAlt}
          onLoad={() => setImgLoaded(true)}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-1000 ease-out ${
            imgLoaded ? "scale-100 opacity-100" : "scale-105 opacity-0"
          }`}
        />

        {/* Editorial Gradient Overlay */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/45"
          aria-hidden="true"
        />

        {/* Top Bar */}
        <div
          className={`relative z-10 flex items-center justify-between px-10 pt-9 text-white transition-all duration-700 ${
            mounted ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"
          }`}
        >
          <Link href="/" className="text-sm font-semibold tracking-[0.22em] text-white">
            DRIFT
          </Link>
          <span className="text-[11px] font-medium tracking-[0.2em] text-white/75 uppercase">
            {topRightLabel}
          </span>
        </div>

        {/* Bottom Editorial Copy */}
        <div
          className={`relative z-10 px-10 pb-9 text-white transition-all delay-150 duration-700 ${
            mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <div className="mb-4 h-px w-8 bg-white/40" aria-hidden="true" />
          <p className="text-[10px] font-semibold tracking-[0.22em] text-white/75 uppercase">
            {eyebrow}
          </p>
          <h2 className="mt-2.5 max-w-sm text-4xl font-semibold leading-[1.08] tracking-tight text-white">
            {headline}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
            {subheadline}
          </p>
          <p className="mt-8 text-[11px] tracking-wide text-white/55">
            {bottomCaption}
          </p>
        </div>
      </section>

      {/* Right Form Panel */}
      <section className="flex w-full flex-col justify-between bg-[#faf8f5] px-6 py-8 sm:px-12 lg:w-1/2 lg:px-16 xl:px-24">
        {/* Top spacer for vertical centering */}
        <div className="hidden lg:block" />

        <div
          className={`mx-auto w-full max-w-[400px] transition-all duration-700 ease-out ${
            mounted ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
          }`}
        >
          <Link
            href="/"
            className="mb-7 inline-flex items-center gap-2 text-xs font-medium text-[#141414]/60 transition-colors hover:text-[#141414]"
          >
            <ArrowLeft size={13} />
            <span>Back to DRIFT</span>
          </Link>

          {children}
        </div>

        {/* Footer */}
        <footer className="mx-auto mt-10 flex w-full max-w-[400px] items-center justify-between border-t border-black/10 pt-5 text-[11px] text-[#141414]/50">
          <span className="inline-flex items-center gap-1.5">
            <Lock size={11} />
            <span>&copy; DRIFT International</span>
          </span>
          <Link href="/#contact" className="transition-colors hover:text-[#141414]">
            Privacy &amp; Terms
          </Link>
        </footer>
      </section>
    </main>
  );
}
