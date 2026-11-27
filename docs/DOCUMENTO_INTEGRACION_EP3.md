# Documento de Integración Frontend–Backend (EP3)
**Proyecto:** Tienda Online Sonido Vivo (Forma B · Viña del Mar)  
**Asignatura:** DSY1104 – Desarrollo Fullstack II · Sección 006D · Grupo 02  
**Integrantes:** Maximiliano Dinamarca, Patricio Muñoz

---

## 1. Arquitectura General
La solución sigue una arquitectura cliente-servidor desacoplada mediante API REST JSON y autenticación *stateless* con JSON Web Tokens (JWT):

1. **Frontend (`src/`)**: React 18 + Vite (`http://localhost:8080`), React Router v6, Bootstrap 5 y Leaflet.
   - Capa de servicios HTTP centralizada en `src/services/api.js`.
   - Manejo de sesión y perfil en `src/context/AuthContext.jsx`.
   - Sincronización de catálogo, categorías y pedidos en `src/context/InventoryContext.jsx`.
   - Protección de vistas y roles en `src/components/ProtectedRoute.jsx`.
2. **Backend (`backend/`)**: Spring Boot 3.5.7 (`http://localhost:8081`), Java 21, Spring Security 6, JJWT 0.12.6, Spring Data JPA/Hibernate y SpringDoc OpenAPI 2.8.8.
3. **Base de Datos**: MySQL (`sonido_vivo_db`, puerto `3306`), con inicialización automática de esquema (`hibernate.ddl-auto=update`) y carga inicial idempotente en `DataInitializer.java`.

```
[React SPA :8080] --(HTTP/JSON + Bearer JWT)--> [Spring Boot API :8081] --(JPA/Hibernate)--> [MySQL :3306]
```

---

## 2. Modelo de Datos y Reglas de Negocio
### Entidades JPA (`backend/src/main/java/cl/sonidovivo/backend/model/`)
- **`Categoria`** (`categorias`): `id`, `nombre` (único), `descripcion`.
- **`Producto`** (`productos`): `id` (SKU, ej. `GA001`), `categoria_id` (FK), `nombre`, `marca`, `modelo`, `stock`, `precio`, `descripcion`, `imagen`, `activo`.
- **`Usuario`** (`usuarios`): `id`, `nombre`, `email` (único), `password_hash` (BCrypt), `rut`, `ciudad`, `rol` (`ADMINISTRADOR`, `VENDEDOR`, `CLIENTE`), `activo`.
- **`Pedido`** (`pedidos`): `id` (código `SV-XXXX`), `usuario_id` (FK), `fecha_creacion`, `fecha_texto`, `cliente_nombre`, `rut`, `email`, `telefono`, `tipo_entrega` (`retiro` / `domicilio`), `direccion`, `ciudad`, `comuna`, `metodo_pago`, `notas`, `estado` (`EN_PREPARACION`, `DESPACHADO`, `ENTREGADO`, `CANCELADO`), `subtotal`, `costo_envio`, `total`.
- **`DetallePedido`** (`detalle_pedidos`): `id`, `pedido_id` (FK), `producto_id` (FK), `nombre_producto`, `cantidad`, `precio_unitario`, `subtotal`.

### Reglas de Negocio Implementadas
- **Validación de RUT chileno (Módulo 11)** en `RutValidator.java` al registrar clientes, crear/editar usuarios y generar pedidos.
- **Descuento transaccional de stock** en `PedidoService.crearPedido`: verifica stock disponible por cada ítem antes de confirmar y calcula `subtotal`, `costoEnvio` (\$4.990 para domicilio, \$0 para retiro) y `total` en el servidor.
- **Restauración automática de stock**: si un pedido pasa a estado `Cancelado` desde otro estado, se devuelve el stock de sus ítems; si se reactiva, se vuelve a descontar validando disponibilidad.
- **Integridad referencial en productos**: al eliminar un producto con historial en `detalle_pedidos`, se realiza baja lógica (`activo = false`) para conservar los comprobantes históricos.

---

## 3. API REST y Seguridad JWT
### Configuración de Seguridad (`SecurityConfig.java`)
- Política de sesión `STATELESS` y CORS habilitado para `http://localhost:8080`, `http://localhost:5173` y `http://127.0.0.1:8080`.
- Filtro `JwtAuthenticationFilter` valida el encabezado `Authorization: Bearer <token>`, carga `CustomUserDetailsService` y puebla `SecurityContextHolder`.
- `RestAuthEntryPoint` retorna `401 Unauthorized` JSON ante token ausente, expirado o manipulado; `RestAccessDeniedHandler` retorna `403 Forbidden` JSON ante falta de rol.

