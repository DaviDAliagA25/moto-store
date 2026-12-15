import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Limpiar } from '../common/texto.util';

export class CrearMotoDto {
  @ApiProperty({ example: 'Yamaha', description: 'Si la marca no existe, se crea' })
  @Limpiar()
  @IsString({ message: 'La marca es obligatoria' })
  @MinLength(2, { message: 'La marca debe tener al menos 2 caracteres' })
  @MaxLength(40, { message: 'La marca admite máximo 40 caracteres' })
  marca: string;

  @ApiProperty({ example: 'MT-03' })
  @Limpiar()
  @IsString({ message: 'El modelo es obligatorio' })
  @MinLength(1, { message: 'El modelo es obligatorio' })
  @MaxLength(60, { message: 'El modelo admite máximo 60 caracteres' })
  modelo: string;

  @ApiProperty({ example: 1, description: 'id de la categoría' })
  @IsInt({ message: 'Elige una categoría' })
  @Min(1, { message: 'Elige una categoría' })
  categoriaId: number;

  @ApiProperty({ example: 1, description: 'id de la tienda donde está la moto' })
  @IsInt({ message: 'Elige una tienda' })
  @Min(1, { message: 'Elige una tienda' })
  tiendaId: number;

  @ApiProperty({ example: 321, description: 'Cilindrada en cc' })
  @IsInt({ message: 'La cilindrada debe ser un número entero' })
  @Min(50, { message: 'La cilindrada mínima es 50 cc' })
  @Max(2500, { message: 'La cilindrada máxima es 2500 cc' })
  cilindrada: number;

  @ApiProperty({ example: 38500, description: 'Precio en Bs.' })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe ser un número con máximo 2 decimales' })
  @Min(1, { message: 'El precio debe ser mayor a 0' })
  @Max(10000000, { message: 'El precio es demasiado alto' })
  precio: number;

  @ApiProperty({ example: 5 })
  @IsInt({ message: 'El stock debe ser un número entero' })
  @Min(0, { message: 'El stock no puede ser negativo' })
  @Max(100000)
  stock: number;

  @ApiPropertyOptional({ example: '/imagenes/moto1.png' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  imagen?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;
}

export class ActualizarMotoDto extends PartialType(CrearMotoDto) {}
