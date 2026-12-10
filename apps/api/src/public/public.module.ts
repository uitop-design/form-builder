import { Module } from '@nestjs/common';
import { FormsModule } from '../forms/forms.module';
import { ResponsesModule } from '../responses/responses.module';
import { PublicController } from './public.controller';

@Module({
  imports: [FormsModule, ResponsesModule],
  controllers: [PublicController],
})
export class PublicModule {}
