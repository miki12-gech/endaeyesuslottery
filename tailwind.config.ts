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
          DEFAULT: "var(--theme-primary, #0F2342)",
          dark: "var(--theme-primary-dark, #09172B)",
          light: "var(--theme-primary-light, #1C3966)",
        },
        gold: {
          DEFAULT: "var(--theme-accent, #C9A227)",
          light: "var(--theme-accent-light, #E5C65C)",
          dark: "var(--theme-accent-dark, #9F7B14)",
        },
        burgundy: {
          DEFAULT: "var(--theme-secondary, #6E1423)",
          light: "var(--theme-secondary-light, #8F1D30)",
        },
        parchment: {
          DEFAULT: "var(--theme-bg, #FAF7F0)",
          dark: "#F1EADB",
        },
      },
      fontFamily: {
        sans: ["var(--theme-font, var(--font-ethiopic))", "var(--font-latin)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
