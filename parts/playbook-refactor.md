1. Before you move code, pin what it does today. Run the tests that cover the area, add a test for each function they miss, and commit those tests first. When the repo can drive the feature as a user, do that too, and keep the output.
2. Delete what nobody needs, as one commit. Before you remove code that you don't understand, use the `why` skill.
3. Move code in small steps, and run the tests that cover the area after each. Move every caller of a changed export, and delete the old export in this pull request, unless the item says that this is one step of a longer migration. Then search for the old name: a rename misses strings, docs and comments.
4. Fix a bug you find as its own commit, with a test that fails without the fix.
5. Compare the result with what it replaced. When no function has fewer branches or a shorter path to the code that does the work, revert the refactor. Keep the tests and the bug fixes, and say why in the pull request.
6. Use the `blast-radius` skill on the refactor's commits. A change in behaviour that a caller can see, apart from a rename you meant, is a bug in the refactor.
7. Run the tests that cover the area again, and drive the feature again when you did in step 1.
