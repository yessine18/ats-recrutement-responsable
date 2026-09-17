import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Exact ZEN Recruitment Design System Tokens (groupzen.com.tn/recruitment)
        zen: {
          ink: "#101b19",
          "ink-2": "#17302b",
          paper: "#f5f4ee",
          white: "#ffffff",
          muted: "#68716e",
          line: "#d9ddd8",
          lime: "#b7d52d",
          "lime-dark": "#91ae0e",
          green: "#1b654c",
          callout: "#edf2d9",
          danger: "#d9553f",
          "danger-soft": "#fff0ec",
        },
        // Mapped design tokens for complete palette harmony
        brand: {
          lime: "#b7d52d",
          "lime-hover": "#91ae0e",
          emerald: "#1b654c",
          forest: "#17302b",
        },
        dark: {
          base: "#101b19",
          surface: "#17302b",
          border: "rgba(255, 255, 255, 0.15)",
          primary: "#ffffff",
          secondary: "#b8c1bd",
        },
        light: {
          cream: "#f5f4ee",
          card: "#ffffff",
          alt: "#edf2d9",
          border: "#d9ddd8",
          "form-border": "#d9ddd8",
          primary: "#101b19",
          secondary: "#68716e",
        },
        // Compatible CSS variables
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
      },
      borderRadius: {
        none: "0px",
        xs: "2px",
        sm: "2px",
        DEFAULT: "2px",
        md: "2px",
        lg: "4px",
      },
      fontFamily: {
        sans: [
          "var(--font-dm-sans)",
          "DM Sans",
          "-apple-system",
          "BlinkMacSystemFont",
          "sans-serif",
        ],
        display: [
          "var(--font-manrope)",
          "Manrope",
          "sans-serif",
        ],
        mono: [
          "var(--font-mono)",
          "JetBrains Mono",
          "monospace",
        ],
      },
      maxWidth: {
        zen: "1240px",
      },
      keyframes: {
        reveal: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
      },
      animation: {
        reveal: "reveal 0.35s ease-out forwards",
        fadeIn: "fadeIn 0.25s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
