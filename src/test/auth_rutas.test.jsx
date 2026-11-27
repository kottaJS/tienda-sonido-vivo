import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';

function renderConAuth(initialEntries, rolesPermitidos = null) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Pantalla Login</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute rolesPermitidos={rolesPermitidos}>
                <div>Panel Admin Protegido</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Seguridad de rutas y persistencia JWT en frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('redirige a /login si no existe token guardado', async () => {
    renderConAuth(['/admin'], ['Administrador', 'Vendedor']);
    await waitFor(() => {
      expect(screen.getByText('Pantalla Login')).toBeInTheDocument();
    });
  });

  it('muestra Acceso Denegado (403) si el usuario autenticado es Cliente en ruta de Administrador', async () => {
    localStorage.setItem('sv_jwt_token', 'jwt-demo-cliente');
    localStorage.setItem(
      'sv_auth_user',
      JSON.stringify({ id: 3, nombre: 'Cliente Test', email: 'cliente@gmail.com', rol: 'Cliente' })
    );

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          id: 3,
          nombre: 'Cliente Test',
          email: 'cliente@gmail.com',
          rol: 'Cliente'
        })
      })
    );

    renderConAuth(['/admin'], ['Administrador', 'Vendedor']);
    await waitFor(() => {
      expect(screen.getByText(/Acceso Denegado \(403\)/i)).toBeInTheDocument();
    });
  });

  it('permite acceso al panel cuando el token es válido y el rol es Administrador', async () => {
    localStorage.setItem('sv_jwt_token', 'jwt-demo-admin');
    localStorage.setItem(
      'sv_auth_user',
      JSON.stringify({ id: 1, nombre: 'Maximiliano', email: 'maximiliano.dueno@sonidovivo.cl', rol: 'Administrador' })
    );

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({
          id: 1,
          nombre: 'Maximiliano',
          email: 'maximiliano.dueno@sonidovivo.cl',
          rol: 'Administrador'
        })
      })
    );

    renderConAuth(['/admin'], ['Administrador', 'Vendedor']);
    await waitFor(() => {
      expect(screen.getByText('Panel Admin Protegido')).toBeInTheDocument();
    });
  });

  it('limpia la sesión y redirige a /login cuando /auth/me responde 401 (token expirado o inválido)', async () => {
    localStorage.setItem('sv_jwt_token', 'jwt-expirado');
    localStorage.setItem(
      'sv_auth_user',
      JSON.stringify({ id: 1, nombre: 'Maximiliano', email: 'maximiliano.dueno@sonidovivo.cl', rol: 'Administrador' })
    );

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({ message: 'Token expirado' })
      })
    );

    renderConAuth(['/admin'], ['Administrador', 'Vendedor']);
    await waitFor(() => {
      expect(screen.getByText('Pantalla Login')).toBeInTheDocument();
    });
    expect(localStorage.getItem('sv_jwt_token')).toBeNull();
  });
});
