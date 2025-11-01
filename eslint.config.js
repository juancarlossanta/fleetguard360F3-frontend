import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
    { ignores: ["dist"] },
    // --- BLOQUE 1: CONFIGURACIÓN BASE (EXISTENTE) ---
    {
        extends: [js.configs.recommended, ...tseslint.configs.recommended],
        files: ["**/*.{ts,tsx}"],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
        },
        plugins: {
            "react-hooks": reactHooks,
            "react-refresh": reactRefresh,
        },
        rules: {
            ...reactHooks.configs.recommended.rules,
            "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
            "@typescript-eslint/no-unused-vars": "off",
        },
    },
    // --- FIN BLOQUE 1 ---

    // ** BLOQUE 2: REGLAS ESPECÍFICAS PARA PRUEBAS (AÑADIR ESTO) **
    {
        files: ["**/*.test.{ts,tsx}"], // Se aplica solo a los archivos que terminan en .test.tsx
        languageOptions: {
            // Importante: Añadir los globals de Vitest/Node para evitar 'no-undef' y 'global'
            globals: {
                ...globals.browser,
                ...globals.node,
                // Si usas Vitest, puedes añadir aquí los globals específicos si no se recogen de tsconfig
            },
        },
        rules: {
            // Desactiva la regla 'no-explicit-any' que causa los errores en tus mocks
            "@typescript-eslint/no-explicit-any": "off",
        },
    }
    // ** FIN BLOQUE 2 **
);
