import {
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested
} from 'class-validator';

import { Type } from 'class-transformer';

export class ProcesoDto {
  @IsInt()
  pid!: number;

  @IsNumber()
  @Min(0.000001)
  rafaga!: number;

  @IsNumber()
  @Min(0)
  tiempoLlegada!: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  prioridad?: number;
}

export class CreateSchedulerDto {
  @IsIn(['FCFS', 'RR'])
  algoritmo!: 'FCFS' | 'RR';

  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  quantum?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProcesoDto)
  procesos!: ProcesoDto[];
}
