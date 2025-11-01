// src/pages/Login.test.tsx

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Login from './Login';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

// --- Mocks Necesarios (Arrange) ---

// 1. Mockear la navegación, el toast, y el almacenamiento local
const mockNavigate = vi.fn();
const mockToast = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
        Link: (props: any) => <a {...props} href={props.to}>{props.children}</a>,
    };
});
// Usar la ruta de hook que solucionaste anteriormente
vi.mock('@/hooks/use-toast', () => ({
    useToast: () => ({ toast: mockToast }),
}));

// Mock para simular localStorage (Arrange)
const localStorageMock = (() => {
    let store: Record<string, string> = {};
    return {
        getItem: vi.fn((key: string) => store[key] || null),
        setItem: vi.fn((key: string, value: string) => {
            store[key] = value.toString();
        }),
        clear: vi.fn(() => {
            store = {};
        }),
        removeItem: vi.fn((key: string) => {
            delete store[key];
        })
    };
})();
Object.defineProperty(global, 'localStorage', { value: localStorageMock });

// Mock para simular la función fetch (simula la llamada a la API GraphQL)
const mockFetch = vi.fn();
global.fetch = mockFetch as any;


// Función auxiliar de renderizado con Router
const renderWithRouter = (component: React.ReactElement) => {
    return render(<BrowserRouter>{component}</BrowserRouter>);
};


// --- Pruebas Unitarias con Patrón AAA ---

describe('Login.tsx - Pruebas de Autenticación y Navegación (CP-HU04)', () => {

    beforeEach(() => {
        vi.clearAllMocks();
        localStorageMock.clear(); // Limpiar el almacenamiento local mockeado
    });

    // =====================================================================
    // TEST 1: CP-HU04-01 (Camino Feliz) - Login Exitoso
    // =====================================================================
    test('CP-HU04-01: Inicia sesión correctamente, almacena token y navega a /search', async () => {
        // 1. ARRANGE: Simular respuesta exitosa del backend
        const mockToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9";

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                data: {
                    login: {
                        success: true,
                        message: "Autenticación exitosa.",
                        token: mockToken,
                        pasajero: { id: "101", nombre: "Juan", apellido: "Pérez" }
                    }
                }
            })
        });

        renderWithRouter(<Login />);

        // 2. ACT: Llenar credenciales válidas
        fireEvent.change(screen.getByLabelText('Nombre de Usuario'), { target: { value: 'testuser' } });
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Password2025' } });

        const submitButton = screen.getByRole('button', { name: /Iniciar Sesión/i });
        fireEvent.click(submitButton); // Act: Enviar formulario

        // 3. ASSERT: Verificaciones

        // A. Afirmar que se llamó a la API con los datos correctos
        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledTimes(1);
        });
        const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
        expect(callBody.query).toContain('username: "testuser"');

        // B. Afirmar que el token y datos del pasajero se guardaron en localStorage
        expect(localStorageMock.setItem).toHaveBeenCalledWith('authToken', mockToken);
        expect(localStorageMock.setItem).toHaveBeenCalledWith('pasajeroId', '101');

        // C. Afirmar que se mostró el toast de éxito
        expect(mockToast).toHaveBeenCalledWith(
            expect.objectContaining({ title: "¡Inicio de sesión exitoso! 🚀" })
        );

        // D. Afirmar que se redirigió a la página de búsqueda
        expect(mockNavigate).toHaveBeenCalledWith("/search");
    });

    // =====================================================================
    // TEST 2: CP-HU04-03 (Excepción) - Credenciales Inválidas
    // =====================================================================
    test('CP-HU04-03: Muestra toast de error si las credenciales son inválidas', async () => {
        // 1. ARRANGE: Simular respuesta de error de autenticación del backend
        const apiErrorMessage = "Credenciales incorrectas o usuario no encontrado.";

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                data: {
                    login: {
                        success: false, // Fallo de autenticación
                        message: apiErrorMessage,
                        token: null,
                        pasajero: null
                    }
                }
            })
        });

        renderWithRouter(<Login />);

        // 2. ACT: Llenar credenciales (incorrectas) y enviar
        fireEvent.change(screen.getByLabelText('Nombre de Usuario'), { target: { value: 'baduser' } });
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'badpass' } });
        fireEvent.click(screen.getByRole('button', { name: /Iniciar Sesión/i }));

        // 3. ASSERT: Verificación

        // A. Afirmar que se llamó a la API
        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledTimes(1);
        });

        // B. Afirmar que se mostró el toast de error del backend
        expect(mockToast).toHaveBeenCalledWith(
            expect.objectContaining({
                title: "Error de Autenticación",
                description: apiErrorMessage
            })
        );

        // C. Afirmar que NO se guardó nada en localStorage ni hubo navegación
        expect(localStorageMock.setItem).not.toHaveBeenCalled();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    // =====================================================================
    // TEST 3: CP-HU04-02 (Navegación) - Enlace a Restablecimiento
    // =====================================================================
    test('CP-HU04-02: El enlace "¿Olvidaste tu contraseña?" navega a /reset-password', () => {
        // 1. ARRANGE: Renderizar el componente
        renderWithRouter(<Login />);

        // 2. ACT: Localizar el enlace de restablecimiento
        const resetLink = screen.getByRole('link', { name: /Olvidaste tu contraseña/i });

        // 3. ASSERT: Verificar que el atributo 'href' es correcto
        // Esto verifica el comportamiento esperado sin necesidad de simular un click
        expect(resetLink).toBeInTheDocument();
        expect(resetLink).toHaveAttribute('href', '/reset-password');
    });

});