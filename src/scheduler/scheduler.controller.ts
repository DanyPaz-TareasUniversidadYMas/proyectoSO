import { Controller, Get, Post, Body } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { CreateSchedulerDto } from './dto/create-scheduler.dto';
import { Auth } from '../auth/decorators';
import { PlanificarRegistradosDto } from './dto/planificar-registrados.dto';

@Controller('planificar')
export class SchedulerController {
  constructor(
    private readonly schedulerService: SchedulerService
  ) {}

  @Post()
  planificar(@Body() datos: CreateSchedulerDto) {
    return this.schedulerService.create(datos);
  }


  @Get('procesos')
  @Auth()
  async obtenerProcesos() {
    return this.schedulerService.obtenerProcesos();
  }

  @Post('registrados')
  @Auth()
  async planificarRegistrados(
    @Body() datos: PlanificarRegistradosDto,
  ) {
    return this.schedulerService.planificarRegistrados(
      datos.algoritmo,
      datos.quantum,
    );
  }
}
