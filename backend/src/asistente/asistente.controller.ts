import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../common/guards';
import { AsistenteService } from './asistente.service';

class PreguntaDto {
  @ApiProperty({ example: 'Busco una moto para ciudad con menos de 30000 Bs' })
  @IsString()
  @MinLength(2)
  @MaxLength(300)
  mensaje: string;
}

@ApiTags('Asistente IA')
@ApiBearerAuth()
@Controller('asistente')
@UseGuards(JwtAuthGuard)
export class AsistenteController {
  constructor(private readonly service: AsistenteService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Pregunta al asesor virtual de motos' })
  preguntar(@Body() dto: PreguntaDto) {
    return this.service.responder(dto.mensaje);
  }
}
