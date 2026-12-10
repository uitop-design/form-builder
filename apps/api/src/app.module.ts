import { Module } from '@nestjs/common';
import { FormsModule } from './forms/forms.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';
import { PublicModule } from './public/public.module';
import { ResponsesModule } from './responses/responses.module';

@Module({
  imports: [PrismaModule, FormsModule, ResponsesModule, PublicModule],
  controllers: [HealthController],
})
export class AppModule {}
