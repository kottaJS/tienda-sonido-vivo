import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  authApi,
  usuariosApi,
  getToken,
  setToken,
  clearToken,
  setUnauthorizedHandler
} from '../services/api';

const AuthContext = createContext();
const USER_STORAGE_KEY = 'sv_auth_user';

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const token = getToken();
    const guardado = localStorage.getItem(USER_STORAGE_KEY);
    if (token && guardado) {
      try {
        return JSON.parse(guardado);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [cargandoSesion, setCargandoSesion] = useState(() => Boolean(getToken()));
  const [sesionExpirada, setSesionExpirada] = useState('');
  const [usuariosSistema, setUsuariosSistema] = useState([]);

  const cerrarSesionInterno = useCallback((mensajeExpiracion = '') => {
    clearToken();
    localStorage.removeItem(USER_STORAGE_KEY);
    setUsuario(null);
    setUsuariosSistema([]);
    if (mensajeExpiracion) {
      setSesionExpirada(mensajeExpiracion);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      cerrarSesionInterno(msg || 'Tu sesión ha expirado o es inválida. Inicia sesión nuevamente.');
    });
    return () => setUnauthorizedHandler(null);
  }, [cerrarSesionInterno]);

  useEffect(() => {
    let activo = true;
    const token = getToken();

    if (!token) {
      setCargandoSesion(false);
      return;
    }

    authApi
      .me()
      .then((perfil) => {
        if (!activo) return;
        setUsuario(perfil);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(perfil));
      })
      .catch(() => {
        if (!activo) return;
        cerrarSesionInterno('Tu sesión anterior expiró o el token no es válido.');
      })
      .finally(() => {
        if (activo) setCargandoSesion(false);
      });

    return () => {
      activo = false;
    };
  }, [cerrarSesionInterno]);

  const cargarUsuarios = useCallback(async () => {
    if (usuario?.rol !== 'Administrador') {
      setUsuariosSistema([]);
      return [];
    }
    const lista = await usuariosApi.listar();
    setUsuariosSistema(lista);
    return lista;
  }, [usuario?.rol]);

  useEffect(() => {
    if (usuario?.rol === 'Administrador') {
      cargarUsuarios().catch(() => {});
    } else {
      setUsuariosSistema([]);
    }
  }, [usuario?.rol, cargarUsuarios]);

  const login = async (email, password) => {
    const res = await authApi.login({ email, password });
    setToken(res.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.usuario));
    setUsuario(res.usuario);
    setSesionExpirada('');
    return res.usuario;
  };

  const register = async (datos) => {
    const res = await authApi.register(datos);
    setToken(res.token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.usuario));
    setUsuario(res.usuario);
    setSesionExpirada('');
    return res.usuario;
  };

  const logout = () => {
    cerrarSesionInterno('');
  };

  const limpiarAvisoSesion = () => {
    setSesionExpirada('');
  };

  const agregarUsuario = async (nuevo) => {
    const creado = await usuariosApi.crear(nuevo);
    setUsuariosSistema((prev) => [...prev, creado]);
    return creado;
  };

  const actualizarUsuario = async (id, datosActualizados) => {
    const actualizado = await usuariosApi.actualizar(id, datosActualizados);
    setUsuariosSistema((prev) => prev.map((u) => (u.id === id ? actualizado : u)));
    if (usuario && usuario.id === id) {
      setUsuario(actualizado);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(actualizado));
    }
    return actualizado;
  };

  const cambiarRolUsuario = async (id, rol) => {
    const actualizado = await usuariosApi.cambiarRol(id, rol);
    setUsuariosSistema((prev) => prev.map((u) => (u.id === id ? actualizado : u)));
    return actualizado;
  };

  const eliminarUsuario = async (id) => {
    await usuariosApi.eliminar(id);
    setUsuariosSistema((prev) => prev.filter((u) => u.id !== id));
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        estaAutenticado: Boolean(usuario && getToken()),
        cargandoSesion,
        sesionExpirada,
        limpiarAvisoSesion,
        login,
        register,
        logout,
        usuariosSistema,
        cargarUsuarios,
        agregarUsuario,
        actualizarUsuario,
        cambiarRolUsuario,
        eliminarUsuario
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
}
