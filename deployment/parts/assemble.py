"""Build the build recipes from the shared head and tail and each kind's playbook.

boxxy has no include mechanism, so each prompt file holds the whole text. Run this after a change to a
part, and never edit a prompts/build-*.md file by hand:  python3 deployment/parts/assemble.py

The v1 prompts read the old template variables. The v2 prompts read the build step's input as JSON,
and end with the step's outcome as structured output.
"""
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent
parts = root / "parts"

OPENINGS = {
    "bug": "Fix this bug in {{ repo }} and open a pull request.",
    "feature": "Build this in {{ repo }} and open a pull request.",
    "chore": "Do this maintenance in {{ repo }} and open a pull request.",
    "refactor": "Refactor this code in {{ repo }} and open a pull request.",
    "perf": "Make this faster in {{ repo }} and open a pull request.",
    "hillclimb": "Move this number to its target in {{ repo }} and open a pull request.",
}

VERSIONS = {
    "v1": ("build-head.md", "build-tail.md", list(OPENINGS)),
    "v2": ("build-head-v2.md", "build-tail-v2.md", ["bug"]),
}

for version, (head_name, tail_name, kinds) in VERSIONS.items():
    head = (parts / head_name).read_text()
    tail = (parts / tail_name).read_text()

    for kind in kinds:
        steps = (parts / f"playbook-{kind}.md").read_text()
        text = OPENINGS[kind] + " " + head.rstrip("\n") + "\n\n" + steps + "\n" + tail
        (root / "prompts" / f"build-{kind}-{version}.md").write_text(text)
        print(kind, version, len(text.splitlines()))
