import { IsIn, IsNumber, IsOptional, Min } from 'class-validator';

export class PlanificarRegistradosDto {
  @IsIn(['FCFS', 'RR'])
  algoritmo!: 'FCFS' | 'RR';

  @IsOptional()
  @IsNumber()
  @Min(0.000001)
  quantum?: number;
}