### Endpoints Principales
| Recurso | Método y Ruta | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| Auth | `POST /api/auth/login` | Público | Autentica y retorna JWT + perfil |
| Auth | `POST /api/auth/register` | Público | Registra cliente y retorna JWT |
| Auth | `GET /api/auth/me` | Autenticado | Valida token vigente y retorna perfil |
| Categorías | `GET /api/categorias` | Público | Lista categorías |
| Categorías | `POST /api/categorias` | `ADMINISTRADOR` | Crea categoría |
| Productos | `GET /api/productos` | Público | Lista catálogo activo (filtros `categoria`, `q`) |
| Productos | `GET /api/productos/{id}` | Público | Detalle de producto por SKU |
| Productos | `POST /api/productos` | `ADMINISTRADOR` | Crea producto |
| Productos | `PUT /api/productos/{id}` | `ADMINISTRADOR` | Edita producto |
| Productos | `PATCH /api/productos/{id}/stock` | `ADMINISTRADOR`, `VENDEDOR` | Actualiza stock |
| Productos | `DELETE /api/productos/{id}` | `ADMINISTRADOR` | Elimina/desactiva producto |
| Productos | `POST /api/productos/restablecer` | `ADMINISTRADOR` | Repone catálogo inicial |
| Pedidos | `GET /api/pedidos` | `ADMINISTRADOR`, `VENDEDOR` | Lista todos los pedidos |
| Pedidos | `GET /api/pedidos/mis-pedidos` | Autenticado | Lista pedidos del usuario actual |
| Pedidos | `GET /api/pedidos/{id}` | Dueño o Personal | Consulta un pedido |
| Pedidos | `POST /api/pedidos` | Autenticado | Crea pedido y descuenta stock |
| Pedidos | `PATCH /api/pedidos/{id}/estado` | `ADMINISTRADOR`, `VENDEDOR` | Cambia estado del pedido |
| Pedidos | `DELETE /api/pedidos/{id}` | `ADMINISTRADOR` | Elimina pedido |
| Usuarios | `GET/POST/PUT/PATCH/DELETE /api/usuarios` | `ADMINISTRADOR` | Gestión completa de usuarios y roles |

Documentación interactiva disponible en: `http://localhost:8081/swagger-ui.html`.

---

## 4. Integración en Frontend React
- **`src/services/api.js`**: Centraliza `fetch` contra `VITE_API_URL` (`http://localhost:8081/api`), inyecta automáticamente `Authorization: Bearer <token>` y dispara `unauthorizedHandler` en respuestas `401`.
- **`src/context/AuthContext.jsx`**: Persiste `sv_jwt_token` y `sv_auth_user` en `localStorage`. Al recargar la aplicación, ejecuta `GET /api/auth/me` para validar que el token siga vigente. Si el backend responde `401`, limpia la sesión y muestra un aviso en `/login`.
- **`src/components/ProtectedRoute.jsx`**:
  - `/checkout` y `/mis-compras`: requieren sesión activa (redirigen a `/login` si no hay sesión).
  - `/admin`: requiere rol `Administrador` o `Vendedor`. Si un `Cliente` autenticado intenta ingresar por URL, muestra vista de **Acceso Denegado (403)**.
- **`src/components/Navbar.jsx`**: Oculta el enlace `Panel {rol}` para clientes o visitantes y muestra estado real de sesión y botón `Salir`.

---

## 5. Configuración y Ejecución Reproducible
1. **Variables de entorno de ejemplo**:
   - Backend: `backend/.env.example` (`SERVER_PORT`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ALLOWED_ORIGINS`).
   - Frontend: `.env.example` (`VITE_API_URL=http://localhost:8081/api`).
2. **Base de datos MySQL**:
   - Opción A (XAMPP): iniciar MySQL en puerto `3306`.
   - Opción B (Docker): `docker compose -f backend/docker-compose.yml up -d`.
3. **Levantar Backend**:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
4. **Levantar Frontend**:
   ```bash
   npm install
   npm run dev
   ```

---

## 6. Pruebas de Integración y Unitarias Verificadas
- **Backend (`backend/src/test/java/cl/sonidovivo/backend/SonidoVivoBackendTests.java`)**:
  5 pruebas de integración con `@SpringBootTest`, `@AutoConfigureMockMvc` y H2 en modo MySQL (`mvn -f backend/pom.xml test`):
  1. Disponibilidad pública de catálogo, categorías y OpenAPI `/v3/api-docs`.
  2. Login JWT, validación `/api/auth/me` y rechazo `401` con token ausente o inválido.
  3. Control de acceso por roles (`403` para Cliente/Vendedor en rutas de Admin, `200` para Vendedor en `PATCH /api/productos/{id}/stock`, CRUD completo para Admin).
  4. Flujo de checkout (`POST /api/pedidos`) con descuento de stock y restauración al cancelar pedido.
  5. Registro de nuevo cliente (`POST /api/auth/register`) con validación de RUT.
- **Frontend (`src/test/`)**:
  14 pruebas en 3 archivos (`npm test` con Vitest + React Testing Library), cubriendo utilidades (`validaciones.test.js`), componentes (`componentes.test.jsx`) y protección de rutas + expiración de sesión JWT (`auth_rutas.test.jsx`).
