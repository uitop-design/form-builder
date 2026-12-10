import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import type { PrismaService } from '../prisma/prisma.service';
import type { ResponseColumn } from './columns';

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
