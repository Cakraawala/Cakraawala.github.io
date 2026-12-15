import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";
import plugin from "tailwindcss/plugin";

/**
 * Palette driven by CSS variables (see app/globals.css) so light and dark mode share every class.
 * Token names are kept from the old theme so all components keep working:
 *   bg = paper, surface = panel, soft/primary/ink = main text & solid buttons, muted = gray text,
 *   line = divider, grid = background grid, accent/maroon = highlight, term = "online" green.
 */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

// Tailwind's 300/400 shades are tuned for dark backgrounds. In light mode they map to the 700
// shade (readable on paper); in dark mode they keep their light value. 700 flips the other way.
const SHADED = ["red", "orange", "amber", "yellow", "lime", "green", "emerald", "cyan", "sky", "blue", "indigo", "violet", "purple", "pink", "rose"] as const;
const FLIP = ["300", "400", "700"] as const;
const shaded = (name: (typeof SHADED)[number]) => ({
  ...(colors as unknown as Record<string, Record<string, string>>)[name],
  ...Object.fromEntries(FLIP.map((s) => [s, v(`c-${name}-${s}`)])),
});

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};
const palette = colors as unknown as Record<string, Record<string, string>>;
const shadeVars = (mode: "light" | "dark") =>
  Object.fromEntries(
    SHADED.flatMap((c) =>
      FLIP.map((s) => {
        const src = mode === "light" ? "700" : s === "700" ? "400" : s;
        return [`--c-${c}-${s}`, hexToRgb(palette[c][src])];
      })
    )
  );

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{js,ts}",
  ],
  theme: {
    extend: {
      colors: {
        bg: v("bg"),
        surface: v("surface"),
        primary: v("ink"),
        accent: v("maroon"),
        soft: v("ink"),
        muted: v("muted"),
        line: v("line"),
        grid: v("grid"),
        ink: v("ink"),
        maroon: v("maroon"),
        term: v("term"),
        ...Object.fromEntries(SHADED.map((c) => [c, shaded(c)])),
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
  plugins: [
    plugin(({ addBase }) => {
      addBase({ ":root": shadeVars("light"), ".dark": shadeVars("dark") });
    }),
  ],
};

export default config;
