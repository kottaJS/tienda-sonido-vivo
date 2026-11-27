const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081/api';
const TOKEN_KEY = 'sv_jwt_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    auth = true,
    skipUnauthorizedHandler = false
  } = options;

  const headers = {
    Accept: 'application/json'
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new ApiError(
      'No se pudo conectar con el servidor backend (verifica que Spring Boot esté activo en el puerto 8081).',
      0
    );
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHandler && unauthorizedHandler) {
      unauthorizedHandler(data?.message || 'Tu sesión expiró o el token no es válido.');
    }
    const msg = data?.message || `Error HTTP ${response.status}`;
    throw new ApiError(msg, response.status, data?.fieldErrors || null);
  }

  return data;
}

export const authApi = {
  login: (credenciales) =>
    request('/auth/login', {
      method: 'POST',
      body: credenciales,
      auth: false,
      skipUnauthorizedHandler: true
    }),
  register: (datos) =>
    request('/auth/register', {
      method: 'POST',
      body: datos,
      auth: false,
      skipUnauthorizedHandler: true
    }),
  me: () => request('/auth/me')
};

export const categoriasApi = {
  listar: () => request('/categorias', { auth: false }),
  crear: (datos) => request('/categorias', { method: 'POST', body: datos })
};

export const productosApi = {
  listar: (categoria, q) => {
    const params = new URLSearchParams();
    if (categoria && categoria !== 'Todas') params.set('categoria', categoria);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request(`/productos${qs ? `?${qs}` : ''}`, { auth: false });
  },
  obtener: (id) => request(`/productos/${encodeURIComponent(id)}`, { auth: false }),
  crear: (producto) => request('/productos', { method: 'POST', body: producto }),
  actualizar: (id, producto) =>
    request(`/productos/${encodeURIComponent(id)}`, { method: 'PUT', body: producto }),
  actualizarStock: (id, stock) =>
    request(`/productos/${encodeURIComponent(id)}/stock`, {
      method: 'PATCH',
      body: { stock }
    }),
  eliminar: (id) =>
    request(`/productos/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  restablecer: () => request('/productos/restablecer', { method: 'POST' })
};

export const pedidosApi = {
  listarTodos: () => request('/pedidos'),
  misPedidos: () => request('/pedidos/mis-pedidos'),
  obtener: (id) => request(`/pedidos/${encodeURIComponent(id)}`),
  crear: (pedido) => request('/pedidos', { method: 'POST', body: pedido }),
  actualizarEstado: (id, estado) =>
    request(`/pedidos/${encodeURIComponent(id)}/estado`, {
      method: 'PATCH',
      body: { estado }
    }),
  eliminar: (id) => request(`/pedidos/${encodeURIComponent(id)}`, { method: 'DELETE' })
};

export const usuariosApi = {
  listar: () => request('/usuarios'),
  crear: (usuario) => request('/usuarios', { method: 'POST', body: usuario }),
  actualizar: (id, usuario) =>
    request(`/usuarios/${id}`, { method: 'PUT', body: usuario }),
  cambiarRol: (id, rol) =>
    request(`/usuarios/${id}/rol`, { method: 'PATCH', body: { rol } }),
  eliminar: (id) => request(`/usuarios/${id}`, { method: 'DELETE' })
};

export { API_BASE_URL };
