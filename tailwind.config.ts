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
          DEFAULT: "rgb(var(--theme-primary-rgb, 15 35 66) / <alpha-value>)",
          dark: "rgb(var(--theme-primary-rgb, 9 23 43) / <alpha-value>)",
          light: "rgb(var(--theme-primary-rgb, 28 57 102) / <alpha-value>)",
        },
        gold: {
          DEFAULT: "rgb(var(--theme-accent-rgb, 201 162 39) / <alpha-value>)",
          light: "rgb(var(--theme-accent-rgb, 229 198 92) / <alpha-value>)",
          dark: "rgb(var(--theme-accent-rgb, 159 123 20) / <alpha-value>)",
        },
        burgundy: {
          DEFAULT: "rgb(var(--theme-secondary-rgb, 110 20 35) / <alpha-value>)",
          light: "rgb(var(--theme-secondary-rgb, 143 29 48) / <alpha-value>)",
        },
        parchment: {
          DEFAULT: "rgb(var(--theme-bg-rgb, 250 247 240) / <alpha-value>)",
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
