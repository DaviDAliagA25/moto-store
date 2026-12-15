import { Module } from '@nestjs/common';
import { MotosModule } from '../motos/motos.module';
import { AsistenteController } from './asistente.controller';
import { AsistenteService } from './asistente.service';

@Module({
  imports: [MotosModule],
  controllers: [AsistenteController],
  providers: [AsistenteService],
})
export class AsistenteModule {}
