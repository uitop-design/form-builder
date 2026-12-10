import { validateAnswers } from '@form-builder/schema';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { parseAnswers, parseFields, toJson } from '../common/json';
import { FormsService } from '../forms/forms.service';
import { PrismaService } from '../prisma/prisma.service';
import { collectColumns, type ResponseColumn, type VersionFields } from './columns';
import { formatAnswer, toCsv } from './csv';
import { FormSummary, ResponsePage } from './responses.types';
import { summarizeFields } from './summary';

function dropEmpty(input: unknown): unknown {
  if (typeof input !== 'object' || input === null) return input;
  return Object.fromEntries(Object.entries(input).filter(([, value]) => value !== ''));
}

const filterShape = {
  version: z.coerce.number().int().positive().optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  q: z.string().trim().max(100).optional(),
  field: z.string().max(40).optional(),
  value: z.string().max(200).optional(),
};

export const responseFilterSchema = z.preprocess(dropEmpty, z.object(filterShape));

export const responseListSchema = z.preprocess(
  dropEmpty,
  z.object({
    ...filterShape,
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
  }),
);

export type ResponseFilter = z.infer<typeof responseFilterSchema>;
export type ResponseListQuery = z.infer<typeof responseListSchema>;

function coerceFilterValue(column: ResponseColumn, value: string): Prisma.InputJsonValue {
  switch (column.type) {
    case 'checkbox':
      return value === 'true';
    case 'number':
    case 'rating': {
      const parsed = Number(value);
      if (Number.isNaN(parsed)) {
        throw new BadRequestException({
          error: 'invalid_filter',
          message: `"${column.label}" filters by a number`,
        });
      }
      return parsed;
    }
    default:
      return value;
  }
}

function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function addDays(isoDate: string, days: number): Date {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

export async function buildResponseWhere(
  prisma: PrismaService,
  formId: string,
  filter: ResponseFilter,
  columns: readonly ResponseColumn[],
): Promise<Prisma.ResponseWhereInput> {
  const conditions: Prisma.ResponseWhereInput[] = [{ formId }];

  if (filter.version) conditions.push({ version: { version: filter.version } });
  if (filter.from) conditions.push({ submittedAt: { gte: addDays(filter.from, 0) } });
  if (filter.to) conditions.push({ submittedAt: { lt: addDays(filter.to, 1) } });

  if (filter.field && filter.value !== undefined) {
    const column = columns.find((item) => item.id === filter.field);
    if (!column) {
      throw new BadRequestException({ error: 'unknown_field', message: 'Unknown field filter' });
    }
    conditions.push({
      answers: { path: [column.id], equals: coerceFilterValue(column, filter.value) },
    });
  }

  if (filter.q) {
    const pattern = `%${escapeLike(filter.q)}%`;
    const matches = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
      SELECT r.id FROM "Response" r
      WHERE r."formId" = ${formId}
        AND EXISTS (SELECT 1 FROM jsonb_each_text(r.answers) a WHERE a.value ILIKE ${pattern})
    `);
    conditions.push({ id: { in: matches.map((row) => row.id) } });
  }

  return { AND: conditions };
}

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
