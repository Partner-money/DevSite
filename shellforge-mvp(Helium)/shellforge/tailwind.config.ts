import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        surface: {
          0: "#09090b",
          1: "#101014",
          2: "#16161c",
          3: "#1e1e26",
        },
        line: {
          subtle: "#23232c",
          strong: "#32323f",
        },
        accent: {
          DEFAULT: "#10b981",
          hover: "#34d399",
          muted: "#064e3b",
        },
      },
    },
  },
  plugins: [],
};

export default config;
