import { Controller, Get } from '@nestjs/common';
import { AlertsService } from './alerts.service';

@Controller(['alertas', 'alerts'])
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get()
  findAll() {
    return this.alertsService.findAll();
  }
}
