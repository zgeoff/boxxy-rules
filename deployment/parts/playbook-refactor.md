1. Before you move code, pin what it does today with tests, and commit them first.
2. Delete what nobody needs. Before you remove code you don't understand, use the `why` skill.
3. Move every caller of a changed export, and delete the old export, unless the item says this is one step of a longer migration.
4. Fix a bug you find in its own commit, with a test that fails without the fix.
5. When the result is no simpler than what it replaced, revert the refactor. Keep the tests and the bug fixes, and say why in the pull request.
6. Use the `blast-radius` skill on the refactor. A change a caller can see, apart from a rename you meant, is a bug.
