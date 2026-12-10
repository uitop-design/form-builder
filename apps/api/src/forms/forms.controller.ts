import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  CreateFormInput,
  createFormSchema,
  SaveDraftInput,
  saveDraftSchema,
} from './forms.schemas';
import { FormsService } from './forms.service';
import { FormDetail, FormListItem } from './forms.types';

@Controller('forms')
export class FormsController {
  constructor(private readonly forms: FormsService) {}

  @Get()
  list(): Promise<FormListItem[]> {
    return this.forms.list();
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createFormSchema)) body: CreateFormInput,
  ): Promise<FormDetail> {
    return this.forms.create(body);
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<FormDetail> {
    return this.forms.get(id);
  }

  @Put(':id')
  saveDraft(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(saveDraftSchema)) body: SaveDraftInput,
  ): Promise<FormDetail> {
    return this.forms.saveDraft(id, body);
  }

  @Post(':id/publish')
  @HttpCode(201)
  publish(@Param('id') id: string): Promise<FormDetail> {
    return this.forms.publish(id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string): Promise<void> {
    return this.forms.remove(id);
  }
}
