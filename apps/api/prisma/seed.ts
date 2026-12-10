import { type AnswerValue, type FormField, validateAnswers } from '@form-builder/schema';
import { type Prisma, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Everything in the demo data happens before this moment. */
const SEED_NOW = new Date('2026-12-10T09:30:00+02:00');
const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days: number, hour = 10, minute = 0): Date {
  const date = new Date(SEED_NOW.getTime() - days * DAY);
  date.setUTCHours(hour - 2, minute, 0, 0);
  return date;
}

// Deterministic PRNG so every seed run produces the same data.
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20261210);

function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(random() * items.length)];
  if (item === undefined) throw new Error('pick() on an empty list');
  return item;
}

function weighted<T>(entries: readonly (readonly [T, number])[]): T {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  const last = entries.at(-1);
  if (!last) throw new Error('weighted() on an empty list');
  return last[0];
}

function chance(probability: number): boolean {
  return random() < probability;
}

function between(from: Date, to: Date): Date {
  const time = from.getTime() + random() * (to.getTime() - from.getTime());
  const date = new Date(time);
  // Keep submissions inside waking hours (07:00-23:00 local).
  const localHour = (date.getUTCHours() + 2) % 24;
  if (localHour < 7) date.setUTCHours(date.getUTCHours() + 8);
  return date.getTime() > to.getTime() ? new Date(to.getTime() - random() * 6 * 3600_000) : date;
}

const FIRST_NAMES = [
  'Olena',
  'Marta',
  'Andrii',
  'Sofia',
  'Taras',
  'Iryna',
  'Maksym',
  'Daria',
  'Lukas',
  'Emma',
  'Noah',
  'Mia',
  'Jonas',
  'Clara',
  'Mateo',
  'Lea',
  'Oskar',
  'Nina',
  'Pavlo',
  'Kateryna',
  'Ethan',
  'Hanna',
  'Viktor',
  'Alicia',
  'Tomas',
  'Zoe',
  'Roman',
  'Julia',
  'Felix',
  'Anna',
];
const LAST_NAMES = [
  'Kovalenko',
  'Schneider',
  'Bondar',
  'Novak',
  'Fischer',
  'Melnyk',
  'Garcia',
  'Weber',
  'Shevchuk',
  'Rossi',
  'Lindqvist',
  'Tkachenko',
  'Moreau',
  'Kowalski',
  'Becker',
  'Hrytsenko',
  'Jensen',
  'Martin',
  'Savchenko',
  'Costa',
];
const DOMAINS = [
  'gmail.com',
  'outlook.com',
  'proton.me',
  'fastmail.com',
  'company.io',
  'studio.design',
];

function person(): { name: string; email: string } {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const handle = `${first}.${last}`.toLowerCase();
  return {
    name: `${first} ${last}`,
    email: `${handle}${chance(0.3) ? Math.floor(random() * 90) + 10 : ''}@${pick(DOMAINS)}`,
  };
}

// ---------------------------------------------------------------------------
// Form definitions
// ---------------------------------------------------------------------------

const feedbackV1: FormField[] = [
  {
    id: 'product',
    type: 'select',
    label: 'Which product are you giving feedback on?',
    required: true,
    options: ['Web dashboard', 'Mobile app', 'Public API', 'Integrations'],
  },
  {
    id: 'satisfaction',
    type: 'rating',
    label: 'How satisfied are you overall?',
    required: true,
    scale: 5,
  },
  {
    id: 'solved',
    type: 'select',
    label: 'Did we solve the problem you came with?',
    required: true,
    options: ['Yes', 'Partly', 'No'],
  },
  {
    id: 'what_went_wrong',
    type: 'long_text',
    label: 'What went wrong?',
    required: true,
    helpText: 'A few sentences are enough. We read every answer.',
    condition: { fieldId: 'solved', equals: 'No' },
  },
  {
    id: 'improve',
    type: 'long_text',
    label: 'What could we do better?',
    required: false,
    placeholder: 'Ideas, annoyances, missing features...',
  },
  {
    id: 'email',
    type: 'email',
    label: 'Email, if you would like a reply',
    required: false,
    placeholder: 'you@company.com',
  },
];

