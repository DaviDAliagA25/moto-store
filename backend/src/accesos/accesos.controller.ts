import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Rol, Roles } from '../common/roles';
import { AccesosService } from './accesos.service';

@ApiTags('Accesos')
@ApiBearerAuth()
@Controller('accesos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class AccesosController {
  constructor(private readonly service: AccesosService) {}

  @Get()
  @ApiOperation({ summary: 'Log de accesos (usuario, ip, evento, navegador, fecha). Solo admin.' })
  listar(@Query('limite', new DefaultValuePipe(200), ParseIntPipe) limite: number) {
    return this.service.listar(Math.min(Math.max(limite, 1), 1000));
  }
}
