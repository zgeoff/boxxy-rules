import {
  attemptClaimedSchema,
  attemptReturnedSchema,
  attemptSettledSchema,
  attemptStartedSchema,
  callRefusedSchema,
  decisionRecordedSchema,
  draftExpiredSchema,
  draftPutSchema,
  itemEditedSchema,
  itemEndedSchema,
  itemFiledSchema,
  itemHeldSchema,
  messageReceivedSchema,
  reportSentSchema,
  runCancelledSchema,
  runRetriedSchema,
  runWantedSchema,
  versionLoadedSchema,
} from '@boxxy/model';
import { defineFactFamily } from '@pepys/kit';

const api = 'boxxy/1';

// One family per entity kind, and each boxxy fact type in one family, as `boxxy.<type>`. A
// `call.refused` fact about no item takes its version as its entity, on the item stream.
export const boxxyFamilies = {
  attempt: defineFactFamily({
    stream: 'facts.boxxy.attempt',
    api,
    entityKind: 'boxxy:attempt',
    types: {
      'boxxy.attempt.claimed': attemptClaimedSchema,
      'boxxy.attempt.started': attemptStartedSchema,
      'boxxy.attempt.returned': attemptReturnedSchema,
      'boxxy.attempt.settled': attemptSettledSchema,
      'boxxy.decision.recorded': decisionRecordedSchema,
    },
  }),
  item: defineFactFamily({
    stream: 'facts.boxxy.item',
    api,
    entityKind: 'boxxy:item',
    types: {
      'boxxy.item.filed': itemFiledSchema,
      'boxxy.item.edited': itemEditedSchema,
      'boxxy.item.held': itemHeldSchema,
      'boxxy.item.ended': itemEndedSchema,
      'boxxy.run.wanted': runWantedSchema,
      'boxxy.run.cancelled': runCancelledSchema,
      'boxxy.report.sent': reportSentSchema,
      'boxxy.message.received': messageReceivedSchema,
      'boxxy.run.retried': runRetriedSchema,
      'boxxy.call.refused': callRefusedSchema,
    },
  }),
  version: defineFactFamily({
    stream: 'facts.boxxy.version',
    api,
    entityKind: 'boxxy:version',
    types: {
      'boxxy.version.loaded': versionLoadedSchema,
      'boxxy.draft.put': draftPutSchema,
      'boxxy.draft.expired': draftExpiredSchema,
    },
  }),
};
