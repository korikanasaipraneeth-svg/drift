"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const footerColumns = [
  {
    title: "Collections",
    links: ["New Arrivals", "Popular Picks", "Limited Drops", "Lookbook"],
  },
  {
    title: "Shop",
    links: ["Men's Streetwear", "Women's Streetwear", "Accessories", "Footwear"],
  },
  {
    title: "Categories",
    links: ["Oversized Tees", "Hoodies & Sweatshirts", "Cargo Trousers", "Denim Jackets"],
  },
  {
    title: "Support",
    links: ["Size Guide", "Shipping & Delivery", "Returns & Exchanges", "Track Order"],
  },
  {
    title: "Company",
    links: ["About CRAFT WORLD", "Sustainability", "Contact Us", "Store Locator"],
  },
];

export default function Footer() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".foot-reveal",
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.06,
          ease: "power3.out",
          scrollTrigger: { trigger: sectionRef.current, start: "top 92%" },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <footer
      ref={sectionRef}
      className="w-full bg-[#FAF8F5] text-[#111111] border-t border-neutral-200/80 pt-12 pb-0 overflow-hidden"
    >
      <div className="max-w-[1400px] mx-auto px-6 md:px-12">
        {/* Top Social Bar */}
        <div className="foot-reveal flex flex-wrap items-center gap-5 text-xs text-neutral-600 pb-10">
          <span className="font-medium text-neutral-900">Follow CRAFT WORLD:</span>
          <a href="#instagram" className="hover:text-black transition-colors">
            Instagram
          </a>
          <a href="#youtube" className="hover:text-black transition-colors">
            YouTube
          </a>
          <a href="#tiktok" className="hover:text-black transition-colors">
            TikTok
          </a>
        </div>

        {/* Main Grid: Brand + 5 Link Columns */}
        <div className="foot-reveal grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-10 pb-14">
          {/* Brand Column */}
          <div className="lg:col-span-2 flex flex-col gap-3 pr-4">
            <span className="font-serif italic text-3xl tracking-tight text-[#111111]">
              Craft World
            </span>
            <p className="font-serif italic text-sm text-neutral-600">
              Streetwear. Redefined.
            </p>
            <p className="text-xs leading-relaxed text-neutral-500 max-w-[240px]">
              &ldquo;CRAFT WORLD — Bold looks. Clean fits. Built to stand out anywhere.&rdquo;
            </p>
            <div className="mt-2 flex flex-col gap-1.5 text-xs text-neutral-600">
              <span>+1 (415) 890-4321</span>
              <a
                href="mailto:hello@craftworld.store"
                className="hover:text-black transition-colors"
              >
                hello@craftworld.store
              </a>
            </div>
          </div>

          {/* 5 Link Columns */}
          {footerColumns.map((col) => (
            <div key={col.title} className="flex flex-col gap-3">
              <h3 className="text-xs font-semibold text-neutral-900 tracking-wide">
                {col.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {col.links.map((link) => (
                  <li key={link}>
                    <a
                      href="#product-showcase"
                      className="text-xs text-neutral-500 hover:text-black transition-colors"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Copyright Bar */}
        <div className="foot-reveal border-t border-neutral-200/80 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© 2026 CRAFT WORLD. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#terms" className="hover:text-black transition-colors">
              Terms &amp; Conditions
            </a>
            <a href="#privacy" className="hover:text-black transition-colors">
              Privacy Policy
            </a>
          </div>
        </div>
      </div>

      {/* Large Subtle Watermark */}
      <div className="w-full flex justify-center items-center overflow-hidden select-none pointer-events-none pt-2 -mb-2 sm:-mb-5">
        <span
          className="whitespace-nowrap text-center text-[13vw] sm:text-[12.5vw] font-sans font-bold leading-[0.85] tracking-tighter uppercase"
          style={{
            background: "linear-gradient(to bottom, rgba(17,17,17,0.08) 15%, rgba(17,17,17,0) 95%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          CRAFT WORLD
        </span>
      </div>
    </footer>
  );
}
