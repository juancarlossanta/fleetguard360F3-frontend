// src/pages/Register.test.tsx

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Register from './Register';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

// --- Mocks Necesarios (Arrange) ---

// 1. Mockear la navegación y el toast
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
vi.mock('@/hooks/use-toast', () => ({
    useToast: () => ({ toast: mockToast }),
}));


// 2. Mockear la función fetch (simula la llamada a la API GraphQL)
const mockFetch = vi.fn();
global.fetch = mockFetch as any;


// 3. Función auxiliar de renderizado con Router (necesario por useNavigate/Link)
const renderWithRouter = (component: React.ReactElement) => {
    return render(<BrowserRouter>{component}</BrowserRouter>);
};


// --- Pruebas Unitarias con Patrón AAA ---

describe('Register.tsx - Pruebas de Formulario y Validación', () => {

    beforeEach(() => {
        vi.clearAllMocks(); // Limpiar mocks antes de cada test
    });

    // =====================================================================
    // TEST 1: CP-HU01-03 (Camino de Excepción) - Contraseña Inválida/No Coincidente
    // =====================================================================
    test('CP-HU01-03: Bloquea el envío y muestra error si la contraseña es corta y no coincide', async () => {
        // 1. ARRANGE: Renderizar el componente
        renderWithRouter(<Register />);

        // Localizar elementos clave - USANDO CADENA EXACTA
        const passwordInput = screen.getByLabelText('Contraseña'); // Antes: /Contraseña/i
        const confirmInput = screen.getByLabelText('Confirmar Contraseña'); // Antes: /Confirmar Contraseña/i
        const submitButton = screen.getByRole('button', { name: /Registrarse/i });

        // ACT: Simular entrada de datos inválida
        fireEvent.change(passwordInput, { target: { value: 'short' } });
        fireEvent.change(confirmInput, { target: { value: 'mismatch' } });

        // ASSERT
        await waitFor(() => {
            expect(screen.getByText(/La contraseña debe tener al menos 8 caracteres/i)).toBeInTheDocument();
        });

        expect(screen.queryByText(/Las contraseñas no coinciden/i)).not.toBeInTheDocument();

        // ACT (Intentar enviar el formulario)
        fireEvent.click(submitButton);

        // ASSERT
        await waitFor(() => {
            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({ title: "Campos incompletos" })
            );
        });

        expect(mockFetch).not.toHaveBeenCalled();
    });

    // =====================================================================
    // TEST 2: CP-HU01-01 (Camino Feliz) - Registro Exitoso
    // =====================================================================
    test('CP-HU01-01: Envía los datos correctamente al backend y redirige a /login en éxito', async () => {
        // 1. ARRANGE: Simular respuesta exitosa del backend
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                data: {
                    registerPasajero: {
                        success: true,
                        message: "Usuario creado. Verifica tu correo.",
                        pasajero: { id: 1, username: "testuser", email: "valid@test.com" }
                    }
                }
            })
        });

        renderWithRouter(<Register />);

        // ACT: Llenar todos los campos con datos válidos - USANDO CADENAS EXACTAS
        fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Juan' } });
        fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Quintero' } });
        fireEvent.change(screen.getByLabelText('Nombre de Usuario'), { target: { value: 'JuanQ' } });
        fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '+573001234567' } });
        fireEvent.change(screen.getByLabelText('Correo Electrónico'), { target: { value: 'juan.quintero@ejemplo.com' } });
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Pasajero2025' } });
        fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), { target: { value: 'Pasajero2025' } });

        const submitButton = screen.getByRole('button', { name: /Registrarse/i });
        fireEvent.click(submitButton);

        // 3. ASSERT: Verificaciones

        // A. Afirmar que se llamó a la API con los datos correctos
        await waitFor(() => {
            expect(mockFetch).toHaveBeenCalledTimes(1);
        });

        const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);

        // Verificar que el query GraphQL contiene el nombre de usuario
        expect(callBody.query).toContain('username: "JuanQ"');
        expect(callBody.query).toContain('email: "juan.quintero@ejemplo.com"');

        // B. Afirmar que se mostró el toast de éxito
        await waitFor(() => {
            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({ title: "¡Registro exitoso! 🚀" })
            );
        });

        // C. Afirmar que se redirigió a la página de login
        expect(mockNavigate).toHaveBeenCalledWith("/login");
    });

    // =====================================================================
    // TEST 3: CP-HU01-02 (Excepción) - Correo ya registrado (Error API)
    // =====================================================================
    test('CP-HU01-02: Muestra toast de error si el correo ya está registrado', async () => {
        const errorMessage = "El correo ya está registrado. Sugerencia: ¿Olvidaste tu contraseña?";

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                data: {
                    registerPasajero: {
                        success: false,
                        message: errorMessage,
                        pasajero: null
                    }
                }
            })
        });

        renderWithRouter(<Register />);

        // ✅ Llenar todos los campos requeridos
        fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Juan' } });
        fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Pérez' } });
        fireEvent.change(screen.getByLabelText('Nombre de Usuario'), { target: { value: 'JuanP' } });
        fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '+573001112233' } });
        fireEvent.change(screen.getByLabelText('Correo Electrónico'), { target: { value: 'duplicado@ejemplo.com' } });
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'Pasajero2025' } });
        fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), { target: { value: 'Pasajero2025' } });

        fireEvent.click(screen.getByRole('button', { name: /Registrarse/i }));

        await waitFor(() => {
            expect(mockToast).toHaveBeenCalledWith(
                expect.objectContaining({
                    title: "Error de Validación",
                    description: errorMessage
                })
            );
        });

        expect(mockNavigate).not.toHaveBeenCalled();
    });
});