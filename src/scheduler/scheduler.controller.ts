
import { Controller, Post, Body } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { CreateSchedulerDto } from './dto/create-scheduler.dto';

@Controller('planificar')
export class SchedulerController {
  constructor(
    private readonly schedulerService: SchedulerService
  ) {}

  @Post()
  planificar(@Body() datos: CreateSchedulerDto) {
    return this.schedulerService.create(datos);
  }
}
