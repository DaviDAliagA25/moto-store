import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { CELULAR_BOLIVIA, Limpiar, SOLO_LETRAS } from '../common/texto.util';

export class RegistroDto {
  @ApiProperty({ example: 'Carla' })
  @Limpiar()
  @IsString({ message: 'El nombre es obligatorio' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(40, { message: 'El nombre admite máximo 40 caracteres' })
  @Matches(SOLO_LETRAS, { message: 'El nombre solo puede tener letras y espacios' })
  nombre: string;

  @ApiProperty({ example: 'Mendoza' })
  @Limpiar()
  @IsString({ message: 'El apellido paterno es obligatorio' })
  @MinLength(2, { message: 'El apellido paterno debe tener al menos 2 caracteres' })
  @MaxLength(40, { message: 'El apellido paterno admite máximo 40 caracteres' })
  @Matches(SOLO_LETRAS, { message: 'El apellido paterno solo puede tener letras y espacios' })
  apellidoPaterno: string;

  @ApiPropertyOptional({ example: 'Rojas', description: 'Opcional' })
  @Limpiar()
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'El apellido materno debe tener al menos 2 caracteres' })
  @MaxLength(40, { message: 'El apellido materno admite máximo 40 caracteres' })
  @Matches(SOLO_LETRAS, { message: 'El apellido materno solo puede tener letras y espacios' })
  apellidoMaterno?: string;

  @ApiProperty({ example: '71234567', description: '8 dígitos, empieza con 6 o 7' })
  @Limpiar()
  @IsString({ message: 'El celular es obligatorio' })
  @Matches(CELULAR_BOLIVIA, { message: 'El celular debe tener 8 dígitos y empezar con 6 o 7' })
  celular: string;

  @ApiProperty({ example: 'carla@correo.com' })
  @Limpiar()
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  @MaxLength(120)
  email: string;

  @ApiProperty({ example: 'Moto#Segura2026' })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(64)
  password: string;
}

export class LoginDto {
  @ApiProperty()
  @Limpiar()
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  password: string;

  @ApiProperty({ description: 'id devuelto por GET /auth/captcha' })
  @IsString()
  captchaId: string;

  @ApiProperty({ description: 'texto que el usuario lee en la imagen' })
  @IsString()
  @MaxLength(10)
  captchaTexto: string;
}

export class OlvidePasswordDto {
  @ApiProperty()
  @Limpiar()
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;
}

export class RestablecerPasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(20)
  token: string;

  @ApiProperty()
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  @MaxLength(64)
  password: string;
}
