# 🏍️ Moto Store

Tienda de motos con catálogo, carrito de compras y panel de administración.

- **Frontend:** React + TypeScript + Vite (`mi-fronted/`)
- **Backend:** NestJS + TypeORM (`backend/`)
- **Base de datos:** MySQL / MariaDB — se crea importando `database/motostore.sql` (XAMPP + phpMyAdmin)
- **Despliegue opcional:** Docker, docker-compose y Kubernetes (`k8s/`)

## Usuarios de prueba (ya vienen en la base de datos)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador (David Aliaga) | `david.aliaga@motostore.com` | `David#Admin2026!` |
| Cliente (Carla Mendoza) | `carla.mendoza@correo.com` | `Carla#Cliente2026` |

Cualquier persona nueva se registra desde la página y queda como **cliente**.

## Cómo ejecutarlo con XAMPP

**1. Base de datos**

1. Abre el *XAMPP Control Panel* y pulsa **Start** en **MySQL** (Apache no hace falta).
2. Entra a `http://localhost/phpmyadmin` → pestaña **Importar** → elige `database/motostore.sql` → **Importar**.
   (Cuidado: el script borra y vuelve a crear la base `motostore`.)

**2. Backend** (http://localhost:3000 · Swagger en `/api/docs`)

```bash
cd backend
npm install
npm run start:dev
```

Ya incluye un archivo `.env` con la conexión típica de XAMPP (`root`, sin contraseña, base `motostore`).
Si tu MySQL tiene contraseña u otro puerto, cámbialos en `backend/.env` (`DB_PASSWORD`, `DB_PORT`).

**3. Frontend** (http://localhost:5173)

```bash
cd mi-fronted
npm install
npm run dev
```

El frontend redirige `/api` al backend (ver `vite.config.ts`). Para probar desde el celular, usa la misma red Wi-Fi y abre `http://IP-DE-TU-PC:5173`.

## Cómo funciona

### Registro e inicio de sesión

1. **Registro** (`/registro`): nombre, apellido paterno, apellido materno *(opcional)*, celular (8 dígitos, empieza con 6 o 7), correo y contraseña.
   Se guarda en la tabla `usuarios` (rol *cliente*, contraseña cifrada con bcrypt) y en la tabla `clientes`.
2. El sistema lleva al **inicio de sesión** con el correo ya escrito. Se ingresa con correo, contraseña y CAPTCHA.
3. Según el rol, se muestran **vistas distintas**:

| | Visitante | Cliente | Administrador |
|---|---|---|---|
| Ver inicio y catálogo | ✅ | ✅ | — (usa su panel) |
| Agregar al carrito y comprar | ❌ (debe iniciar sesión) | ✅ | ❌ |
| Mis pedidos / cancelar pedido pendiente | ❌ | ✅ | — |
| Asesor virtual (chat) | ❌ | ✅ | ❌ |
| Panel con gráficos y reporte PDF | ❌ | ❌ | ✅ |
| Gestión de motos (crear, editar, eliminar, restaurar) | ❌ | ❌ | ✅ |
| Pedidos (confirmar, entregar, cancelar) | ❌ | ❌ | ✅ |
| Usuarios (rol, activar/desactivar) y log de accesos | ❌ | ❌ | ✅ |

### Compras

- El cliente agrega motos al **carrito** (se guarda por usuario) y pulsa *Confirmar pedido*.
- El backend, dentro de una **transacción**: verifica el stock, guarda el pedido (`pedidos` + `detalle_pedido`) con el **precio vigente de la base** y descuenta el stock.
- Estados: `pendiente → confirmado → entregado`, o `cancelado` (las motos vuelven al stock). El cliente solo puede cancelar mientras está *pendiente*.

### Seguridad

- Contraseñas con **bcrypt**; nivel débil / intermedia / fuerte (las débiles se rechazan).
- **CAPTCHA** propio en el login y **bloqueo** de 5 minutos tras 3 intentos fallidos.
- Sesión con **JWT** y permisos por rol en el backend (`@Roles(...)`): aunque alguien escriba la URL de otra vista, la API lo rechaza.
- **Log de accesos** (`log_accesos`): usuario, IP, evento, navegador, fecha y hora.
- Recuperación de contraseña por correo con token de un solo uso (30 min). Sin SMTP configurado, el enlace sale en la consola del backend.
- **Eliminación lógica** en motos y usuarios (`activo = 0`), con botón *Restaurar*.

### Estructura de la base de datos

`roles`, `usuarios`, `clientes`, `tokens_recuperacion`, `categorias`, `marcas`, `tiendas`, `motos`, `pedidos`, `detalle_pedido`, `log_accesos` y las vistas `vista_motos`, `vista_pedidos`, `vista_stock_por_marca`, `vista_log_accesos`.
El backend **no crea ni modifica tablas** (`synchronize: false`): la estructura sale solo de `motostore.sql`.

## Variables de entorno (backend)

Ver `backend/.env.example`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` (¡cámbiala en producción!), `MAX_INTENTOS`, `BLOQUEO_MINUTOS`, `FRONTEND_URL`, `CORS_ORIGIN`, `SMTP_*`, `ANTHROPIC_API_KEY` (opcional: sin clave el asesor funciona en modo básico).

## Docker (opcional)

```bash
docker compose up --build
```

Abre `http://localhost:8080`. Levanta MariaDB (importa `database/motostore.sql` la primera vez), el backend y el frontend.

## Kubernetes (opcional, minikube)

```bash
minikube start
eval $(minikube docker-env)          # PowerShell: minikube docker-env | Invoke-Expression
docker build -t motostore-backend:1.0  ./backend
docker build -t motostore-frontend:1.0 ./mi-fronted

kubectl apply -f k8s/00-namespace.yaml
kubectl create configmap motostore-sql --from-file=database/motostore.sql -n motostore
kubectl apply -f k8s/
minikube service frontend -n motostore --url
```

## Publicación

Un hosting gratuito necesita una base MySQL en línea (no basta con la de XAMPP). Importa `database/motostore.sql` en esa base, configura `DB_*` en el backend y `VITE_API_URL=https://TU-BACKEND/api` en el frontend. Revisa las condiciones vigentes de cada servicio.

El `.gitignore` excluye `node_modules` y `.env`.
