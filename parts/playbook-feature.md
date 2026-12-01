1. When the Design section holds a design, build what it decides. Never change its product, architecture or systems decisions yourself. When evidence shows one is wrong, build the parts that the fault doesn't touch, and close out `blocked` with the fault and the evidence. Fix any smaller fault yourself, such as a wrong path, a name, or one field of twenty in an interface. Say in the pull request what you changed and why, and carry on.
2. Define the types before the logic. Prefer a state machine to a set of booleans, and a table to a chain of if/else. When the change crosses a module boundary, write the signatures and the calling code before any function body.
3. Build in small steps, with a test for each. Commit a step once its tests pass.
4. Prove the feature.
   - When the repo has a `bun verify` setup and you add a feature, add a journey for it, unless an existing journey already covers it. Run the journey of each feature you changed at step 4 of "When you are done", on the final code.
   - Verify only the features your change touches. Use the journey for what a unit test can't reach, such as a real dependency or a whole user path from end to end. Leave out what a unit test already checks.
   - When the repo has no verify setup, the feature runs on your machine, and no test proves a criterion, drive the feature by hand at step 6 of "When you are done", and record what you saw as a `live-check` for its acceptance criterion.
5. When the repo has a feature map, add or update the feature's entry in this pull request, in the form of the nearest entry.
