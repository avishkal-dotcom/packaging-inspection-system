// frontend/tailwind.config.js
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink:      "#0A1628",
        teal:     "#028090",
        tealDeep: "#045C66",
        paper:    "#F6F8F7",
        line:     "#DCE6E4",
        success:  "#2F9E44",
        warning:  "#C98A1E",
        critical: "#C0392B",
        muted:    "#6B7A78",
      },
      fontFamily: {
        display: ["Sora", "sans-serif"],
        body:    ["Inter", "sans-serif"],
        mono:    ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};