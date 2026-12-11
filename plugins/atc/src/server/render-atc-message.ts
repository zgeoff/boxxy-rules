import type { Delivery } from '@boxxy/kit/server';
import { z } from 'zod';

// Renders a delivery as the plain text of one atc message, with the boxxy commands that act on it.
export function renderAtcMessage(delivery: Delivery): string {
  if (delivery.kind === 'report') {
    return renderReport(delivery);
  }

  return renderFact(delivery.fact);
}

type ReportDelivery = Extract<Delivery, { kind: 'report' }>;

// a report whose value names the message that answers it
const replySchema = z.object({ reply: z.string() });

function renderReport(delivery: ReportDelivery): string {
  const header = `boxxy sent the report ${delivery.report} about the ${delivery.itemType} item ${delivery.item}.`;
  const reply = replySchema.safeParse(delivery.value);

  if (!reply.success) {
    return [header, ...renderValue(delivery.value, [])].join('\n');
  }

  return [
    header,
    ...renderValue(delivery.value, ['reply']),
    `Answer it: boxxy item send --item ${delivery.item} --message ${reply.data.reply} --value <json>`,
  ].join('\n');
}

// Each field of an object on its own line, but for the fields a command line already gives, a
// string as it is, and any other value as JSON.
function renderValue(value: unknown, shownFields: readonly string[]): string[] {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return Object.entries(value)
      .filter(([field]) => !shownFields.includes(field))
      .map(([field, fieldValue]) => `${field}: ${renderFieldValue(fieldValue)}`);
  }

  return [renderFieldValue(value)];
}

function renderFieldValue(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

type Fact = Extract<Delivery, { kind: 'fact' }>['fact'];

function renderFact(fact: Fact): string {
  if (fact.type === 'item.held') {
    const item = fact.item ?? '';

    // `boxxy run retry` retries only the run whose attempts a hold used up, so a hold that names no
    // run, such as a flow's own hold, gets no retry command.
    const retry =
      fact.key === null ? [] : [`Retry it: boxxy run retry --item ${item} --key ${fact.key}`];

    return [
      `boxxy held the item ${item}: ${fact.reason}`,
      ...retry,
      `Edit it: boxxy item edit --item ${item} [--title <string>] [--body <string>] [--fields <json>]`,
      `Close it: boxxy item close --item ${item} --reason <string>`,
    ].join('\n');
  }

  if (fact.type === 'item.ended') {
    const ended = `boxxy ended the item ${fact.item ?? ''}: ${fact.reason}`;

    return fact.value === null ? ended : [ended, ...renderValue(fact.value, [])].join('\n');
  }

  return `boxxy recorded the fact ${fact.type} about the item ${fact.item ?? ''}.`;
}
