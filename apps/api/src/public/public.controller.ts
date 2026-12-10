import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { FormsService } from '../forms/forms.service';
import { PublishedForm } from '../forms/forms.types';
import { ResponsesService } from '../responses/responses.service';

/** Endpoints used by respondents. Submissions are validated with the shared schema package. */
@Controller('public/forms')
export class PublicController {
  constructor(
    private readonly forms: FormsService,
    private readonly responses: ResponsesService,
  ) {}

  @Get(':slug')
  async get(@Param('slug') slug: string): Promise<Omit<PublishedForm, 'formId' | 'versionId'>> {
    const {
      formId: _formId,
      versionId: _versionId,
      ...form
    } = await this.forms.findPublished(slug);
    return form;
  }

  @Post(':slug/responses')
  @HttpCode(201)
  submit(
    @Param('slug') slug: string,
    @Body() body: unknown,
  ): Promise<{ id: string; submittedAt: Date }> {
    return this.responses.submit(slug, body);
  }
}
