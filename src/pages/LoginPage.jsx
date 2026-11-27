import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { validarEmail, validarRut } from '../utils/formatters';

const CUENTAS_DEMO = [
  {
    rol: 'Administrador',
    email: 'maximiliano.dueno@sonidovivo.cl',
    pass: 'AdminDemo2026!',
    badge: 'bg-danger'
  },
  {
    rol: 'Vendedor',
    email: 'patricio.ventas@sonidovivo.cl',
    pass: 'VendedorDemo2026!',
    badge: 'bg-warning text-dark'
  },
  {
    rol: 'Cliente',
    email: 'cliente@gmail.com',
    pass: 'ClienteDemo2026!',
    badge: 'bg-primary'
  }
];

export default function LoginPage() {
  const { login, register, estaAutenticado, sesionExpirada, limpiarAvisoSesion } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const destino = location.state?.from || '/';
  const motivoRedireccion = location.state?.motivo || '';

  const [modo, setModo] = useState('login');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: ''
  });

  const [registroForm, setRegistroForm] = useState({
    nombre: '',
    email: '',
    password: '',
    rut: '',
    ciudad: 'Viña del Mar'
  });

  useEffect(() => {
    if (estaAutenticado) {
      navigate(destino, { replace: true });
    }
  }, [estaAutenticado, destino, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    limpiarAvisoSesion();

    if (!validarEmail(loginForm.email)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (!loginForm.password) {
      setError('Ingresa tu contraseña.');
      return;
    }

    setCargando(true);
    try {
      await login(loginForm.email.trim(), loginForm.password);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.message || 'Credenciales inválidas.');
    } finally {
      setCargando(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    limpiarAvisoSesion();

    if (registroForm.nombre.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }
    if (!validarEmail(registroForm.email)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }
    if (!validarRut(registroForm.rut)) {
      setError('El RUT ingresado no es válido (ej: 12.345.678-5).');
      return;
    }
    if (registroForm.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setCargando(true);
    try {
      await register({
        nombre: registroForm.nombre.trim(),
        email: registroForm.email.trim(),
        password: registroForm.password,
        rut: registroForm.rut.trim(),
        ciudad: registroForm.ciudad.trim() || 'Viña del Mar'
      });
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.message || 'No se pudo completar el registro.');
    } finally {
      setCargando(false);
    }
  };

  const rellenarDemo = (cuenta) => {
    setModo('login');
    setError('');
    setLoginForm({ email: cuenta.email, password: cuenta.pass });
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center g-4">
        <div className="col-12 col-md-7 col-lg-5">
          <div className="card border-0 shadow-sm overflow-hidden">
            <div className="bg-sonido-vivo text-white p-4 text-center">
              <i className="bi bi-shield-lock-fill text-danger fs-1 d-block mb-2"></i>
              <h4 className="fw-bold mb-1">Acceso a Sonido Vivo</h4>
              <p className="small text-secondary mb-0">
                Autenticación segura con Spring Boot + JWT
              </p>
            </div>

            <div className="card-body p-4">
              {sesionExpirada && (
                <div className="alert alert-warning small d-flex align-items-center gap-2">
                  <i className="bi bi-clock-history fs-5"></i>
                  <div>{sesionExpirada}</div>
                </div>
              )}

              {!sesionExpirada && motivoRedireccion && (
                <div className="alert alert-info small d-flex align-items-center gap-2">
                  <i className="bi bi-info-circle-fill fs-5"></i>
                  <div>{motivoRedireccion}</div>
                </div>
              )}

              {error && (
                <div className="alert alert-danger small d-flex align-items-center gap-2" role="alert">
                  <i className="bi bi-exclamation-triangle-fill"></i>
                  <div>{error}</div>
                </div>
              )}

              <ul className="nav nav-pills nav-fill mb-4 bg-light p-1 rounded">
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link btn-sm ${modo === 'login' ? 'active bg-dark text-white' : 'text-dark'}`}
                    onClick={() => {
                      setModo('login');
                      setError('');
                    }}
                  >
                    Iniciar Sesión
                  </button>
                </li>
                <li className="nav-item">
                  <button
                    type="button"
                    className={`nav-link btn-sm ${modo === 'register' ? 'active bg-dark text-white' : 'text-dark'}`}
                    onClick={() => {
                      setModo('register');
                      setError('');
                    }}
                  >
                    Crear Cuenta
                  </button>
                </li>
              </ul>

              {modo === 'login' ? (
                <form onSubmit={handleLogin}>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Correo Electrónico</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="correo@sonidovivo.cl"
                      value={loginForm.email}
                      onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small fw-semibold">Contraseña</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="••••••••"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-marca w-100 fw-semibold py-2" disabled={cargando}>
                    {cargando ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Autenticando...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-box-arrow-in-right me-2"></i>
                        Ingresar
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleRegister}>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Nombre Completo *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ej: Camila Rojas"
                      value={registroForm.nombre}
                      onChange={(e) => setRegistroForm({ ...registroForm, nombre: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label small fw-semibold">Correo Electrónico *</label>
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      placeholder="camila@correo.cl"
                      value={registroForm.email}
                      onChange={(e) => setRegistroForm({ ...registroForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold">RUT *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="12.345.678-5"
                        value={registroForm.rut}
                        onChange={(e) => setRegistroForm({ ...registroForm, rut: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold">Ciudad *</label>
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        value={registroForm.ciudad}
                        onChange={(e) => setRegistroForm({ ...registroForm, ciudad: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label small fw-semibold">Contraseña (mín. 6 caracteres) *</label>
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      value={registroForm.password}
                      onChange={(e) => setRegistroForm({ ...registroForm, password: e.target.value })}
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-dark w-100 fw-semibold py-2" disabled={cargando}>
                    {cargando ? 'Registrando...' : 'Registrarme como Cliente'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-md-5 col-lg-4">
          <div className="card border-0 shadow-sm p-4 bg-light h-100">
            <h6 className="fw-bold mb-2">
              <i className="bi bi-key-fill text-danger me-2"></i>
              Cuentas de Demostración
            </h6>
            <p className="text-muted small mb-3">
              Usa estas cuentas sembradas en MySQL para probar los permisos de cada rol vía API REST y JWT:
            </p>
            <div className="d-grid gap-2">
              {CUENTAS_DEMO.map((c) => (
                <button
                  key={c.email}
                  type="button"
                  className="btn btn-white bg-white border text-start p-2 shadow-sm"
                  onClick={() => rellenarDemo(c)}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className={`badge ${c.badge}`}>{c.rol}</span>
                    <span className="small text-danger fw-semibold">Autocompletar</span>
                  </div>
                  <div className="small fw-semibold text-dark text-truncate">{c.email}</div>
                </button>
              ))}
            </div>
            <div className="alert alert-secondary small mt-3 mb-0">
              <i className="bi bi-info-circle me-1"></i>
              Al iniciar sesión, el token JWT se conserva tras recargar la página y se valida con{' '}
              <code>GET /api/auth/me</code>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
