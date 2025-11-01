import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5173,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // ** INSERTA AQUÍ EL BLOQUE DE CONFIGURACIÓN DE VITEST **
  test: {
    globals: true, // Esto resuelve el "ReferenceError: expect is not defined"
    environment: 'jsdom', // Usa el entorno de navegador simulado
    setupFiles: ['./src/setupTests.ts'], // Asegúrate de que este archivo exista
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // ** FIN DEL BLOQUE **
}));
