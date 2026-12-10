import { formDefinitionSchema } from '@form-builder/schema';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { FormVersion, Prisma } from '@prisma/client';
import { parseFields, stableStringify, toJson } from '../common/json';
import { slugify } from '../common/slug';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFormInput, SaveDraftInput } from './forms.schemas';
import { FormDetail, FormListItem, PublishedForm } from './forms.types';

interface Snapshot {
  title: string;
  description: string;
  fields: Prisma.JsonValue;
}

function snapshotKey(snapshot: Snapshot): string {
  return stableStringify({
    title: snapshot.title,
    description: snapshot.description,
    fields: snapshot.fields,
  });
}

function differsFromLatest(draft: Snapshot, latest: FormVersion | undefined): boolean {
  return !latest || snapshotKey(draft) !== snapshotKey(latest);
}

function notFound(): NotFoundException {
  return new NotFoundException({ error: 'not_found', message: 'Form not found' });
}

@Injectable()
export class FormsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<FormListItem[]> {
    const [forms, lastResponses] = await Promise.all([
      this.prisma.form.findMany({
        orderBy: { updatedAt: 'desc' },
        include: {
          versions: { orderBy: { version: 'desc' }, take: 1 },
          _count: { select: { responses: true } },
        },
      }),
      this.prisma.response.groupBy({ by: ['formId'], _max: { submittedAt: true } }),
    ]);
    const lastByForm = new Map(lastResponses.map((row) => [row.formId, row._max.submittedAt]));

    return forms.map((form) => {
      const latest = form.versions[0];
      return {
        id: form.id,
        slug: form.slug,
        title: form.title,
        description: form.description,
        fieldCount: parseFields(form.fields).length,
        responseCount: form._count.responses,
        latestVersion: latest?.version ?? null,
        publishedAt: latest?.publishedAt ?? null,
        hasUnpublishedChanges: differsFromLatest(form, latest),
        lastResponseAt: lastByForm.get(form.id) ?? null,
        updatedAt: form.updatedAt,
      };
    });
  }

  async get(id: string): Promise<FormDetail> {
    const form = await this.prisma.form.findUnique({
      where: { id },
      include: {
        versions: {
          orderBy: { version: 'desc' },
          include: { _count: { select: { responses: true } } },
        },
      },
    });
    if (!form) throw notFound();

    return {
      id: form.id,
      slug: form.slug,
      title: form.title,
      description: form.description,
      fields: parseFields(form.fields),
      versions: form.versions.map((version) => ({
        id: version.id,
        version: version.version,
        publishedAt: version.publishedAt,
        fieldCount: parseFields(version.fields).length,
        responseCount: version._count.responses,
      })),
      hasUnpublishedChanges: differsFromLatest(form, form.versions[0]),
      updatedAt: form.updatedAt,
    };
  }

  async create(input: CreateFormInput): Promise<FormDetail> {
    const form = await this.prisma.form.create({
      data: {
        slug: await this.uniqueSlug(input.title),
        title: input.title,
        description: input.description,
        fields: [],
      },
    });
    return this.get(form.id);
  }

  async saveDraft(id: string, input: SaveDraftInput): Promise<FormDetail> {
    await this.ensureExists(id);
    await this.prisma.form.update({
      where: { id },
      data: { title: input.title, description: input.description, fields: toJson(input.fields) },
    });
    return this.get(id);
  }

  async publish(id: string): Promise<FormDetail> {
    const form = await this.prisma.form.findUnique({
      where: { id },
      include: { versions: { orderBy: { version: 'desc' }, take: 1 } },
    });
    if (!form) throw notFound();

    const definition = formDefinitionSchema.safeParse({
      title: form.title,
      description: form.description,
      fields: form.fields,
    });
    if (!definition.success) {
      throw new BadRequestException({
        error: 'invalid_form',
        issues: definition.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }
    if (definition.data.fields.length === 0) {
      throw new BadRequestException({
        error: 'empty_form',
        message: 'Add at least one field before publishing',
      });
    }

    const latest = form.versions[0];
    if (!differsFromLatest(form, latest)) {
      throw new ConflictException({
        error: 'no_changes',
        message: `Version ${latest?.version} already matches the draft`,
      });
    }

    await this.prisma.formVersion.create({
      data: {
        formId: form.id,
        version: (latest?.version ?? 0) + 1,
        title: definition.data.title,
        description: definition.data.description,
        fields: toJson(definition.data.fields),
      },
    });
    return this.get(id);
  }

  async remove(id: string): Promise<void> {
    await this.ensureExists(id);
    await this.prisma.form.delete({ where: { id } });
  }

  /** Latest published version of a form, as served to respondents. */
  async findPublished(slug: string): Promise<PublishedForm> {
    const form = await this.prisma.form.findUnique({
      where: { slug },
      include: { versions: { orderBy: { version: 'desc' }, take: 1 } },
    });
    const latest = form?.versions[0];
    if (!form || !latest) {
      throw new NotFoundException({ error: 'not_found', message: 'This form is not published' });
    }

    return {
      formId: form.id,
      versionId: latest.id,
      slug: form.slug,
      version: latest.version,
      title: latest.title,
      description: latest.description,
      fields: parseFields(latest.fields),
    };
  }

  private async ensureExists(id: string): Promise<void> {
    const count = await this.prisma.form.count({ where: { id } });
    if (count === 0) throw notFound();
  }

  private async uniqueSlug(title: string): Promise<string> {
    const base = slugify(title);
    const taken = await this.prisma.form.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    });
    const used = new Set(taken.map((form) => form.slug));
    if (!used.has(base)) return base;
    let suffix = 2;
    while (used.has(`${base}-${suffix}`)) suffix++;
    return `${base}-${suffix}`;
  }
}
