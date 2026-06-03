import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        app: {
          background: "#b8a4d8",
          border: "#8f79bc",
          panel: "#eee7ff",
          panelMuted: "#ddd1f1",
          text: "#24163d"
        }
      },
      fontFamily: {
        display: ["var(--font-display)", "Iowan Old Style", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Avenir Next", "Segoe UI", "sans-serif"]
      }
    }
  }
};

export default config;
