const vscode = require('vscode');

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
  const disposable = vscode.commands.registerCommand('clien.openInNewTab', async function () {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showInformationMessage('No active editor to open.');
      return;
    }

    const doc = editor.document;
    const text = doc.getText();
    const language = doc.languageId;

    try {
      const newDoc = await vscode.workspace.openTextDocument({ content: text, language });
      await vscode.window.showTextDocument(newDoc, { preview: false });
    } catch (err) {
      vscode.window.showErrorMessage('Failed to open new tab: ' + (err && err.message ? err.message : String(err)));
    }
  });

  context.subscriptions.push(disposable);
}

function deactivate() {}

module.exports = { activate, deactivate };
