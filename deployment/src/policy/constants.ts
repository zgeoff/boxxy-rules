// The callers whose steering messages a flow applies: the owner, and his lead agent, as the server
// install's middleware names them. A steering message from any other caller is skipped.
export const steeringSenders: readonly string[] = ['owner', 'lead-agent'];

// noslop's own check on the pull request, which stays red while a finding has no answer
export const noslopCheck = 'noslop';
