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
  const lines = [
    `boxxy sent the report ${delivery.report} about the ${delivery.itemType} item ${delivery.item}.`,
    ...renderValue(delivery.value),
  ];

  const reply = replySchema.safeParse(delivery.value);

  if (reply.success) {
    lines.push(
      `Answer it: boxxy item send --item ${delivery.item} --message ${reply.data.reply} --value <json>`,
    );
  }

  return lines.join('\n');
}

// Each field of an object on its own line, a string as it is, and any other value as JSON.
function renderValue(value: unknown): string[] {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return Object.entries(value)
      .filter(([field]) => field !== 'reply')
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
    const lines = [`boxxy held the item ${item}: ${fact.reason}`];

    if (fact.key !== null) {
      lines.push(`Retry it: boxxy run retry --item ${item} --key ${fact.key}`);
    }

    lines.push(
      `Edit it: boxxy item edit --item ${item} [--title <string>] [--body <string>] [--fields <json>]`,
      `Close it: boxxy item close --item ${item} --reason <string>`,
    );

    return lines.join('\n');
  }

  if (fact.type === 'item.ended') {
    return [
      `boxxy ended the item ${fact.item ?? ''}: ${fact.reason}`,
      ...renderValue(fact.value),
    ].join('\n');
  }

  return `boxxy recorded the fact ${fact.type} about the item ${fact.item ?? ''}.`;
}
