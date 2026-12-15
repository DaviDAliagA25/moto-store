import { Module } from '@nestjs/common';
import { MotosModule } from '../motos/motos.module';
import { ReportesController } from './reportes.controller';
import { ReportesService } from './reportes.service';

@Module({
  imports: [MotosModule],
  controllers: [ReportesController],
  providers: [ReportesService],
})
export class ReportesModule {}
