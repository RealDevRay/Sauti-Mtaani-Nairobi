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
        "civic-orange": "#EA580C",
        "brand-orange": "#F97316",
        "warm-sand": "#F5F0E8",
        "civic-white": "#FFFFFF",
        charcoal: "#1B1F1D",
        "muted-stone": "#66736D",
        // Contextual accents (restrained)
        "office-orange": "#F28C28",
        "ngaaf-pink": "#ED177F",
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
