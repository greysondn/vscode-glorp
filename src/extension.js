/**
 * The Glorp extension. Coloring needs no code: the grammar does it. What is
 * here starts the language server, which marks mistakes.
 */

"use strict";

const vscode = require("vscode");
const languageClient = require("vscode-languageclient/node");

/** The running client, or null when there is none. */
let client = null;

/**
 * The last start or stop asked for, so that each waits for the one before.
 */
let pending = Promise.resolve();

/** Where the client and the server's own complaints are written. */
let output = null;

/**
 * Start the language server, if the settings want one.
 */
async function start() {
    const settings = vscode.workspace.getConfiguration("glorp.languageServer");

    if (settings.get("enabled")) {
        const command = settings.get("command");
        const starting = new languageClient.LanguageClient(
            "glorp",
            "Glorp",
            {
                command: command,
                transport: languageClient.TransportKind.stdio
            },
            {
                documentSelector: [{ language: "glorp" }],
                outputChannel: output
            }
        );

        try {
            await starting.start();
            client = starting;
        } catch (error) {
            // Coloring carries on without it, so this is only a warning.
            output.error(`Could not start ${command}: ${error}`);
            vscode.window.showWarningMessage(
                `Glorp could not start its language server (${command}). ` +
                "Coloring still works. To have mistakes marked, set " +
                "glorp.languageServer.command to the full path of " +
                "glorp-language-server."
            );
        }
    }
}

/**
 * Stop the language server, if one is running.
 */
async function stop() {
    if (client !== null) {
        const stopping = client;
        client = null;
        await stopping.stop();
    }
}

/**
 * Stop the server and start it again with the settings as they now are.
 *
 * @returns {Promise<void>} settles when that is done
 */
function restart() {
    pending = pending.then(stop).then(start).catch((error) => {
        output.error(`Restarting failed: ${error}`);
    });

    return pending;
}

/**
 * Called by the editor when a Glorp file is first opened.
 *
 * @param {vscode.ExtensionContext} context what the editor gives an extension
 * @returns {Promise<void>} settles when the server has started, or cannot
 */
function activate(context) {
    output = vscode.window.createOutputChannel("Glorp", { log: true });

    context.subscriptions.push(
        output,
        vscode.commands.registerCommand(
            "glorp.restartLanguageServer",
            restart
        ),
        vscode.workspace.onDidChangeConfiguration((event) => {
            if (event.affectsConfiguration("glorp.languageServer")) {
                restart();
            }
        }),
        vscode.workspace.onDidGrantWorkspaceTrust(restart)
    );

    return restart();
}

/**
 * Called by the editor as it shuts the extension down.
 *
 * @returns {Promise<void>} settles when the server has stopped
 */
function deactivate() {
    pending = pending.then(stop);

    return pending;
}

module.exports = { activate, deactivate };
