import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { JwtPayload, Rol, Roles } from '../common/roles';
import { CambiarEstadoDto, CrearPedidoDto } from './pedidos.dto';
import { PedidosService } from './pedidos.service';

type ReqUsuario = { user: JwtPayload };

@ApiTags('Pedidos')
@ApiBearerAuth()
@Controller('pedidos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PedidosController {
  constructor(private readonly service: PedidosService) {}

  @Post()
  @Roles(Rol.CLIENTE)
  @ApiOperation({ summary: 'Comprar: crea un pedido con varias motos y descuenta el stock. Solo clientes.' })
  crear(@Body() dto: CrearPedidoDto, @Req() req: ReqUsuario) {
    return this.service.crear(req.user.sub, dto);
  }

  @Get('mios')
  @Roles(Rol.CLIENTE)
  @ApiOperation({ summary: 'Mis pedidos (cliente)' })
  mios(@Req() req: ReqUsuario) {
    return this.service.misPedidos(req.user.sub);
  }

  @Patch(':id/cancelar')
  @Roles(Rol.CLIENTE)
  @ApiOperation({ summary: 'Cancelar un pedido propio que siga pendiente' })
  cancelar(@Param('id', ParseIntPipe) id: number, @Req() req: ReqUsuario) {
    return this.service.cancelarMio(req.user.sub, id);
  }

  @Get()
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Todos los pedidos. Solo admin.' })
  todos() {
    return this.service.listarTodos();
  }

  @Patch(':id/estado')
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Cambiar el estado de un pedido (cancelar devuelve el stock). Solo admin.' })
  estado(@Param('id', ParseIntPipe) id: number, @Body() dto: CambiarEstadoDto) {
    return this.service.cambiarEstado(id, dto.estado);
  }
}
