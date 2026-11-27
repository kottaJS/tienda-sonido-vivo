import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useInventory } from '../context/InventoryContext';
import { formatPrecio } from '../utils/formatters';

const CATEGORIAS_VALIDAS = [
  'Guitarras Acústicas',
  'Guitarras Eléctricas',
  'Bajos Eléctricos',
  'Baterías',
  'Teclados y Pianos',
  'Amplificadores',
  'Micrófonos',
  'Pedales de Efectos',
  'Accesorios',
  'Estudio y Grabación'
];

const PRODUCTO_VACIO = {
  id: '',
  categoria: 'Guitarras Acústicas',
  nombre: '',
  marca: '',
  modelo: '',
  precio: '',
  stock: '',
  descripcion: '',
  imagen: ''
};

export default function AdminPage() {
  const {
    usuario,
    usuariosSistema,
    agregarUsuario,
    cambiarRolUsuario,
    eliminarUsuario
  } = useAuth();

  const {
    productos,
    categorias,
    pedidos,
    actualizarEstadoPedido,
    actualizarStockProducto,
    agregarProducto,
    actualizarProducto,
    eliminarProducto,
    resetearCatalogo
  } = useInventory();

  const [tabActiva, setTabActiva] = useState('pedidos');
  const [filtroStock, setFiltroStock] = useState('');
  const [stockEdits, setStockEdits] = useState({});
  const [feedback, setFeedback] = useState({ tipo: '', texto: '' });

  const [mostrarFormProducto, setMostrarFormProducto] = useState(false);
  const [editandoProductoId, setEditandoProductoId] = useState(null);
  const [formProd, setFormProd] = useState(PRODUCTO_VACIO);

  const [nuevoUsuario, setNuevoUsuario] = useState({
    nombre: '',
    email: '',
    rut: '',
    rol: 'Cliente',
    ciudad: 'Viña del Mar',
    password: ''
  });

  const esAdmin = usuario?.rol === 'Administrador';
  const categoriasOpciones =
    categorias.length > 0 ? categorias.map((c) => c.nombre) : CATEGORIAS_VALIDAS;

  const mostrarFeedback = (tipo, texto) => {
    setFeedback({ tipo, texto });
  };

  const totalVentas = pedidos.reduce(
    (acc, p) => (p.estado !== 'Cancelado' ? acc + p.total : acc),
    0
  );
  const pedidosPendientes = pedidos.filter((p) => p.estado === 'En preparación').length;
  const stockCriticoCount = productos.filter((p) => p.stock <= 3).length;

  const handleEstadoPedido = async (pedidoId, nuevoEstado) => {
    try {
      await actualizarEstadoPedido(pedidoId, nuevoEstado);
      mostrarFeedback('success', `Pedido ${pedidoId} actualizado a "${nuevoEstado}".`);
    } catch (err) {
      mostrarFeedback('danger', err.message || 'No se pudo actualizar el estado del pedido.');
    }
  };

  const handleStockInputChange = (id, valor) => {
    setStockEdits((prev) => ({ ...prev, [id]: valor }));
  };

  const handleGuardarStock = async (id) => {
    const valor = stockEdits[id];
    if (valor === undefined || valor === '') return;
    try {
      await actualizarStockProducto(id, parseInt(valor, 10));
      mostrarFeedback('success', `Stock del producto ${id} actualizado correctamente.`);
    } catch (err) {
      mostrarFeedback('danger', err.message || 'No se pudo actualizar el stock.');
    }
  };

  const abrirNuevoProducto = () => {
    setEditandoProductoId(null);
    setFormProd(PRODUCTO_VACIO);
    setMostrarFormProducto(true);
  };

  const abrirEditarProducto = (prod) => {
    setEditandoProductoId(prod.id);
    setFormProd({
      id: prod.id,
      categoria: prod.categoria,
      nombre: prod.nombre,
      marca: prod.marca,
      modelo: prod.modelo || '',
      precio: String(prod.precio),
      stock: String(prod.stock),
      descripcion: prod.descripcion || '',
      imagen: prod.imagen || ''
    });
    setMostrarFormProducto(true);
  };

  const handleGuardarProducto = async (e) => {
    e.preventDefault();
    if (!formProd.nombre || !formProd.marca || !formProd.precio || formProd.stock === '') {
      mostrarFeedback('danger', 'Completa los campos obligatorios del producto.');
      return;
    }

    const payload = {
      id: formProd.id.trim() ? formProd.id.trim().toUpperCase() : null,
      categoria: formProd.categoria,
      nombre: formProd.nombre.trim(),
      marca: formProd.marca.trim(),
      modelo: formProd.modelo.trim(),
      precio: parseInt(formProd.precio, 10) || 0,
      stock: parseInt(formProd.stock, 10) || 0,
      descripcion: formProd.descripcion.trim(),
      imagen: formProd.imagen.trim() || null
    };

    try {
      if (editandoProductoId) {
        await actualizarProducto(editandoProductoId, payload);
        mostrarFeedback('success', `Producto ${editandoProductoId} actualizado en MySQL.`);
      } else {
        const creado = await agregarProducto(payload);
        mostrarFeedback('success', `Producto ${creado.id} agregado al catálogo.`);
      }
      setFormProd(PRODUCTO_VACIO);
      setEditandoProductoId(null);
      setMostrarFormProducto(false);
    } catch (err) {
      mostrarFeedback('danger', err.message || 'Error al guardar el producto.');
    }
  };

  const handleEliminarProducto = async (prod) => {
    if (!confirm(`¿Eliminar producto ${prod.nombre}?`)) return;
    try {
      await eliminarProducto(prod.id);
      mostrarFeedback('success', `Producto ${prod.id} eliminado del catálogo activo.`);
    } catch (err) {
      mostrarFeedback('danger', err.message || 'No se pudo eliminar el producto.');
    }
  };

  const handleResetearCatalogo = async () => {
    try {
      await resetearCatalogo();
      mostrarFeedback('success', 'Catálogo inicial de Sonido Vivo restablecido en MySQL.');
    } catch (err) {
      mostrarFeedback('danger', err.message || 'No se pudo restablecer el catálogo.');
    }
  };

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    if (!nuevoUsuario.nombre || !nuevoUsuario.email || !nuevoUsuario.rut) {
      mostrarFeedback('danger', 'Completa los campos obligatorios del nuevo usuario.');
      return;
    }
    try {
      await agregarUsuario({
        ...nuevoUsuario,
        password: nuevoUsuario.password.trim() || null
      });
      setNuevoUsuario({
        nombre: '',
        email: '',
        rut: '',
        rol: 'Cliente',
        ciudad: 'Viña del Mar',
        password: ''
      });
      mostrarFeedback('success', 'Usuario creado exitosamente en la base de datos.');
    } catch (err) {
      mostrarFeedback('danger', err.message || 'Error al crear el usuario.');
    }
  };

  const handleCambiarRol = async (id, rol) => {
    try {
      await cambiarRolUsuario(id, rol);
      mostrarFeedback('success', 'Rol actualizado correctamente.');
    } catch (err) {
      mostrarFeedback('danger', err.message || 'No se pudo cambiar el rol.');
    }
  };

  const handleEliminarUsuario = async (id) => {
    try {
      await eliminarUsuario(id);
      mostrarFeedback('success', 'Usuario eliminado.');
    } catch (err) {
      mostrarFeedback('danger', err.message || 'No se pudo eliminar el usuario.');
    }
  };

  const productosFiltrados = productos.filter(
    (p) =>
      p.nombre.toLowerCase().includes(filtroStock.toLowerCase()) ||
      p.marca.toLowerCase().includes(filtroStock.toLowerCase()) ||
      p.id.toLowerCase().includes(filtroStock.toLowerCase()) ||
      p.categoria.toLowerCase().includes(filtroStock.toLowerCase())
  );

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h2 className="fw-bold mb-1">Panel de Administración y Bodega</h2>
          <div className="text-secondary small">
            Usuario activo: <strong>{usuario?.nombre}</strong> — Rol del sistema:{' '}
            <span className="badge bg-dark">{usuario?.rol}</span>
          </div>
        </div>
        <div>
          {esAdmin && (
            <button className="btn btn-outline-secondary btn-sm" onClick={handleResetearCatalogo}>
              <i className="bi bi-arrow-clockwise me-1"></i> Restablecer Catálogo Original
            </button>
          )}
        </div>
      </div>

      {feedback.texto && (
        <div
          className={`alert alert-${feedback.tipo} alert-dismissible fade show small shadow-sm mb-4`}
          role="alert"
        >
          {feedback.texto}
          <button
            type="button"
            className="btn-close"
            onClick={() => setFeedback({ tipo: '', texto: '' })}
            aria-label="Cerrar"
          ></button>
        </div>
      )}

      <div className="card mb-4 border shadow-sm bg-white">
        <div className="card-body p-3">
          <div className="row text-center g-3">
            <div className="col-6 col-md-3 border-end">
              <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.75rem' }}>
                Total Facturado
              </div>
              <div className="fs-4 fw-bold text-dark mt-1">{formatPrecio(totalVentas)}</div>
              <div className="text-secondary small" style={{ fontSize: '0.78rem' }}>
                {pedidos.length} pedidos en sistema
              </div>
            </div>
            <div className="col-6 col-md-3 border-end">
              <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.75rem' }}>
                En Preparación
              </div>
              <div className="fs-4 fw-bold text-dark mt-1">{pedidosPendientes}</div>
              <div className="text-secondary small" style={{ fontSize: '0.78rem' }}>
                Pendientes de entrega
              </div>
            </div>
            <div className="col-6 col-md-3 border-end">
              <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.75rem' }}>
                Stock Bajo o Crítico
              </div>
              <div className="fs-4 fw-bold text-dark mt-1">{stockCriticoCount}</div>
              <div className="text-secondary small" style={{ fontSize: '0.78rem' }}>
                ≤ 3 unidades en bodega
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.75rem' }}>
                Catálogo Activo
              </div>
              <div className="fs-4 fw-bold text-dark mt-1">{productos.length}</div>
              <div className="text-secondary small" style={{ fontSize: '0.78rem' }}>
                Instrumentos registrados
              </div>
            </div>
          </div>
        </div>
      </div>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            className={`nav-link ${tabActiva === 'pedidos' ? 'active fw-bold' : ''}`}
            onClick={() => setTabActiva('pedidos')}
          >
            <i className="bi bi-box-seam me-1"></i> Pedidos ({pedidos.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${tabActiva === 'inventario' ? 'active fw-bold' : ''}`}
            onClick={() => setTabActiva('inventario')}
          >
            <i className="bi bi-card-checklist me-1"></i> Control de Stock ({productos.length})
          </button>
        </li>
        {esAdmin && (
          <li className="nav-item">
            <button
              className={`nav-link ${tabActiva === 'usuarios' ? 'active fw-bold' : ''}`}
              onClick={() => setTabActiva('usuarios')}
            >
              <i className="bi bi-people me-1"></i> Usuarios ({usuariosSistema.length})
            </button>
          </li>
        )}
      </ul>

      {tabActiva === 'pedidos' && (
        <div className="card border shadow-sm p-4">
          <h5 className="fw-bold mb-3">Registro Central de Pedidos</h5>
          <div className="table-responsive">
            <table className="table table-hover align-middle small mb-0">
              <thead className="table-light">
                <tr>
                  <th>N° Orden</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th>Contacto</th>
                  <th>Modalidad</th>
                  <th>Total</th>
                  <th>Estado del Pedido</th>
                </tr>
              </thead>
              <tbody>
                {pedidos.map((p) => (
                  <tr key={p.id}>
                    <td className="fw-bold">{p.id}</td>
                    <td>{p.fecha}</td>
                    <td>
                      <div className="fw-semibold">{p.cliente}</div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        RUT: {p.rut}
                      </div>
                    </td>
                    <td>
                      <div>{p.telefono}</div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        {p.email}
                      </div>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border">
                        {p.tipoEntrega === 'retiro' ? 'Retiro en Tienda' : 'Despacho'}
                      </span>
                    </td>
                    <td className="fw-bold">{formatPrecio(p.total)}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={p.estado}
                        onChange={(e) => handleEstadoPedido(p.id, e.target.value)}
                        style={{ maxWidth: '160px' }}
                      >
                        <option value="En preparación">En preparación</option>
                        <option value="Despachado">Despachado</option>
                        <option value="Entregado">Entregado</option>
                        <option value="Cancelado">Cancelado</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tabActiva === 'inventario' && (
        <div className="card border shadow-sm p-4">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <div>
              <h5 className="fw-bold mb-0">Inventario y Stock</h5>
              <div className="small text-muted">
                {esAdmin
                  ? 'Crea, edita, elimina productos o ajusta existencias.'
                  : 'Ajusta existencias en bodega (Rol Vendedor).'}
              </div>
            </div>
            {esAdmin && (
              <div>
                <button
                  className="btn btn-dark btn-sm"
                  onClick={() =>
                    mostrarFormProducto ? setMostrarFormProducto(false) : abrirNuevoProducto()
                  }
                >
                  <i className="bi bi-plus-lg me-1"></i>
                  {mostrarFormProducto ? 'Cerrar Formulario' : 'Agregar Producto'}
                </button>
              </div>
            )}
          </div>

          {mostrarFormProducto && esAdmin && (
            <div className="card bg-light border p-4 mb-4">
              <h6 className="fw-bold text-dark mb-3">
                {editandoProductoId
                  ? `Editar Producto (${editandoProductoId})`
                  : 'Nuevo Producto para la Tienda'}
              </h6>
              <form onSubmit={handleGuardarProducto}>
                <div className="row g-3">
                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-semibold">Código Producto</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ej: GA010 (Opcional)"
                      value={formProd.id}
                      disabled={Boolean(editandoProductoId)}
                      onChange={(e) => setFormProd({ ...formProd, id: e.target.value })}
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label className="form-label small fw-semibold">Categoría *</label>
                    <select
                      className="form-select form-select-sm"
                      value={formProd.categoria}
                      onChange={(e) => setFormProd({ ...formProd, categoria: e.target.value })}
                    >
                      {categoriasOpciones.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 col-md-5">
                    <label className="form-label small fw-semibold">Nombre del Producto *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ej: Guitarra Electroacústica Cutaway"
                      value={formProd.nombre}
                      onChange={(e) => setFormProd({ ...formProd, nombre: e.target.value })}
                      required
                    />
                  </div>

                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-semibold">Marca *</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ej: Fender, Ibanez, Yamaha"
                      value={formProd.marca}
                      onChange={(e) => setFormProd({ ...formProd, marca: e.target.value })}
                      required
                    />
                  </div>

                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-semibold">Modelo</label>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Ej: CD-140SCE"
                      value={formProd.modelo}
                      onChange={(e) => setFormProd({ ...formProd, modelo: e.target.value })}
                    />
                  </div>

                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-semibold">Precio (CLP) *</label>
                    <input
                      type="number"
                      min="1"
                      className="form-control form-control-sm"
                      placeholder="Ej: 249990"
                      value={formProd.precio}
                      onChange={(e) => setFormProd({ ...formProd, precio: e.target.value })}
                      required
                    />
                  </div>

                  <div className="col-12 col-md-3">
                    <label className="form-label small fw-semibold">Stock *</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control form-control-sm"
                      placeholder="Ej: 5"
                      value={formProd.stock}
                      onChange={(e) => setFormProd({ ...formProd, stock: e.target.value })}
                      required
                    />
                  </div>

                  <div className="col-12">
                    <label className="form-label small fw-semibold">Descripción Breve</label>
                    <textarea
                      className="form-control form-control-sm"
                      rows="2"
                      placeholder="Detalles técnicos, maderas, cápsulas, etc."
                      value={formProd.descripcion}
                      onChange={(e) => setFormProd({ ...formProd, descripcion: e.target.value })}
                    ></textarea>
                  </div>

                  <div className="col-12 d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm"
                      onClick={() => {
                        setMostrarFormProducto(false);
                        setEditandoProductoId(null);
                      }}
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="btn btn-dark btn-sm px-4">
                      {editandoProductoId ? 'Actualizar Producto' : 'Guardar Producto'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          <div className="mb-3" style={{ maxWidth: '350px' }}>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Buscar por código, marca o nombre..."
              value={filtroStock}
              onChange={(e) => setFiltroStock(e.target.value)}
            />
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle small mb-0">
              <thead className="table-light">
                <tr>
                  <th>Código</th>
                  <th>Categoría</th>
                  <th>Producto</th>
                  <th>Marca / Modelo</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th style={{ width: '180px' }}>Ajustar Stock</th>
                  {esAdmin && <th style={{ width: '80px' }} className="text-end">Acciones</th>}
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.slice(0, 30).map((prod) => {
                  const editVal = stockEdits[prod.id] !== undefined ? stockEdits[prod.id] : prod.stock;
                  return (
                    <tr key={prod.id}>
                      <td className="fw-bold">{prod.id}</td>
                      <td>
                        <span className="badge bg-light text-secondary border">{prod.categoria}</span>
                      </td>
                      <td className="fw-semibold">{prod.nombre}</td>
                      <td>
                        {prod.marca} {prod.modelo}
                      </td>
                      <td>{formatPrecio(prod.precio)}</td>
                      <td>
                        {prod.stock === 0 ? (
                          <span className="text-danger fw-bold">Agotado (0)</span>
                        ) : prod.stock <= 3 ? (
                          <span className="text-warning fw-bold">Bajo ({prod.stock})</span>
                        ) : (
                          <span>{prod.stock} un.</span>
                        )}
                      </td>
                      <td>
                        <div className="input-group input-group-sm">
                          <input
                            type="number"
                            min="0"
                            className="form-control"
                            value={editVal}
                            onChange={(e) => handleStockInputChange(prod.id, e.target.value)}
                          />
                          <button
                            className="btn btn-outline-secondary"
                            type="button"
                            onClick={() => handleGuardarStock(prod.id)}
                          >
                            Guardar
                          </button>
                        </div>
                      </td>
                      {esAdmin && (
                        <td className="text-end">
                          <button
                            className="btn btn-link text-primary p-0 me-2"
                            title="Editar producto"
                            onClick={() => abrirEditarProducto(prod)}
                          >
                            <i className="bi bi-pencil-square"></i>
                          </button>
                          <button
                            className="btn btn-link text-danger p-0"
                            title="Eliminar producto"
                            onClick={() => handleEliminarProducto(prod)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {productosFiltrados.length > 30 && (
            <div className="text-muted small text-center mt-3">
              Mostrando primeros 30 productos de {productosFiltrados.length}. Usa el buscador para filtrar.
            </div>
          )}
        </div>
      )}

      {tabActiva === 'usuarios' && esAdmin && (
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            <div className="card border shadow-sm p-4">
              <h5 className="fw-bold mb-3">Usuarios Registrados</h5>
              <div className="table-responsive">
                <table className="table table-hover align-middle small mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Nombre</th>
                      <th>Email</th>
                      <th>RUT</th>
                      <th>Ciudad</th>
                      <th>Rol</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuariosSistema.map((u) => (
                      <tr key={u.id}>
                        <td className="fw-semibold">{u.nombre}</td>
                        <td>{u.email}</td>
                        <td>{u.rut}</td>
                        <td>{u.ciudad}</td>
                        <td>
                          <select
                            className="form-select form-select-sm"
                            value={u.rol}
                            disabled={u.id === usuario?.id}
                            onChange={(e) => handleCambiarRol(u.id, e.target.value)}
                            style={{ maxWidth: '140px' }}
                          >
                            <option value="Cliente">Cliente</option>
                            <option value="Vendedor">Vendedor</option>
                            <option value="Administrador">Administrador</option>
                          </select>
                        </td>
                        <td>
                          {u.id !== usuario?.id && (
                            <button
                              className="btn btn-link text-danger p-0"
                              onClick={() => handleEliminarUsuario(u.id)}
                              title="Eliminar usuario"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-4">
            <div className="card border shadow-sm p-4 bg-light">
              <h6 className="fw-bold mb-3">Registrar Usuario</h6>
              <form onSubmit={handleCrearUsuario}>
                <div className="mb-2">
                  <label className="form-label small fw-semibold">Nombre Completo *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={nuevoUsuario.nombre}
                    onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, nombre: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-semibold">Correo Electrónico *</label>
                  <input
                    type="email"
                    className="form-control form-control-sm"
                    value={nuevoUsuario.email}
                    onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, email: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-semibold">RUT *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="12.345.678-5"
                    value={nuevoUsuario.rut}
                    onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rut: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-semibold">Ciudad *</label>
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    value={nuevoUsuario.ciudad}
                    onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, ciudad: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-2">
                  <label className="form-label small fw-semibold">Contraseña (opcional)</label>
                  <input
                    type="password"
                    className="form-control form-control-sm"
                    placeholder="Por defecto: SonidoVivo2026!"
                    value={nuevoUsuario.password}
                    onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, password: e.target.value })}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Rol *</label>
                  <select
                    className="form-select form-select-sm"
                    value={nuevoUsuario.rol}
                    onChange={(e) => setNuevoUsuario({ ...nuevoUsuario, rol: e.target.value })}
                  >
                    <option value="Cliente">Cliente</option>
                    <option value="Vendedor">Vendedor</option>
                    <option value="Administrador">Administrador</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-dark btn-sm w-100">
                  Registrar
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
