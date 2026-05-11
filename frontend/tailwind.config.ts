import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans:  ["var(--font-sans)",  "system-ui", "sans-serif"],
      },
      colors: {
        // Brand palette — restrained, industrial
        paper:    "#FAFAF7",   // off-white background
        ink:      "#1A1A1A",   // near-black text
        rust:     "#9A3412",   // burnt-orange accent (sophisticated logo-orange)
        rust2:    "#C2410C",   // mid-orange for hovers
        steel:    "#0A1628",   // deep navy reserved for one band
        steel2:   "#1E293B",   // mid navy
        // Standard semantic
        red:    { 50: "#fef2f2", 600: "#dc2626" },
        amber:  { 50: "#fffbeb", 600: "#d97706" },
        yellow: { 50: "#fefce8", 600: "#ca8a04" },
        blue:   { 50: "#eff6ff", 600: "#2563eb" },
      },
      borderRadius: {
        "sharp": "2px",
        "card":  "4px",
      },
    },
  },
  plugins: [],
} satisfies Config;
