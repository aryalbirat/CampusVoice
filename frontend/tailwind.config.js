/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: "var(--blue)", navy: "var(--navy)", accent: "var(--orange)",
        canvas: "var(--canvas)", surface: "var(--surface)", ink: "var(--ink)", muted: "var(--muted)",
      },
      fontFamily: { sans: ["var(--font-ui)"], mono: ["var(--font-data)"] },
      screens: { workspace: "1024px" },
    },
  },
  plugins: [],
};
