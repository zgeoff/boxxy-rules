1. Do the maintenance. Before you remove code that you don't understand, use the `why` skill.
2. Fix each test that fails, even one that failed before your change. Never switch a check off to make it pass.
3. For what the tests and the repo's `bun verify` journeys don't cover, such as a published package's exports, compare the base branch and yours by hand.
4. When a user or an importer sees a difference, say what changed in the Description section of the pull request.
