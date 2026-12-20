# vscode-glorp

The Glorp extension for VS Code and VSCodium. Glorp itself is in the `glorp`
repo, checked out beside this one. Its lexer says what the tokens are; where
the grammar here disagrees with it, the grammar is wrong. Mistakes are found
by `glorp-language-server`, a repo of its own: do not find them here.

Everything has to work in both VS Code and VSCodium.

The standards are imported from the standards repo (`claude_standards`,
checked out beside this repo). Change them there, not here (ask the author
first).

@../claude_standards/coding-standards/CLAUDE.md
@../claude_standards/coding-standards/code-style.md
@../claude_standards/coding-standards/javascript.md
@../claude_standards/coding-standards/python.md
@../claude_standards/coding-standards/glorp.md
@../claude_standards/documentation/tone.md

## Libraries

The author agreed to `vscode-languageclient` and, to build the package only,
`@vscode/vsce`, for this repository.

## Documentation

The documentation site (`docs/` and `mkdocs.yaml`) is the full documentation.
`README.md` is what the editor shows on the extension's page: keep it short.
When you change what the extension does, change its page in the same commit.

## Before committing

Run `test/run_in_editor.py` in both editors, with `--glorp` when the grammar
changed (see the "Change the extension" page).

## Glorp's rules

No game data: tests and examples use made-up code. See "The legal line" in
glorp's `docs/design.md`.
