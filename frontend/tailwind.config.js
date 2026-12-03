/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        medical: {
          blue: '#2563EB',
          emerald: '#10B981',
          rose: '#F43F5E',
          slate: '#0F172A',
        }
      }
    },
  },
  plugins: [],
}
