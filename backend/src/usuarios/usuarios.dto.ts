import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { Rol } from '../common/roles';
import { CELULAR_BOLIVIA, Limpiar, SOLO_LETRAS } from '../common/texto.util';

export class ActualizarUsuarioDto {
  @ApiPropertyOptional()
  @Limpiar()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  @Matches(SOLO_LETRAS, { message: 'El nombre solo puede tener letras y espacios' })
  nombre?: string;

  @ApiPropertyOptional()
  @Limpiar()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  @Matches(SOLO_LETRAS, { message: 'El apellido paterno solo puede tener letras y espacios' })
  apellidoPaterno?: string;

  @ApiPropertyOptional()
  @Limpiar()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  @Matches(SOLO_LETRAS, { message: 'El apellido materno solo puede tener letras y espacios' })
  apellidoMaterno?: string;

  @ApiPropertyOptional()
  @Limpiar()
  @IsOptional()
  @Matches(CELULAR_BOLIVIA, { message: 'El celular debe tener 8 dígitos y empezar con 6 o 7' })
  celular?: string;

  @ApiPropertyOptional({ enum: Rol })
  @IsOptional()
  @IsEnum(Rol, { message: 'Rol inválido' })
  rol?: Rol;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
