import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./frontend/src/**/*.{js,ts,jsx,tsx,mdx}",
    "./frontend/app/**/*.{js,ts,jsx,tsx,mdx}",
    "../frontend/src/**/*.{js,ts,jsx,tsx,mdx}",
    "../frontend/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Nunito"', "ui-rounded", "system-ui", "-apple-system", "sans-serif"],
        display: ['"Fredoka"', '"Nunito"', "ui-rounded", "system-ui", "sans-serif"],
      },
      spacing: {
        "4.5": "1.125rem",
      },
      colors: {
        cream: {
          50: "#FFFDF7",
          100: "#FFF9EC",
          200: "#F7EEDB",
          300: "#E8DCC2",
        },
        clay: {
          sky: "#E3F4FF",
          "sky-deep": "#0284C7",
          mint: "#E1FAEE",
          "mint-deep": "#059669",
          honey: "#FFF3CC",
          "honey-deep": "#D97706",
          ink: "#1E293B",
        },
        brand: {
          50: "#E3F4FF",
          600: "#0284C7",
          700: "#0369A1",
        },
      },
    },
  },
  plugins: [],
};

export default config;
