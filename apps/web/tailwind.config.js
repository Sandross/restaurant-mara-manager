/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0a0a0a",
        panel: "#151515",
        line: "#3a3a3a",
        accent: "#f5b544",
        danger: "#ff8a80",
        ok: "#7ee0a1",
      },
      fontFamily: {
        script: ['"Pacifico"', "cursive"],
        sans: ['system-ui', '-apple-system', '"Segoe UI"', "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
