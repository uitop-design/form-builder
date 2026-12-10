import type { FormField } from './definition';
import type { AnswerValue } from './fields';

type AnswerLookup = Readonly<Record<string, AnswerValue | undefined>>;

/** Conditions compare against the string form of an answer, so `true`, `4` and `"Yes"` all work. */
export function conditionValue(value: AnswerValue): string {
  return typeof value === 'string' ? value : String(value);
}

/**
 * A field is visible when it has no condition, or when the field it depends on is
 * itself visible and its answer equals the expected value.
 */
export function isFieldVisible(
  field: FormField,
  fields: readonly FormField[],
  answers: AnswerLookup,
): boolean {
  const byId = new Map(fields.map((item) => [item.id, item]));
  let current: FormField | undefined = field;
  let hops = 0;

  while (current?.condition) {
    if (hops++ > fields.length) return false;
    const source = byId.get(current.condition.fieldId);
    if (!source) return false;
    const answer = answers[source.id];
    if (answer === undefined || conditionValue(answer) !== current.condition.equals) return false;
    current = source;
  }

  return true;
}

export function visibleFields(fields: readonly FormField[], answers: AnswerLookup): FormField[] {
  return fields.filter((field) => isFieldVisible(field, fields, answers));
}
