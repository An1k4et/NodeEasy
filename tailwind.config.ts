import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx,html}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0B0B0C",
        surface: "#121214",
        "surface-raised": "#18181B",
        "surface-hover": "#1F1F23",
        border: "#27272A",
        "border-strong": "#3F3F46",
        ink: {
          DEFAULT: "#F4F4F5",
          secondary: "#A1A1AA",
          muted: "#71717A",
        },
        signal: {
          DEFAULT: "#38BDF8",
          amber: "#F59E0B",
          red: "#EF4444",
          green: "#10B981",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Cascadia Code",
          "SF Mono",
          "Consolas",
          "monospace",
        ],
      },
    },
  },
  plugins: [],
} satisfies Config;
