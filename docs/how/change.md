---
description: Where things are, and how to test a change in both editors.
---

# Change the extension

| File | What it does |
| --- | --- |
| `syntaxes/glorp.tmLanguage.json` | The grammar: what gets which color. |
| `language-configuration.json` | Comments, brackets and indenting. |
| `src/extension.js` | Starts the language server. |
| `package.json` | What the extension tells the editor it has. |

To try a change by hand, open this folder in the editor and press F5, or start the editor with `--extensionDevelopmentPath` set to the folder.

## Test

Run `npm ci` once. Then run the tests in each editor, giving the editor's program (not the `code` or `codium` script) and the server's command:

```powershell
python test/run_in_editor.py --editor "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe" --server ..\glorp-language-server\.venv\Scripts\glorp-language-server.exe
```

```powershell
python test/run_in_editor.py --editor C:\path\to\VSCodium.exe --server ..\glorp-language-server\.venv\Scripts\glorp-language-server.exe
```

The editor starts with empty settings of its own, so yours are left alone. A window shows for a few seconds.

## Compare the grammar with Glorp

Add `--glorp ..\glorp`, with a Python that has Glorp's dependencies. Every `.glorp` file in that repository, and every text in its tests that Glorp accepts, is colored by the editor and held against Glorp's lexer. Run it after changing the grammar.
