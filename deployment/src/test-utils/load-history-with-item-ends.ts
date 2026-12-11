import { join } from 'node:path';
import type { AnyFlow, ItemBase } from '@boxxy/kit';
import { loadHistory } from '@boxxy/testing';
import type { HistoryBuilder } from '@boxxy/testing';
import { createTempDir } from '@zgeoff/testing/fs';

interface FiledItemEnd {
  readonly key: string;
  readonly reason: string;
  readonly value: unknown;
}

// A history that starts with the ends of items the flow filed, each with its end value. A fixture's
// `filedItemEnded` always gives the value null, and a flow that reads an end value needs another.
export async function loadHistoryWithItemEnds<K extends AnyFlow>(
  flow: K,
  item: ItemBase,
  ends: readonly FiledItemEnd[],
): Promise<HistoryBuilder<K>> {
  const path = join(createTempDir('flow-history').path, 'history.json');

  const entries = ends.map((ended, index) => ({
    kind: 'filed-item-ended',
    sequence: index + 1,
    key: ended.key,
    reason: ended.reason,
    value: ended.value,
  }));

  await Bun.write(path, JSON.stringify({ item, entries }));

  const loaded = await loadHistory(flow, path);

  return loaded.history;
}
