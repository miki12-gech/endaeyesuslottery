import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0F2342",
          dark: "#09172B",
          light: "#1C3966",
        },
        gold: {
          DEFAULT: "#C9A227",
          light: "#E5C65C",
          dark: "#9F7B14",
        },
        burgundy: {
          DEFAULT: "#6E1423",
          light: "#8F1D30",
        },
        parchment: {
          DEFAULT: "#FAF7F0",
          dark: "#F1EADB",
        },
      },
      fontFamily: {
        sans: ["var(--font-ethiopic)", "var(--font-latin)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