const feedbackV2: FormField[] = [
  feedbackV1[0] as FormField,
  {
    id: 'plan',
    type: 'select',
    label: 'Which plan is your team on?',
    required: true,
    options: ['Free', 'Team', 'Business'],
  },
  ...feedbackV1.slice(1, 5),
  {
    id: 'recommend',
    type: 'rating',
    label: 'How likely are you to recommend us to a colleague?',
    required: true,
    scale: 10,
  },
  {
    id: 'follow_up',
    type: 'checkbox',
    label: 'I am happy to join a 20-minute follow-up call',
    required: false,
  },
  {
    id: 'email',
    type: 'email',
    label: 'Where can we reach you?',
    required: true,
    placeholder: 'you@company.com',
    helpText: 'Only used to schedule the call.',
    condition: { fieldId: 'follow_up', equals: 'true' },
  },
];

// The draft has moved on since v2: a new question that is not published yet.
const feedbackDraft: FormField[] = [
  ...feedbackV2.slice(0, 2),
  {
    id: 'main_feature',
    type: 'short_text',
    label: 'Which feature do you use the most?',
    required: false,
    placeholder: 'e.g. scheduled reports',
  },
  ...feedbackV2.slice(2),
];

const meetupFields: FormField[] = [
  { id: 'full_name', type: 'short_text', label: 'Full name', required: true },
  { id: 'email', type: 'email', label: 'Email', required: true, placeholder: 'name@example.com' },
  { id: 'company', type: 'short_text', label: 'Company', required: false },
  {
    id: 'role',
    type: 'select',
    label: 'What do you do?',
    required: true,
    options: [
      'Frontend developer',
      'Full-stack developer',
      'Designer',
      'Engineering manager',
      'Student',
      'Other',
    ],
  },
  {
    id: 'experience',
    type: 'number',
    label: 'Years of experience',
    required: false,
    min: 0,
    max: 40,
  },
  {
    id: 'attendance',
    type: 'select',
    label: 'How will you join?',
    required: true,
    options: ['In person', 'Online stream'],
  },
  {
    id: 'dinner',
    type: 'checkbox',
    label: 'I will stay for pizza and drinks after the talks',
    required: false,
    condition: { fieldId: 'attendance', equals: 'In person' },
  },
  {
    id: 'diet',
    type: 'select',
    label: 'Dietary requirements',
    required: true,
    options: ['No restrictions', 'Vegetarian', 'Vegan', 'Gluten-free'],
    condition: { fieldId: 'dinner', equals: 'true' },
  },
  {
    id: 'topics',
    type: 'long_text',
    label: 'What would you like to hear about next time?',
    required: false,
  },
];

const applicationFields: FormField[] = [
  { id: 'full_name', type: 'short_text', label: 'Full name', required: true },
  { id: 'email', type: 'email', label: 'Email', required: true },
  {
    id: 'portfolio',
    type: 'short_text',
    label: 'Portfolio link',
    required: true,
    placeholder: 'https://',
  },
  {
    id: 'seniority',
    type: 'select',
    label: 'Current level',
    required: true,
    options: ['Junior', 'Middle', 'Senior', 'Lead'],
  },
  {
    id: 'years',
    type: 'number',
    label: 'Years in product design',
    required: true,
    min: 0,
    max: 30,
  },
  {
    id: 'salary',
    type: 'number',
    label: 'Expected monthly salary, USD',
    required: false,
    min: 0,
  },
  { id: 'start_date', type: 'date', label: 'Earliest start date', required: true },
  {
    id: 'cover_note',
    type: 'long_text',
    label: 'Tell us about a project you are proud of',
    required: false,
  },
  {
    id: 'consent',
    type: 'checkbox',
    label: 'I agree to the processing of my data for this application',
    required: true,
  },
];

// ---------------------------------------------------------------------------
// Answer generators
// ---------------------------------------------------------------------------

