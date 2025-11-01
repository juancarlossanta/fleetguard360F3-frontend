import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import ResetPassword from './ResetPassword';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';

// --- Mocks Necesarios (Arrange) ---
const mockNavigate = vi.fn();
const mockToast = vi.fn();

// Mock de react-router-dom
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
        Link: (props: any) => <a {...props} href={props.to}>{props.children}</a>,
    };
});

// Mock del hook use-toast
vi.mock('@/hooks/use-toast', () => ({
    useToast: () => ({ toast: mockToast }),
}));

// Mock de fetch (para evitar llamadas reales al backend)
global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ message: 'OK' }),
});

// Activar timers falsos
vi.useFakeTimers();

// Función auxiliar
const renderWithRouter = (component: React.ReactElement) => {
    return render(<BrowserRouter>{component}</BrowserRouter>);
};

// --- Pruebas Unitarias ---
describe('ResetPassword.tsx - Flujo de Restablecimiento de Contraseña', () => {

    beforeEach(() => {
        vi.clearAllMocks();
    });

    // TEST 1: Camino feliz
    test('CP-HU04-04: Simula el flujo completo de restablecimiento y navega a /login', async () => {

        renderWithRouter(<ResetPassword />);

        // PASO 1
        fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
            target: { value: 'user@example.com' },
        });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Enviar Código/i }));
            vi.runAllTimers();
        });

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: /Verificar Código/i })).toBeInTheDocument();
            expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Código enviado' }));
        });

        // PASO 2
        fireEvent.change(screen.getByLabelText('Código de Verificación'), {
            target: { value: '123456' },
        });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Verificar Código/i }));
            vi.runAllTimers();
        });

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: /Nueva Contraseña/i })).toBeInTheDocument();
            expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Código verificado' }));
        });

        // PASO 3
        fireEvent.change(screen.getByLabelText('Nueva Contraseña'), {
            target: { value: 'NuevaPass2025!' },
        });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Restablecer Contraseña/i }));
            vi.runAllTimers();
        });

        await waitFor(() => {
            expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ title: '¡Contraseña restablecida!' }));
            expect(mockNavigate).toHaveBeenCalledWith('/login');
        });
    }, 15000);

    // TEST 2: Código incorrecto
    test('CP-HU04-05: Código incorrecto muestra toast de error y no avanza', async () => {
        renderWithRouter(<ResetPassword />);

        // Avanzar a paso "code"
        fireEvent.change(screen.getByLabelText('Correo Electrónico'), {
            target: { value: 'user@example.com' },
        });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Enviar Código/i }));
            vi.runAllTimers();
        });

        await waitFor(() => {
            expect(screen.getByRole('heading', { name: /Verificar Código/i })).toBeInTheDocument();
        });

        // Código incorrecto
        fireEvent.change(screen.getByLabelText('Código de Verificación'), {
            target: { value: '000000' },
        });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Verificar Código/i }));
            vi.runAllTimers();
        });

        await waitFor(() => {
            expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({
                title: 'Código incorrecto',
                variant: 'destructive',
            }));
        });

        expect(screen.queryByLabelText('Nueva Contraseña')).not.toBeInTheDocument();
    }, 15000);

    // TEST 3: Validaciones vacías
    test('CP-HU04-06: Bloquea el avance con campos vacíos', async () => {
        renderWithRouter(<ResetPassword />);

        // Correo vacío
        const sendCodeButton = screen.getByRole('button', { name: /Enviar Código/i });
        fireEvent.change(screen.getByLabelText('Correo Electrónico'), { target: { value: '' } });
        fireEvent.click(sendCodeButton);

        await waitFor(() => {
            expect(screen.getByText('Ingresar Correo Electrónico')).toBeInTheDocument();
        });

        // Avanzar pasos para validar contraseña vacía
        fireEvent.change(screen.getByLabelText('Correo Electrónico'), { target: { value: 'valid@test.com' } });
        await act(async () => {
            fireEvent.click(sendCodeButton);
            vi.runAllTimers();
        });
        await waitFor(() => expect(screen.getByLabelText('Código de Verificación')).toBeInTheDocument());

        fireEvent.change(screen.getByLabelText('Código de Verificación'), { target: { value: '123456' } });
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: /Verificar Código/i }));
            vi.runAllTimers();
        });
        await waitFor(() => expect(screen.getByRole('heading', { name: /Nueva Contraseña/i })).toBeInTheDocument());

        // Contraseña vacía
        fireEvent.change(screen.getByLabelText('Nueva Contraseña'), { target: { value: '' } });
        fireEvent.click(screen.getByRole('button', { name: /Restablecer Contraseña/i }));

        await waitFor(() => {
            expect(screen.getByText('Ingresar Nueva Contraseña')).toBeInTheDocument();
        });

        expect(mockNavigate).not.toHaveBeenCalled();
    }, 15000);
});


