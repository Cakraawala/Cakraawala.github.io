import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

/**
 * Light "inverted matrix / zine" palette (since v3).
 * Token names are kept from the old dark theme so every component keeps working:
 *   bg = paper, surface = panel, soft = ink (main text), muted = gray text,
 *   line = soft divider, primary = ink (buttons/active), accent = maroon (hover/highlight).
 */
const ink = "#111111";

// Tailwind's 300/400 shades are tuned for dark backgrounds and are too pale on paper.
// Remap them to the 700 shade so existing classes like `text-amber-400` stay readable.
const darken = (c: Record<string, string>) => ({ ...c, 300: c[700], 400: c[700] });

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#F6F5F0",
        surface: "#FCFBF7",
        primary: ink,
        accent: "#8B1E1E",
        soft: ink,
        muted: "#555555",
        line: "#D6D5CE",
        grid: "#E5E4DE",
        ink,
        maroon: "#8B1E1E",
        term: "#1E5631",

        red: darken(colors.red),
        orange: darken(colors.orange),
        amber: darken(colors.amber),
        yellow: darken(colors.yellow),
        lime: darken(colors.lime),
        green: darken(colors.green),
        emerald: darken(colors.emerald),
        cyan: darken(colors.cyan),
        sky: darken(colors.sky),
        blue: darken(colors.blue),
        indigo: darken(colors.indigo),
        violet: darken(colors.violet),
        purple: darken(colors.purple),
        pink: darken(colors.pink),
        rose: darken(colors.rose),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      maxWidth: {
        frame: "1280px",
      },
      // Tools use soft-ish corners for friendlier controls; the home page uses no rounded-* classes so it stays sharp.
      borderRadius: {
        sm: "3px",
        DEFAULT: "4px",
        md: "6px",
        lg: "8px",
        xl: "10px",
        "2xl": "12px",
        "3xl": "16px",
      },
    },
  },
  plugins: [],
};

export default config;
