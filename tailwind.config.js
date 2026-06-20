/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        card: "var(--card-bg)",
        "card-border": "var(--card-border)",
        "input-bg": "var(--input-bg)",
        "input-border": "var(--input-border)",
        accent: "var(--accent-active)",
        // Cozy, matte coffee shop color system
        coffee: {
          50: '#fcfbfa',
          100: '#f5f0eb',
          200: '#e5d7cb',
          300: '#d1b9a6',
          400: '#bca18a',
          500: '#a37f65',
          600: '#876249',
          700: '#6b4c37',
          800: '#483324',
          850: '#2e2219',
          900: '#281c14',
          950: '#15100e', // Primary dark espresso background
        },
        cream: {
          50: '#faf9f6', // Bone matte light background
          100: '#f3ece3',
          200: '#e4d6c3',
          300: '#d0bba0',
          450: '#c5ab8d', // Classic warm sand
        },
        // Sage Green (Matte Paid / Ready state)
        sage: {
          100: '#eef2ee',
          200: '#dbe2db',
          500: '#859f84',
          600: '#658264',
          700: '#4e684d',
          800: '#3c503b',
        },
        // Terracotta (Matte Preparing / Occupied state)
        terracotta: {
          100: '#faf0eb',
          200: '#f4dcce',
          500: '#cd8867',
          600: '#b46d49',
          700: '#945331',
          800: '#733e21',
        },
        // Crimson (Matte Sold out / Error state)
        crimson: {
          100: '#fbf0f0',
          200: '#f6dbda',
          500: '#b56d69',
          650: '#9b4e4a',
          800: '#7a3632',
        }
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "3xl": "1.75rem",
        "4xl": "2.25rem",
      },
    },
  },
  plugins: [],
}
