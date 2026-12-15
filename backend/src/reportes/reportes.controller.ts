import { Controller, Get, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { JwtPayload, Rol, Roles } from '../common/roles';
import { ReportesService } from './reportes.service';

@ApiTags('Reportes')
@ApiBearerAuth()
@Controller('reportes')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class ReportesController {
  constructor(private readonly service: ReportesService) {}

  @Get('estadisticas')
  @ApiOperation({ summary: 'Datos estadísticos: resumen y stock por marca' })
  estadisticas() {
    return this.service.estadisticas();
  }

  @Get('inventario/pdf')
  @ApiOperation({ summary: 'Reporte PDF del inventario de motos' })
  async inventario(@Req() req: Request & { user: JwtPayload }, @Res() res: Response) {
    await this.service.inventarioPdf(res, req.user.nombre);
  }
}