const WENT_WRONG = [
  'The export kept timing out for reports longer than a month.',
  'Support took three days to answer and the issue is still open.',
  'Login with SSO failed after the last update and nobody could explain why.',
  'Webhooks stopped firing for two of our projects.',
  'The mobile app logs me out every time I switch networks.',
  'Rate limits on the API are much lower than the docs say.',
];
const IMPROVE = [
  'Dark mode for the dashboard, please.',
  'Bulk editing would save us hours every week.',
  'Better search across archived projects.',
  'Clearer error messages in the API responses.',
  'A way to share read-only dashboards with clients.',
  'Faster loading on the reports page.',
  'More granular permissions for contractors.',
  'Keyboard shortcuts in the editor.',
  'Slack notifications that can be filtered by project.',
  'Nothing major, it already works well for us.',
];
const TOPICS = [
  'React Server Components in production',
  'Design systems that survive a rebrand',
  'Accessibility audits on a budget',
  'Testing strategies for large frontends',
  'Web performance on low-end Android devices',
  'Migrating a monolith to micro-frontends',
  'CSS container queries in real projects',
];
const PROJECTS = [
  'Redesigned onboarding for a fintech app and cut drop-off by a third.',
  'Led the design system work for a logistics platform used by 400 dispatchers.',
  'Built a booking flow for a chain of clinics, from research to handoff.',
  'Rethought the checkout of a marketplace, tested with 30 users over two weeks.',
  'Designed a data-heavy admin panel and the component library behind it.',
];

function feedbackAnswers(fields: FormField[]): Record<string, AnswerValue> {
  const ids = new Set(fields.map((field) => field.id));
  const satisfaction = weighted([
    [5, 34],
    [4, 38],
    [3, 16],
    [2, 8],
    [1, 4],
  ] as const);
  const solved =
    satisfaction >= 4
      ? weighted([
          ['Yes', 8],
          ['Partly', 2],
        ] as const)
      : weighted([
          ['Partly', 4],
          ['No', 5],
          ['Yes', 1],
        ] as const);

  const answers: Record<string, AnswerValue> = {
    product: weighted([
      ['Web dashboard', 45],
      ['Mobile app', 25],
      ['Public API', 18],
      ['Integrations', 12],
    ] as const),
    satisfaction,
    solved,
  };
  if (solved === 'No') answers.what_went_wrong = pick(WENT_WRONG);
  if (chance(0.55)) answers.improve = pick(IMPROVE);

  if (ids.has('plan')) {
    answers.plan = weighted([
      ['Free', 30],
      ['Team', 50],
      ['Business', 20],
    ] as const);
    answers.recommend = Math.max(
      1,
      Math.min(10, satisfaction * 2 - (chance(0.5) ? 1 : 0) + (chance(0.2) ? 1 : 0)),
    );
    const followUp = chance(0.35);
    answers.follow_up = followUp;
    if (followUp) answers.email = person().email;
  } else if (chance(0.4)) {
    answers.email = person().email;
  }
  return answers;
}

function meetupAnswers(): Record<string, AnswerValue> {
  const who = person();
  const role = weighted([
    ['Frontend developer', 40],
    ['Full-stack developer', 22],
    ['Designer', 12],
    ['Engineering manager', 8],
    ['Student', 12],
    ['Other', 6],
  ] as const);
  const attendance = weighted([
    ['In person', 68],
    ['Online stream', 32],
  ] as const);
  const answers: Record<string, AnswerValue> = {
    full_name: who.name,
    email: who.email,
    role,
    attendance,
  };
  if (role !== 'Student' && chance(0.7)) {
    answers.company = pick([
      'Northwind',
      'Lumen Labs',
      'Brightway',
      'Atlas Health',
      'Freelance',
      'Kite Logistics',
    ]);
  }
  if (chance(0.85))
    answers.experience =
      role === 'Student' ? Math.floor(random() * 2) : 1 + Math.floor(random() * 12);
  if (attendance === 'In person') {
    const dinner = chance(0.7);
    answers.dinner = dinner;
    if (dinner) {
      answers.diet = weighted([
        ['No restrictions', 70],
        ['Vegetarian', 16],
        ['Vegan', 8],
        ['Gluten-free', 6],
      ] as const);
    }
  }
  if (chance(0.4)) answers.topics = pick(TOPICS);
  return answers;
}

function applicationAnswers(): Record<string, AnswerValue> {
  const who = person();
  const seniority = weighted([
    ['Junior', 25],
    ['Middle', 40],
    ['Senior', 28],
    ['Lead', 7],
  ] as const);
  const yearsBySeniority = {
    Junior: [0, 2],
    Middle: [2, 5],
    Senior: [5, 10],
    Lead: [8, 15],
  } as const;
  const [low, high] = yearsBySeniority[seniority];
  const years = low + Math.floor(random() * (high - low + 1));
  const start = new Date(Date.UTC(2027, 0, 4) + Math.floor(random() * 70) * DAY);

  const answers: Record<string, AnswerValue> = {
    full_name: who.name,
    email: who.email,
    portfolio: `https://${who.name.split(' ')[0]?.toLowerCase()}${pick(['.design', '.studio', '.work'])}`,
    seniority,
    years,
    start_date: start.toISOString().slice(0, 10),
    consent: true,
  };
  if (chance(0.75)) answers.salary = Math.round((1200 + years * 450 + random() * 900) / 100) * 100;
  if (chance(0.6)) answers.cover_note = pick(PROJECTS);
  return answers;
}

