import { validateAnswers } from '@form-builder/schema';
import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { parseAnswers, parseFields, toJson } from '../common/json';
import { FormsService } from '../forms/forms.service';
import { PrismaService } from '../prisma/prisma.service';
import { collectColumns, type VersionFields } from './columns';
import { formatAnswer, toCsv } from './csv';
import { buildResponseWhere, type ResponseFilter, type ResponseListQuery } from './responses.query';
import { FormSummary, ResponsePage } from './responses.types';
import { summarizeFields } from './summary';

const EXPORT_LIMIT = 10_000;

@Injectable()
export class ResponsesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly forms: FormsService,
  ) {}

  async submit(slug: string, body: unknown): Promise<{ id: string; submittedAt: Date }> {
    const form = await this.forms.findPublished(slug);
    const result = validateAnswers(form.fields, body);
    if (!result.ok) {
      throw new UnprocessableEntityException({ error: 'invalid_response', fields: result.errors });
    }

    const response = await this.prisma.response.create({
      data: { formId: form.formId, versionId: form.versionId, answers: toJson(result.answers) },
      select: { id: true, submittedAt: true },
    });
    return response;
  }

  async list(formId: string, query: ResponseListQuery): Promise<ResponsePage> {
    const { versions, columns } = await this.loadColumns(formId);
    const where = await buildResponseWhere(this.prisma, formId, query, columns);

    const [total, rows] = await Promise.all([
      this.prisma.response.count({ where }),
      this.prisma.response.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: { version: { select: { version: true } } },
      }),
    ]);

    return {
      columns,
      versions: versions.map(({ version, publishedAt }) => ({ version, publishedAt })),
      items: rows.map((row) => ({
        id: row.id,
        version: row.version.version,
        submittedAt: row.submittedAt,
        answers: parseAnswers(row.answers),
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async exportCsv(
    formId: string,
    filter: ResponseFilter,
  ): Promise<{ filename: string; csv: string }> {
    const { slug, columns } = await this.loadColumns(formId);
    const where = await buildResponseWhere(this.prisma, formId, filter, columns);
    const rows = await this.prisma.response.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      take: EXPORT_LIMIT,
      include: { version: { select: { version: true } } },
    });

    const header = ['Response ID', 'Submitted at', 'Version', ...columns.map((c) => c.label)];
    const body = rows.map((row) => {
      const answers = parseAnswers(row.answers);
      return [
        row.id,
        row.submittedAt.toISOString(),
        String(row.version.version),
        ...columns.map((column) => formatAnswer(answers[column.id])),
      ];
    });

    const stamp = new Date().toISOString().slice(0, 10);
    return { filename: `${slug}-responses-${stamp}.csv`, csv: toCsv([header, ...body]) };
  }

  async summary(formId: string, filter: ResponseFilter): Promise<FormSummary> {
    const { versions, columns } = await this.loadColumns(formId);
    const where = await buildResponseWhere(this.prisma, formId, filter, columns);
    const rows = await this.prisma.response.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      select: { answers: true, submittedAt: true, version: { select: { version: true } } },
    });

    const visibleColumns = filter.version
      ? columns.filter((column) => column.versions.includes(filter.version ?? 0))
      : columns;

    return {
      responseCount: rows.length,
      firstResponseAt: rows.at(-1)?.submittedAt ?? null,
      lastResponseAt: rows[0]?.submittedAt ?? null,
      versions: versions.map(({ version, publishedAt }) => ({ version, publishedAt })),
      fields: summarizeFields(
        visibleColumns,
        rows.map((row) => ({ version: row.version.version, answers: parseAnswers(row.answers) })),
      ),
    };
  }

  private async loadColumns(formId: string) {
    const form = await this.prisma.form.findUnique({
      where: { id: formId },
      select: { slug: true, versions: { orderBy: { version: 'asc' } } },
    });
    if (!form) throw new NotFoundException({ error: 'not_found', message: 'Form not found' });

    const versions: VersionFields[] = form.versions.map((version) => ({
      id: version.id,
      version: version.version,
      publishedAt: version.publishedAt,
      fields: parseFields(version.fields),
    }));
    return { slug: form.slug, versions, columns: collectColumns(versions) };
  }
}
