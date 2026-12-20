/**
 * The tests that run inside the editor. test/run_in_editor.py starts them,
 * and says in environment variables what to do.
 */

"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

/** How long to wait, in milliseconds, for the server to say something. */
const PATIENCE = 30000;

/** A text with something of most kinds in it. */
const SAMPLE = [
    "\"\"\"",
    "Made up.",
    "\"\"\"",
    "def wait(frames:UInt8):",
    "    asm.lda(TICK)  # nothing real",
    "    frames = 0x10 - frames",
    ""
].join("\n");

/** Each text of the sample that must have a scope, and the scope. */
const EXPECTED = [
    ["Made up.", "comment.block.documentation"],
    ["def", "storage.type.function"],
    ["wait", "entity.name.function"],
    ["UInt8", "support.type"],
    ["lda", "support.function.instruction"],
    ["TICK", "constant.other"],
    ["# nothing real", "comment.line"],
    ["0x10", "constant.numeric.hex"],
    ["-", "keyword.operator"]
];

/**
 * Ask the editor how it colors a file.
 *
 * @param {string} file the file
 * @returns {Promise<object[]>} each token's text "c" and scopes "t"
 */
async function tokens(file) {
    return vscode.commands.executeCommand(
        "_workbench.captureSyntaxTokens",
        vscode.Uri.file(file)
    );
}

/**
 * Wait until the diagnostics of a document are as wanted.
 *
 * @param {vscode.Uri} uri the document
 * @param {function} wanted says whether a list of diagnostics will do
 * @returns {Promise<vscode.Diagnostic[]>} the list that would
 */
async function diagnostics(uri, wanted) {
    const deadline = Date.now() + PATIENCE;
    let found = vscode.languages.getDiagnostics(uri);

    while (!wanted(found)) {
        assert(Date.now() < deadline, "The server said nothing in time.");
        await new Promise((resolve) => setTimeout(resolve, 100));
        found = vscode.languages.getDiagnostics(uri);
    }

    return found;
}

/**
 * The grammar gives each kind of word its scope.
 */
async function testColoring() {
    const file = path.join(process.env.GLORP_WORK, "sample.glorp");
    fs.writeFileSync(file, SAMPLE);
    const found = await tokens(file);

    for (const [text, scope] of EXPECTED) {
        const match = found.find((token) => token.c.trim() === text);
        assert(match, `No token ${text}`);
        assert(match.t.includes(scope), `${text} is ${match.t}`);
    }
}

/**
 * Enter indents after a colon and comes back out after return.
 */
async function testIndenting() {
    const document = await vscode.workspace.openTextDocument({
        language: "glorp",
        content: ""
    });
    const editor = await vscode.window.showTextDocument(document);

    for (const text of ["def f():", "\n", "return", "\n", "x"]) {
        await vscode.commands.executeCommand("type", { text: text });
    }

    assert.strictEqual(
        editor.document.getText().replace(/\r\n/g, "\n"),
        "def f():\n    return\nx"
    );
    await vscode.commands.executeCommand(
        "workbench.action.revertAndCloseActiveEditor"
    );
}

/**
 * A mistake is marked, and the mark goes when it is mended.
 */
async function testMarking() {
    const file = path.join(process.env.GLORP_WORK, "wrong.glorp");
    fs.writeFileSync(file, "def f():\n    $\n");
    const document = await vscode.workspace.openTextDocument(file);
    await vscode.window.showTextDocument(document);
    assert.strictEqual(document.languageId, "glorp");

    const marked = await diagnostics(
        document.uri,
        (found) => found.length > 0
    );
    assert.strictEqual(marked[0].source, "glorp-language-server");
    assert.strictEqual(marked[0].range.start.line, 1);
    assert.strictEqual(marked[0].range.start.character, 4);

    const edit = new vscode.WorkspaceEdit();
    edit.replace(document.uri, new vscode.Range(1, 4, 1, 5), "pass");
    await vscode.workspace.applyEdit(edit);
    await diagnostics(document.uri, (found) => found.length === 0);

    // The server comes back when asked to, and marks again.
    await vscode.commands.executeCommand("glorp.restartLanguageServer");
    const spoil = new vscode.WorkspaceEdit();
    spoil.replace(document.uri, new vscode.Range(1, 4, 1, 8), "$");
    assert(await vscode.workspace.applyEdit(spoil), "The edit was refused.");
    await diagnostics(document.uri, (found) => found.length === 1);
    await vscode.commands.executeCommand("workbench.action.files.revert");
}

/**
 * Write how every file in a folder is colored, for comparing with glorp.
 */
async function dump() {
    const folder = process.env.GLORP_DUMP;
    const found = {};

    for (const name of fs.readdirSync(folder)) {
        found[name] = await tokens(path.join(folder, name));
    }

    fs.writeFileSync(
        path.join(process.env.GLORP_WORK, "tokens.json"),
        JSON.stringify(found)
    );
}

/**
 * Called by the editor. Failing is by throwing.
 */
async function run() {
    const results = path.join(process.env.GLORP_WORK, "results.txt");
    const tests = [testColoring, testIndenting, testMarking];

    if (process.env.GLORP_DUMP) {
        tests.push(dump);
    }

    // The editor's own output is noisy, so what happened goes in a file.
    for (const test of tests) {
        try {
            await test();
            fs.appendFileSync(results, `ok ${test.name}\n`);
        } catch (error) {
            fs.appendFileSync(results, `FAIL ${test.name}: ${error.stack}\n`);
            throw error;
        }
    }
}

module.exports = { run };
