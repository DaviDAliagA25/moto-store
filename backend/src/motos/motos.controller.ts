import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { Rol, Roles } from '../common/roles';
import { ActualizarMotoDto, CrearMotoDto } from './motos.dto';
import { MotosService } from './motos.service';

@ApiTags('Motos')
@Controller('motos')
export class MotosController {
  constructor(private readonly service: MotosService) {}

  @Get()
  @ApiOperation({ summary: 'Catálogo público (solo motos activas)' })
  listar() {
    return this.service.listarActivas();
  }

  @Get('gestion')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Todas las motos, incluidas las eliminadas lógicamente' })
  listarTodas() {
    return this.service.listarTodas();
  }

  @Get('catalogos')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Categorías, marcas y tiendas (para el formulario)' })
  catalogos() {
    return this.service.catalogos();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una moto activa' })
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.service.obtenerActiva(id);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Crear moto (la marca se crea si no existe)' })
  crear(@Body() dto: CrearMotoDto) {
    return this.service.crear(dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Editar moto' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarMotoDto) {
    return this.service.actualizar(id, dto);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Eliminación lógica (activo=false)' })
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.service.eliminar(id);
  }

  @Patch(':id/restaurar')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  @ApiOperation({ summary: 'Restaurar una moto eliminada lógicamente' })
  restaurar(@Param('id', ParseIntPipe) id: number) {
    return this.service.restaurar(id);
  }
}
