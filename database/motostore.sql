-- =====================================================================
--  MOTO STORE - Base de datos normalizada (3FN)
--  Motor: MySQL / MariaDB (XAMPP)   |   Codificación: utf8mb4
--  Roles: administrador y cliente
--
--  Uso: phpMyAdmin -> pestaña "Importar" -> elegir este archivo -> Importar
--  OJO: borra y vuelve a crear la base "motostore".
-- =====================================================================

DROP DATABASE IF EXISTS motostore;
CREATE DATABASE motostore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE motostore;

-- ---------------------------------------------------------------------
-- 1) ROLES: solo dos (administrador y cliente)
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id          TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(30)  NOT NULL,
  descripcion VARCHAR(150) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_nombre (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2) USUARIOS: datos de acceso de TODOS (administradores y clientes)
--    El "administrador" es un usuario con rol administrador.
--    * password_hash: contraseña cifrada con bcrypt
--    * nivel_password: débil / intermedia / fuerte
--    * intentos_fallidos + bloqueado_hasta: bloqueo tras 3 intentos
--    * activo: eliminación lógica (0 = dado de baja)
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id                BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  rol_id            TINYINT UNSIGNED NOT NULL,
  nombre            VARCHAR(40)  NOT NULL,
  apellido_paterno  VARCHAR(40)  NOT NULL,
  apellido_materno  VARCHAR(40)  NULL,          -- opcional
  celular           VARCHAR(8)   NULL,          -- 8 dígitos, empieza con 6 o 7
  email             VARCHAR(120) NOT NULL,
  password_hash     VARCHAR(255) NOT NULL,
  nivel_password    ENUM('debil','intermedia','fuerte') NOT NULL DEFAULT 'intermedia',
  intentos_fallidos TINYINT UNSIGNED NOT NULL DEFAULT 0,
  bloqueado_hasta   DATETIME NULL,
  activo            TINYINT(1) NOT NULL DEFAULT 1,
  creado_en         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_rol (rol_id),
  CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_usuarios_celular CHECK (celular IS NULL OR celular REGEXP '^[67][0-9]{7}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3) CLIENTES: un registro por cada usuario con rol cliente (1 a 1).
--    Al registrarse en la página, se guarda en usuarios y en clientes.
-- ---------------------------------------------------------------------
CREATE TABLE clientes (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  ci_nit     VARCHAR(20)  NULL,
  direccion  VARCHAR(150) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clientes_usuario (usuario_id),
  CONSTRAINT fk_clientes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4) TOKENS DE RECUPERACIÓN DE CONTRASEÑA (un solo uso, vencen)
--    Solo se guarda el hash SHA-256 del token, no el token.
-- ---------------------------------------------------------------------
CREATE TABLE tokens_recuperacion (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expira_en  DATETIME NOT NULL,
  usado_en   DATETIME NULL,
  creado_en  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tokens_hash (token_hash),
  KEY idx_tokens_usuario (usuario_id),
  CONSTRAINT fk_tokens_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5) CATÁLOGOS: categorias, marcas y tiendas
-- ---------------------------------------------------------------------
CREATE TABLE categorias (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(40)  NOT NULL,
  descripcion VARCHAR(150) NULL,
  activo      TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categorias_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE marcas (
  id     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(40) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_marcas_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE tiendas (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre    VARCHAR(60)  NOT NULL,
  direccion VARCHAR(150) NOT NULL,
  telefono  VARCHAR(20)  NULL,
  activo    TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tiendas_nombre (nombre)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6) MOTOS (el "producto" de la tienda) - CRUD con eliminación lógica
--    El nombre completo (marca + modelo) se arma en la vista vista_motos.
-- ---------------------------------------------------------------------
CREATE TABLE motos (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  categoria_id   INT UNSIGNED NOT NULL,
  marca_id       INT UNSIGNED NOT NULL,
  tienda_id      INT UNSIGNED NOT NULL,
  modelo         VARCHAR(60)  NOT NULL,
  cilindrada     SMALLINT UNSIGNED NOT NULL,       -- cc
  precio         DECIMAL(10,2) NOT NULL,           -- Bs.
  stock          INT UNSIGNED NOT NULL DEFAULT 0,
  imagen         VARCHAR(300) NULL,
  descripcion    VARCHAR(500) NULL,
  activo         TINYINT(1) NOT NULL DEFAULT 1,    -- 0 = eliminada (lógica)
  creado_en      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_motos_marca_modelo (marca_id, modelo),
  KEY idx_motos_categoria (categoria_id),
  KEY idx_motos_tienda (tienda_id),
  KEY idx_motos_activo (activo),
  CONSTRAINT fk_motos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_motos_marca FOREIGN KEY (marca_id) REFERENCES marcas (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_motos_tienda FOREIGN KEY (tienda_id) REFERENCES tiendas (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_motos_cilindrada CHECK (cilindrada BETWEEN 50 AND 2500),
  CONSTRAINT ck_motos_precio CHECK (precio > 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7) PEDIDOS + DETALLE (un pedido puede tener varias motos)
--    * El total NO se guarda: se calcula en la vista vista_pedidos.
--    * precio_unitario guarda el precio al momento de comprar.
--    * Un pedido no se borra: se pasa a estado 'cancelado'.
-- ---------------------------------------------------------------------
CREATE TABLE pedidos (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  cliente_id  BIGINT UNSIGNED NOT NULL,
  fecha       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  estado      ENUM('pendiente','confirmado','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  observacion VARCHAR(200) NULL,
  PRIMARY KEY (id),
  KEY idx_pedidos_cliente (cliente_id),
  KEY idx_pedidos_estado (estado),
  CONSTRAINT fk_pedidos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE detalle_pedido (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  pedido_id       BIGINT UNSIGNED NOT NULL,
  moto_id         INT UNSIGNED NOT NULL,
  cantidad        INT UNSIGNED NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_detalle_pedido_moto (pedido_id, moto_id),
  KEY idx_detalle_moto (moto_id),
  CONSTRAINT fk_detalle_pedido FOREIGN KEY (pedido_id) REFERENCES pedidos (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_detalle_moto FOREIGN KEY (moto_id) REFERENCES motos (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_detalle_cantidad CHECK (cantidad > 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8) LOG DE ACCESOS: usuario, ip, evento, navegador, fecha y hora
--    usuario_id es NULL si se intentó entrar con un correo inexistente.
-- ---------------------------------------------------------------------
CREATE TABLE log_accesos (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id      BIGINT UNSIGNED NULL,
  email_intentado VARCHAR(120) NOT NULL,
  evento          ENUM('ingreso','salida','intento_fallido','bloqueo') NOT NULL,
  ip              VARCHAR(45)  NOT NULL,
  navegador       VARCHAR(150) NOT NULL,
  fecha_hora      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_log_usuario (usuario_id),
  KEY idx_log_fecha (fecha_hora),
  CONSTRAINT fk_log_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================================================================
--  VISTAS (consultas ya armadas para el sistema y los reportes)
-- =====================================================================
CREATE VIEW vista_motos AS
SELECT m.id,
       CONCAT(ma.nombre, ' ', m.modelo) AS nombre,
       ma.nombre AS marca, m.modelo,
       c.nombre  AS categoria,
       t.nombre  AS tienda,
       m.cilindrada, m.precio, m.stock, m.imagen, m.descripcion, m.activo
FROM motos m
JOIN marcas ma    ON ma.id = m.marca_id
JOIN categorias c ON c.id  = m.categoria_id
JOIN tiendas t    ON t.id  = m.tienda_id;

CREATE VIEW vista_pedidos AS
SELECT p.id, p.fecha, p.estado,
       CONCAT(u.nombre, ' ', u.apellido_paterno, IFNULL(CONCAT(' ', u.apellido_materno), '')) AS cliente,
       COALESCE(SUM(d.cantidad), 0) AS unidades,
       COALESCE(SUM(d.cantidad * d.precio_unitario), 0) AS total
FROM pedidos p
JOIN clientes c ON c.id = p.cliente_id
JOIN usuarios u ON u.id = c.usuario_id
LEFT JOIN detalle_pedido d ON d.pedido_id = p.id
GROUP BY p.id, p.fecha, p.estado, u.nombre, u.apellido_paterno, u.apellido_materno;

-- Para el gráfico estadístico del panel
CREATE VIEW vista_stock_por_marca AS
SELECT ma.nombre AS marca,
       COUNT(m.id) AS modelos,
       COALESCE(SUM(m.stock), 0) AS unidades_en_stock,
       COALESCE(SUM(m.stock * m.precio), 0) AS valor_inventario
FROM marcas ma
LEFT JOIN motos m ON m.marca_id = ma.id AND m.activo = 1
GROUP BY ma.id, ma.nombre;

CREATE VIEW vista_log_accesos AS
SELECT id, fecha_hora, email_intentado AS usuario, evento, ip, navegador
FROM log_accesos
ORDER BY fecha_hora DESC;

-- =====================================================================
--  DATOS INICIALES (de ejemplo)
-- =====================================================================
INSERT INTO roles (nombre, descripcion) VALUES
  ('administrador', 'Gestiona motos, usuarios, pedidos, reportes y log de accesos'),
  ('cliente',       'Ve el catálogo, hace pedidos y usa el asesor virtual');

INSERT INTO categorias (nombre, descripcion) VALUES
  ('Naked',    'Sin carenado, posición cómoda'),
  ('Deportiva','Carenada y de alto rendimiento'),
  ('Scooter',  'Automática, ideal para ciudad'),
  ('Trail',    'Doble propósito, calle y camino');

INSERT INTO marcas (nombre) VALUES ('Yamaha'), ('Honda'), ('Suzuki');

INSERT INTO tiendas (nombre, direccion, telefono) VALUES
  ('Tienda Central',  'Av. Principal #123', '70000001'),
  ('Sucursal Norte',  'Calle Comercio #45', '70000002');

INSERT INTO motos (categoria_id, marca_id, tienda_id, modelo, cilindrada, precio, stock, imagen, descripcion) VALUES
  ((SELECT id FROM categorias WHERE nombre='Naked'),     (SELECT id FROM marcas WHERE nombre='Yamaha'), (SELECT id FROM tiendas WHERE nombre='Tienda Central'), 'MT-03',  321, 38500, 4, '/imagenes/moto1.png', 'Naked deportiva de media cilindrada.'),
  ((SELECT id FROM categorias WHERE nombre='Naked'),     (SELECT id FROM marcas WHERE nombre='Honda'),  (SELECT id FROM tiendas WHERE nombre='Tienda Central'), 'CB190R', 184, 27900, 6, '/imagenes/moto2.jpg', 'Ágil y económica para ciudad.'),
  ((SELECT id FROM categorias WHERE nombre='Naked'),     (SELECT id FROM marcas WHERE nombre='Suzuki'), (SELECT id FROM tiendas WHERE nombre='Sucursal Norte'), 'Gixxer', 155, 14500, 9, '/imagenes/moto3.jpg', 'Ideal para empezar a rodar.'),
  ((SELECT id FROM categorias WHERE nombre='Deportiva'), (SELECT id FROM marcas WHERE nombre='Yamaha'), (SELECT id FROM tiendas WHERE nombre='Sucursal Norte'), 'R15',    155, 24900, 3, NULL, 'Deportiva carenada, ejemplo.'),
  ((SELECT id FROM categorias WHERE nombre='Trail'),     (SELECT id FROM marcas WHERE nombre='Honda'),  (SELECT id FROM tiendas WHERE nombre='Tienda Central'), 'XR150L', 149, 18500, 5, NULL, 'Doble propósito, ejemplo.');

-- ---------------------------------------------------------------------
-- USUARIOS DE PRUEBA (contraseñas cifradas con bcrypt)
--   Administrador: david.aliaga@motostore.com  /  David#Admin2026!
--   Cliente:       carla.mendoza@correo.com    /  Carla#Cliente2026
-- ---------------------------------------------------------------------
INSERT INTO usuarios (rol_id, nombre, apellido_paterno, apellido_materno, celular, email, password_hash, nivel_password) VALUES
  ((SELECT id FROM roles WHERE nombre='administrador'), 'David', 'Aliaga', NULL, NULL,
   'david.aliaga@motostore.com', '$2b$12$L2Vu3/YNfqz3ukOXMDjEY.cbvUIdnZYZusz6.7OnXFqgDsR.IlIM2', 'fuerte'),
  ((SELECT id FROM roles WHERE nombre='cliente'), 'Carla', 'Mendoza', 'Rojas', '71234567',
   'carla.mendoza@correo.com', '$2b$12$14bSJ.diXICNesvJbL7zUONn63s8p6405Nrgn9C7/.JftWn30I8CW', 'fuerte');

INSERT INTO clientes (usuario_id) VALUES
  ((SELECT id FROM usuarios WHERE email='carla.mendoza@correo.com'));

-- Un pedido de ejemplo: 1 MT-03 y 2 Gixxer
INSERT INTO pedidos (cliente_id, estado, observacion) VALUES
  ((SELECT id FROM clientes LIMIT 1), 'pendiente', 'Pedido de ejemplo');

INSERT INTO detalle_pedido (pedido_id, moto_id, cantidad, precio_unitario)
SELECT 1, m.id, 1, m.precio FROM motos m WHERE m.modelo = 'MT-03';
INSERT INTO detalle_pedido (pedido_id, moto_id, cantidad, precio_unitario)
SELECT 1, m.id, 2, m.precio FROM motos m WHERE m.modelo = 'Gixxer';

-- El pedido de ejemplo ya descontó su stock (así coincide con lo que hace la página al comprar)
UPDATE motos SET stock = stock - 1 WHERE modelo = 'MT-03';
UPDATE motos SET stock = stock - 2 WHERE modelo = 'Gixxer';

-- =====================================================================
--  CONSULTAS DE PRUEBA
-- =====================================================================
-- SELECT * FROM vista_motos WHERE activo = 1;
-- SELECT * FROM vista_pedidos;
-- SELECT * FROM vista_stock_por_marca;
-- SELECT u.nombre, u.apellido_paterno, u.apellido_materno, u.celular, u.email, r.nombre AS rol FROM usuarios u JOIN roles r ON r.id = u.rol_id;
-- Eliminación lógica:  UPDATE motos SET activo = 0 WHERE id = 1;
-- Restaurar:           UPDATE motos SET activo = 1 WHERE id = 1;
