/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: "#0b0c10",
          card: "#12131a",
          hover: "#181a24",
        },
        border: "#202330",
        primary: {
          DEFAULT: "#6366f1", // Indigo
          hover: "#4f46e5",
          light: "#818cf8",
        },
        accent: {
          DEFAULT: "#10b981", // Emerald
          hover: "#059669",
          violet: "#8b5cf6",
        },
        text: {
          primary: "#f3f4f6",
          secondary: "#9ca3af",
          muted: "#6b7280",
        }
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
}
