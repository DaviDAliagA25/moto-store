import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { config } from './config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', true); // para leer la IP real detrás de nginx / proxys
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: config.corsOrigin ? config.corsOrigin.split(',').map((o) => o.trim()) : true,
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  const docConfig = new DocumentBuilder()
    .setTitle('Moto Store API')
    .setDescription('API de la tienda de motos: autenticación, motos, pedidos, usuarios, reportes y accesos.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, docConfig));

  await app.listen(config.port, '0.0.0.0');
  console.log(`API lista en http://localhost:${config.port}/api  |  Swagger: /api/docs`);
}
bootstrap();
