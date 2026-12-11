import { merge } from '@boxxy/github';

// The merge step's own shape, so a pull request that any step names passes to the merge unchanged,
// and the plug-ins that serve the review and changed-paths steps share it with no package of ours.
export const pullRequest = merge.input.shape.pullRequest;
