# Moto Store

Tienda de motos en línea. Los clientes ven el catálogo, hacen pedidos y el administrador gestiona motos, pedidos y usuarios.

**Autor:** David Eduardo Aliaga Choque

## Enlaces

- Sitio publicado: https://moto-store-tan.vercel.app/motos
- API (Swagger): https://motostore-api-l1bh.onrender.com/api/docs

La API está en un plan gratuito, así que la primera visita después de un rato puede tardar cerca de un minuto.

## Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | david.aliaga@motostore.com | David#Admin2026! |
| Cliente | carla.mendoza@correo.com | Carla#Cliente2026 |

Cualquier persona nueva puede registrarse desde la página y queda como cliente.

## Tecnologías

- Frontend: React + TypeScript (Vite)
- Backend: NestJS
- Base de datos: MySQL (TiDB Cloud en el sitio publicado, MySQL en XAMPP en local)
- Despliegue: Vercel (frontend), Render (backend), Docker y Kubernetes

## Cómo ejecutarlo en local

1. Inicia MySQL en XAMPP e importa `database/motostore.sql` en phpMyAdmin.
2. Backend: en la carpeta `backend`, ejecuta `npm install` y `npm run start:dev`.
3. Frontend: en la carpeta `mi-fronted`, ejecuta `npm install` y `npm run dev`.
4. Abre http://localhost:5173