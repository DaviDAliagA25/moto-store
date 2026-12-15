// Lee backend/.env (Node 20.12 o superior). Las variables que ya existan en el sistema (Docker, hosting) tienen prioridad.
try {
  process.loadEnvFile('.env');
} catch {
  /* sin archivo .env se usan los valores por defecto de abajo */
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '', // XAMPP: root sin contraseña
    name: process.env.DB_NAME ?? 'motostore',
    ssl: process.env.DB_SSL === 'true',
  },
  jwtSecret: process.env.JWT_SECRET ?? 'cambia-este-secreto-en-produccion',
  jwtExpiresSeconds: Number(process.env.JWT_EXPIRES_SECONDS ?? 7200),
  maxIntentos: Number(process.env.MAX_INTENTOS ?? 3),
  bloqueoMinutos: Number(process.env.BLOQUEO_MINUTOS ?? 5),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  corsOrigin: process.env.CORS_ORIGIN ?? '',
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.SMTP_FROM ?? 'Moto Store <no-reply@motostore.com>',
  },
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? '',
  anthropicModel: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5-5',
};
