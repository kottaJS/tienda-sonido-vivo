import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, rolesPermitidos = null }) {
  const { usuario, estaAutenticado, cargandoSesion } = useAuth();
  const location = useLocation();

  if (cargandoSesion) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-danger mb-3" role="status">
          <span className="visually-hidden">Verificando sesión...</span>
        </div>
        <p className="text-muted small">Validando sesión JWT con el servidor...</p>
      </div>
    );
  }

  if (!estaAutenticado || !usuario) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          motivo: 'Debes iniciar sesión para acceder a esta sección.'
        }}
      />
    );
  }

  if (rolesPermitidos && !rolesPermitidos.includes(usuario.rol)) {
    return (
      <div className="container py-5 text-center">
        <div className="card p-5 border-0 shadow-sm mx-auto" style={{ maxWidth: '560px' }}>
          <i className="bi bi-shield-exclamation text-danger display-3 mb-3"></i>
          <h3 className="fw-bold mb-2">Acceso Denegado (403)</h3>
          <p className="text-muted small mb-4">
            Tu cuenta <strong>{usuario.email}</strong> posee el rol{' '}
            <span className="badge bg-secondary">{usuario.rol}</span> y no tiene permisos para
            acceder a esta vista.
          </p>
          <div className="d-flex justify-content-center gap-2 flex-wrap">
            <Link to="/catalogo" className="btn btn-marca btn-sm px-4">
              Ir al Catálogo
            </Link>
            <Link to="/mis-compras" className="btn btn-outline-dark btn-sm px-4">
              Ver Mis Compras
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
