import { steeringSenders } from '../policy/constants.ts';

interface ReceivedMessage<Value> {
  readonly value: Value;
  readonly by: string;
}

// The next message that the owner or his lead agent sent and that the flow wants. Every other
// message of the name is skipped, never applied.
export async function readSteeringMessage<Value>(
  next: () => Promise<ReceivedMessage<Value>>,
  isWanted: (value: Value) => boolean = () => true,
): Promise<Value> {
  for (;;) {
    const received = await next();

    if (steeringSenders.includes(received.by) && isWanted(received.value)) {
      return received.value;
    }
  }
}
