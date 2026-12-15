import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Limpiar } from '../common/texto.util';

export const ESTADOS = ['pendiente', 'confirmado', 'entregado', 'cancelado'] as const;
export type EstadoPedido = (typeof ESTADOS)[number];

export class ItemPedidoDto {
  @ApiProperty({ example: 1 })
  @IsInt({ message: 'Moto inválida' })
  @Min(1, { message: 'Moto inválida' })
  motoId: number;

  @ApiProperty({ example: 1 })
  @IsInt({ message: 'La cantidad debe ser un número entero' })
  @Min(1, { message: 'La cantidad mínima es 1' })
  @Max(20, { message: 'La cantidad máxima por moto es 20' })
  cantidad: number;
}

export class CrearPedidoDto {
  @ApiProperty({ type: [ItemPedidoDto] })
  @IsArray({ message: 'El pedido debe tener motos' })
  @ArrayMinSize(1, { message: 'Agrega al menos una moto al pedido' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ItemPedidoDto)
  items: ItemPedidoDto[];

  @ApiPropertyOptional({ example: 'Paso a recogerla el sábado' })
  @Limpiar()
  @IsOptional()
  @IsString()
  @MaxLength(200, { message: 'La observación admite máximo 200 caracteres' })
  observacion?: string;
}

export class CambiarEstadoDto {
  @ApiProperty({ enum: ['confirmado', 'entregado', 'cancelado'] })
  @IsIn(['confirmado', 'entregado', 'cancelado'], { message: 'Estado inválido' })
  estado: Exclude<EstadoPedido, 'pendiente'>;
}