function checked(fields: FormField[], answers: Record<string, AnswerValue>): Prisma.InputJsonValue {
  const result = validateAnswers(fields, answers);
  if (!result.ok)
    throw new Error(`Seed answers failed validation: ${JSON.stringify(result.errors)}`);
  return result.answers;
}

// ---------------------------------------------------------------------------

interface VersionSeed {
  fields: FormField[];
  publishedAt: Date;
  responses: number;
  answers: (fields: FormField[]) => Record<string, AnswerValue>;
}

interface FormSeed {
  slug: string;
  title: string;
  description: string;
  createdAt: Date;
  draftFields: FormField[];
  draftUpdatedAt: Date;
  versions: VersionSeed[];
}

const FORMS: FormSeed[] = [
  {
    slug: 'customer-feedback',
    title: 'Customer feedback survey',
    description: 'Two minutes, eight questions. Tell us what works and what gets in your way.',
    createdAt: daysAgo(46, 11, 20),
    draftFields: feedbackDraft,
    draftUpdatedAt: daysAgo(0, 9, 12),
    versions: [
      {
        fields: feedbackV1,
        publishedAt: daysAgo(44, 15, 5),
        responses: 31,
        answers: feedbackAnswers,
      },
      {
        fields: feedbackV2,
        publishedAt: daysAgo(24, 12, 40),
        responses: 44,
        answers: feedbackAnswers,
      },
    ],
  },
  {
    slug: 'frontend-meetup-december',
    title: 'Frontend meetup, December edition',
    description:
      'Talks on rendering performance and design systems, followed by pizza. Free entry, limited seats.',
    createdAt: daysAgo(22, 14, 0),
    draftFields: meetupFields,
    draftUpdatedAt: daysAgo(20, 10, 35),
    versions: [
      {
        fields: meetupFields,
        publishedAt: daysAgo(20, 10, 40),
        responses: 47,
        answers: meetupAnswers,
      },
    ],
  },
  {
    slug: 'product-designer-application',
    title: 'Product designer application',
    description: 'We are hiring a product designer for our core team. Remote within CET +-3 hours.',
    createdAt: daysAgo(39, 9, 45),
    draftFields: applicationFields,
    draftUpdatedAt: daysAgo(38, 16, 10),
    versions: [
      {
        fields: applicationFields,
        publishedAt: daysAgo(38, 16, 15),
        responses: 28,
        answers: applicationAnswers,
      },
    ],
  },
];

async function main(): Promise<void> {
  await prisma.response.deleteMany();
  await prisma.formVersion.deleteMany();
  await prisma.form.deleteMany();

  let total = 0;
  for (const seed of FORMS) {
    const form = await prisma.form.create({
      data: {
        slug: seed.slug,
        title: seed.title,
        description: seed.description,
        fields: seed.draftFields as unknown as Prisma.InputJsonValue,
        createdAt: seed.createdAt,
        updatedAt: seed.draftUpdatedAt,
      },
    });

    for (const [index, versionSeed] of seed.versions.entries()) {
      const version = await prisma.formVersion.create({
        data: {
          formId: form.id,
          version: index + 1,
          title: seed.title,
          description: seed.description,
          fields: versionSeed.fields as unknown as Prisma.InputJsonValue,
          publishedAt: versionSeed.publishedAt,
        },
      });

      const until =
        seed.versions[index + 1]?.publishedAt ?? new Date(SEED_NOW.getTime() - 2 * 3600_000);
      await prisma.response.createMany({
        data: Array.from({ length: versionSeed.responses }, () => ({
          formId: form.id,
          versionId: version.id,
          answers: checked(versionSeed.fields, versionSeed.answers(versionSeed.fields)),
          submittedAt: between(versionSeed.publishedAt, until),
        })),
      });
      total += versionSeed.responses;
    }
  }

  console.log(`Seeded ${FORMS.length} forms with ${total} responses`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
