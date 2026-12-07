/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./config/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        charcoal: {
          DEFAULT: "#1A1D23",
          soft: "#262A33",
        },
        teal: {
          DEFAULT: "#2BB5A3",
          hover: "#22A090",
          tint: "#D8F1EE",
          deep: "#0B5A50",
        },
        edge: "#D5D9DE",
        "edge-dark": "#3A3F4A",
        ink: "#10201E",
        page: "#F3F5F6",
        card: "#FFFFFF",
        line: "#E1E4E8",
        body: "#1A1D23",
        muted: "#5B6577",
        danger: {
          DEFAULT: "#8F2A2A",
          hover: "#7A2323",
        },
        status: {
          progress: {
            DEFAULT: "#FDF0D5",
            ink: "#7A4A06",
          },
          out: {
            DEFAULT: "#E3ECFA",
            ink: "#1F4A8A",
          },
          delivered: {
            DEFAULT: "#E3F3E8",
            ink: "#1F6B3A",
          },
          failed: {
            DEFAULT: "#FBE4E4",
            ink: "#8F2A2A",
          },
          cancelled: {
            DEFAULT: "#ECEEF1",
            ink: "#4A5260",
          },
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "Inter", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(26, 29, 35, 0.04), 0 4px 12px rgba(26, 29, 35, 0.04)",
        lift: "0 10px 30px rgba(26, 29, 35, 0.08)",
      },
    },
  },
  plugins: [],
};
