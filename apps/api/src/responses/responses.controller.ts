import { Controller, Get, Header, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  ResponseFilter,
  ResponseListQuery,
  responseFilterSchema,
  responseListSchema,
} from './responses.query';
import { ResponsesService } from './responses.service';
import { FormSummary, ResponsePage } from './responses.types';

@Controller('forms/:formId')
export class ResponsesController {
  constructor(private readonly responses: ResponsesService) {}

  @Get('responses')
  list(
    @Param('formId') formId: string,
    @Query(new ZodValidationPipe(responseListSchema)) query: ResponseListQuery,
  ): Promise<ResponsePage> {
    return this.responses.list(formId, query);
  }

  @Get('responses/export.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportCsv(
    @Param('formId') formId: string,
    @Query(new ZodValidationPipe(responseFilterSchema)) filter: ResponseFilter,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const { filename, csv } = await this.responses.exportCsv(formId, filter);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return csv;
  }

  @Get('summary')
  summary(
    @Param('formId') formId: string,
    @Query(new ZodValidationPipe(responseFilterSchema)) filter: ResponseFilter,
  ): Promise<FormSummary> {
    return this.responses.summary(formId, filter);
  }
}
