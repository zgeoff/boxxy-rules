import { join } from 'node:path';
import type { AnyFlow, ItemBase } from '@boxxy/kit';
import { loadHistory } from '@boxxy/testing';
import type { HistoryBuilder, MessageOf, MessageValueOf } from '@boxxy/testing';
import { createTempDir } from '@zgeoff/testing/fs';

type SentMessage<K extends AnyFlow> = {
  [M in MessageOf<K>]: {
    readonly name: M;
    readonly value: MessageValueOf<K, M>;
    readonly by: string;
  };
}[MessageOf<K>];

// A history that starts with the messages given, each from its own sender. A fixture's `message`
// always names the sender `fixture`, and a flow that checks who sent a message needs another.
export async function loadHistoryWithSenders<K extends AnyFlow>(
  flow: K,
  item: ItemBase,
  messages: readonly SentMessage<K>[],
): Promise<HistoryBuilder<K>> {
  const path = join(createTempDir('flow-history').path, 'history.json');

  const entries = messages.map((message, index) => ({
    kind: 'message',
    sequence: index + 1,
    name: message.name,
    value: message.value,
    by: message.by,
  }));

  await Bun.write(path, JSON.stringify({ item, entries }));

  const loaded = await loadHistory(flow, path);

  return loaded.history;
}
