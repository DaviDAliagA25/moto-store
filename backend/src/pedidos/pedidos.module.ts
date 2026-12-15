import { Module } from '@nestjs/common';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';

@Module({
  imports: [UsuariosModule],
  controllers: [PedidosController],
  providers: [PedidosService],
})
export class PedidosModule {}
