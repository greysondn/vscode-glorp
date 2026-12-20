---
description: Settings, commands and grammar scopes.
---

# Reference

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `glorp.languageServer.enabled` | `true` | Start the language server. |
| `glorp.languageServer.command` | `glorp-language-server` | The command, or its full path. |

A workspace you have not trusted cannot set the command, so opening someone's folder does not run their program.

## Command

| Command | What it does |
| --- | --- |
| Glorp: Restart Language Server | Stops the server and starts it again. |

## Scopes

The language is `glorp`, the file extension `.glorp` and the grammar's scope `source.glorp`. Colors are your theme's.

| Glorp | Scope |
| --- | --- |
| `# comment` | `comment.line.number-sign` |
| `"""doc comment"""` | `comment.block.documentation` |
| `"string"` | `string.quoted.double` |
| numbers | `constant.numeric` |
| `def`, `class` | `storage.type` |
| `if`, `while`, `goto` and the other flow words | `keyword.control` |
| a function's name, and a call | `entity.name.function` |
| a capitalised name | `entity.name.type` |
| a name all in capitals | `constant.other` |
| built-in types, such as `UInt8` | `support.type` |
| the mnemonic in `asm.lda` | `support.function.instruction` |
| the register in `reg.a` | `variable.other.register` |
| reserved words and operators Glorp does not have | `invalid.illegal` |
