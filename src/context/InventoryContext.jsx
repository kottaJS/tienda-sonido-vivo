import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { categoriasApi, pedidosApi, productosApi } from '../services/api';
import { useAuth } from './AuthContext';

const InventoryContext = createContext();

export function InventoryProvider({ children }) {
  const { usuario, estaAutenticado } = useAuth();

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [cargandoPedidos, setCargandoPedidos] = useState(false);
  const [errorBackend, setErrorBackend] = useState('');

  const recargarCatalogo = useCallback(async () => {
    setCargandoProductos(true);
    try {
      const [prods, cats] = await Promise.all([
        productosApi.listar(),
        categoriasApi.listar()
      ]);
      setProductos(prods);
      setCategorias(cats);
      setErrorBackend('');
    } catch (err) {
      setErrorBackend(err.message || 'No se pudo cargar el catálogo desde la API');
    } finally {
      setCargandoProductos(false);
    }
  }, []);

  const recargarPedidos = useCallback(async () => {
    if (!estaAutenticado || !usuario) {
      setPedidos([]);
      return [];
    }
    setCargandoPedidos(true);
    try {
      const esPersonal = usuario.rol === 'Administrador' || usuario.rol === 'Vendedor';
      const lista = esPersonal
        ? await pedidosApi.listarTodos()
        : await pedidosApi.misPedidos();
      setPedidos(lista);
      return lista;
    } catch {
      setPedidos([]);
      return [];
    } finally {
      setCargandoPedidos(false);
    }
  }, [estaAutenticado, usuario]);

  useEffect(() => {
    recargarCatalogo();
  }, [recargarCatalogo]);

  useEffect(() => {
    recargarPedidos();
  }, [recargarPedidos]);

  const registrarPedido = async (datosCliente, items, tipoEnvio, metodoPago) => {
    const payload = {
      nombre: datosCliente.nombre,
      apellido: datosCliente.apellido,
      rut: datosCliente.rut,
      email: datosCliente.email,
      telefono: datosCliente.telefono,
      tipoEntrega: tipoEnvio,
      direccion: datosCliente.direccion,
      ciudad: datosCliente.ciudad,
      comuna: datosCliente.comuna,
      metodoPago,
      notas: datosCliente.notas || '',
      items: items.map((i) => ({
        productoId: i.id,
        cantidad: i.cantidad
      }))
    };

    const nuevoPedido = await pedidosApi.crear(payload);
    await Promise.all([recargarCatalogo(), recargarPedidos()]);
    return nuevoPedido;
  };

  const actualizarEstadoPedido = async (pedidoId, nuevoEstado) => {
    const actualizado = await pedidosApi.actualizarEstado(pedidoId, nuevoEstado);
    setPedidos((prev) => prev.map((p) => (p.id === pedidoId ? actualizado : p)));
    await recargarCatalogo();
    return actualizado;
  };

  const actualizarStockProducto = async (productoId, nuevoStock) => {
    const actualizado = await productosApi.actualizarStock(
      productoId,
      Math.max(0, parseInt(nuevoStock, 10) || 0)
    );
    setProductos((prev) => prev.map((p) => (p.id === productoId ? actualizado : p)));
    return actualizado;
  };

  const agregarProducto = async (nuevoProd) => {
    const creado = await productosApi.crear(nuevoProd);
    setProductos((prev) => [creado, ...prev]);
    return creado;
  };

  const actualizarProducto = async (productoId, datos) => {
    const actualizado = await productosApi.actualizar(productoId, datos);
    setProductos((prev) => prev.map((p) => (p.id === productoId ? actualizado : p)));
    return actualizado;
  };

  const eliminarProducto = async (productoId) => {
    await productosApi.eliminar(productoId);
    setProductos((prev) => prev.filter((p) => p.id !== productoId));
  };

  const resetearCatalogo = async () => {
    const lista = await productosApi.restablecer();
    setProductos(lista);
    return lista;
  };

  return (
    <InventoryContext.Provider
      value={{
        productos,
        categorias,
        pedidos,
        cargandoProductos,
        cargandoPedidos,
        errorBackend,
        recargarCatalogo,
        recargarPedidos,
        registrarPedido,
        actualizarEstadoPedido,
        actualizarStockProducto,
        agregarProducto,
        actualizarProducto,
        eliminarProducto,
        resetearCatalogo
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory debe ser usado dentro de un InventoryProvider');
  }
  return context;
}
