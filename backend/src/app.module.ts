import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { config } from './config';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { MotosModule } from './motos/motos.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { AccesosModule } from './accesos/accesos.module';
import { ReportesModule } from './reportes/reportes.module';
import { AsistenteModule } from './asistente/asistente.module';

@Module({
  imports: [
    // La estructura de la base la define database/motostore.sql (se importa en phpMyAdmin).
    // Por eso aquí NO se usa synchronize: TypeORM solo abre la conexión y ejecuta consultas.
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: config.db.host,
      port: config.db.port,
      username: config.db.user,
      password: config.db.password,
      database: config.db.name,
      charset: 'utf8mb4',
      ssl: config.db.ssl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
      extra: { decimalNumbers: true }, // DECIMAL llega como número y no como texto
      synchronize: false,
      retryAttempts: 5,
      retryDelay: 3000,
    }),
    AuthModule,
    UsuariosModule,
    MotosModule,
    PedidosModule,
    AccesosModule,
    ReportesModule,
    AsistenteModule,
  ],
})
export class AppModule {}
