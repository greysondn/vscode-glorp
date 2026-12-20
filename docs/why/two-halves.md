---
description: Why coloring and error marks are done separately.
---

# A grammar and a server

VS Code colors text from a TextMate grammar, a list of patterns. A language server can add to that but does not replace it. So the extension has a grammar, which needs no Python and works at once, and it starts a server, which needs Python and knows what Glorp knows.

The grammar is one more description of Glorp's words, beside Glorp's lexer, the Pygments lexer and the tree-sitter grammar. It cannot call Glorp, so it is tested against it.

The extension holds as little code as it can. Checking belongs in [the server](https://greysondn.github.io/glorp-language-server/), where any editor can use it.

## Two editors

VSCodium is built from the same source as VS Code, but installs from a different registry and lacks Microsoft's own extensions. This extension depends on no other extension, and its tests run in both.
