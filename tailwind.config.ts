import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  // Follows the device setting rather than a manual toggle: residents on phones
  // with system dark mode get a dark surface automatically (no flash, no JS).
  darkMode: "media",
  theme: {
    extend: {
      colors: {
        // ODM-inspired palette: deep navy, vibrant orange, white
        "nairobi-deep": "#0A2342",
        "header-navy": "#0B2039",
        "civic-orange": "#EA580C",
        "brand-orange": "#F97316",
        "warm-sand": "#F5F0E8",
        "civic-white": "#FFFFFF",
        charcoal: "#1B1F1D",
        "muted-stone": "#66736D",
        "text-primary": "#14283F",
        "text-secondary": "#5F6872",
        "border-subtle": "#E3E0DA",
        "surface-muted": "#F3F4F6",
        civic: {
          success: "#18794E",
          warning: "#A15C08",
          error: "#B42318",
        },
        // Contextual accents (restrained)
        "office-orange": "#F28C28",
        "ngaaf-pink": "#ED177F",
      },
      maxWidth: {
        content: "76rem", // ~1216px — editorial content column
      },
      fontFamily: {
        serif: [
          "Charter",
          "Bitstream Charter",
          "Sitka Text",
          "Cambria",
          "Georgia",
          "Times New Roman",
          "serif",
        ],
        sans: [
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};

export default config;
