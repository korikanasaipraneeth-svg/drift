/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/data/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        offwhite: "#F5F5F3",
        ink: "#111111",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Helvetica Neue", "Arial", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
      letterSpacing: {
        tightest: "-0.05em",
        tighter: "-0.03em",
      },
      boxShadow: {
        neu: "0 1px 2px rgba(17,17,17,0.04), 0 12px 32px -8px rgba(17,17,17,0.10)",
        "neu-lg": "0 2px 4px rgba(17,17,17,0.05), 0 24px 48px -12px rgba(17,17,17,0.14)",
        "neu-inset": "inset 0 1px 2px rgba(17,17,17,0.06)",
      },
      borderRadius: {
        "4xl": "32px",
      },
      animation: {
        "spin-slow": "spin 14s linear infinite",
        marquee: "marquee 38s linear infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
    },
  },
  plugins: [],
};
