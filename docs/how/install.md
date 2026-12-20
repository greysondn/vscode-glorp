---
description: Build the package and install it in VS Code or VSCodium.
---

# Install

You need [Node.js](https://nodejs.org/) to build the package. Run these from the repository's folder.

```powershell
npm ci
```

```powershell
npm run package
```

That writes `vscode-glorp-0.0.1.vsix`. Install it in the editor you use.

```powershell
code --install-extension vscode-glorp-0.0.1.vsix
```

```powershell
codium --install-extension vscode-glorp-0.0.1.vsix
```

## Turn on error marks

1. [Install the language server](https://greysondn.github.io/glorp-language-server/latest/how/install/).
2. In the editor's settings, set `glorp.languageServer.command` to the server's full path, such as `.venv\Scripts\glorp-language-server.exe` inside the server's folder.

If the server cannot start, the editor says so once and coloring carries on. The "Glorp" output channel has the reason.
