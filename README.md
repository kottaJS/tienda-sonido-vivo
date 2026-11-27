# Tienda Sonido Vivo (EP3 - DSY1104)

Plataforma fullstack para la tienda de instrumentos musicales y audio profesional **Sonido Vivo** (Calle Valparaíso #580, Viña del Mar).
Evaluación Parcial 3 — DSY1104 Desarrollo Fullstack II (Sección DSY1104-006D · Grupo 02).

## Integrantes
- Maximiliano Dinamarca
- Patricio Muñoz

## Repositorios y Video del Proyecto
- **Frontend React + Vite (este repositorio):** https://github.com/kottaJS/tienda-sonido-vivo
- **Backend Spring Boot + JPA + JWT + MySQL:** https://github.com/kottaJS/tienda-sonido-vivo-backend
- **Video Demostrativo EP3 (Google Drive):** https://drive.google.com/file/d/1ZHqdlHMIx24LuBcvuzxrcKyYOqs-qy8Z/view?usp=sharing

## Requisitos Previos
- **Java JDK 21+**
- **Maven 3.9+** (o Maven Wrapper local)
- **MySQL 8 / MariaDB** (puedes usar XAMPP en puerto `3306` o `docker compose up -d` desde `backend/`)
- **Node.js 20+** y **npm**

## Ejecución Paso a Paso

### 1. Base de Datos y Variables de Entorno
1. Revisa `backend/.env.example` (por defecto apunta a `jdbc:mysql://localhost:3306/sonido_vivo_db` con usuario `root` sin contraseña y puerto `8081`).
2. Levanta MySQL localmente (XAMPP o `docker compose -f backend/docker-compose.yml up -d`). La base `sonido_vivo_db` y sus tablas se crean automáticamente al iniciar el backend.

### 2. Backend Spring Boot (`http://localhost:8081`)
```bash
cd backend
mvn spring-boot:run
```
- **Swagger UI**: `http://localhost:8081/swagger-ui.html`
- **OpenAPI JSON**: `http://localhost:8081/v3/api-docs`

### 3. Frontend React (`http://localhost:8080`)
1. Copia `.env.example` si deseas personalizar `VITE_API_URL` (por defecto `http://localhost:8081/api`).
2. Instala dependencias y levanta Vite:
```bash
npm install
npm run dev
```

## Cuentas de Demostración (Sembradas en MySQL)
| Rol | Correo | Contraseña |
| :--- | :--- | :--- |
| Administrador | `maximiliano.dueno@sonidovivo.cl` | `AdminDemo2026!` |
| Vendedor | `patricio.ventas@sonidovivo.cl` | `VendedorDemo2026!` |
| Cliente | `cliente@gmail.com` | `ClienteDemo2026!` |

## Pruebas Automatizadas
- **Backend (JUnit 5 + SpringBootTest + MockMvc + H2)**:
```bash
mvn -f backend/pom.xml test
```
- **Frontend (Vitest + React Testing Library)**:
```bash
npm test
```

## Documentación EP3
- [Documento de Integración Frontend-Backend (Markdown)](docs/DOCUMENTO_INTEGRACION_EP3.md)
- [Documento de Integración Frontend-Backend (PDF)](docs/DSY1104-006D-G02-EP3-Integracion.pdf)
