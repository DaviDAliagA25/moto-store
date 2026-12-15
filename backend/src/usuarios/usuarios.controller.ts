import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { JwtPayload, Rol, Roles } from '../common/roles';
import { ActualizarUsuarioDto } from './usuarios.dto';
import { UsuariosService } from './usuarios.service';

@ApiTags('Usuarios')
@ApiBearerAuth()
@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class UsuariosController {
  constructor(private readonly service: UsuariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuarios (activos e inactivos). Solo admin.' })
  listar() {
    return this.service.listar();
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar datos, rol o estado de un usuario' })
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarUsuarioDto,
    @Req() req: { user: JwtPayload },
  ) {
    if (id === req.user.sub && (dto.rol || dto.activo === false)) {
      throw new BadRequestException('No puedes quitarte el rol ni desactivarte a ti mismo');
    }
    return this.service.actualizar(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminación lógica de un usuario (queda inactivo)' })
  desactivar(@Param('id', ParseIntPipe) id: number, @Req() req: { user: JwtPayload }) {
    if (id === req.user.sub) throw new BadRequestException('No puedes desactivarte a ti mismo');
    return this.service.desactivar(id);
  }

  @Patch(':id/restaurar')
  @ApiOperation({ summary: 'Reactivar un usuario eliminado lógicamente' })
  restaurar(@Param('id', ParseIntPipe) id: number) {
    return this.service.restaurar(id);
  }
}
