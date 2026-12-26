import * as vscode from 'vscode';
import { startBridgeServer, BridgeServerHandle } from './bridge/server';

let bridge: BridgeServerHandle | null = null;

export function activate(context: vscode.ExtensionContext): void {
  console.log('CodingBot Bridge extension activated');

  // Development-only tools (HC-022 live check). A packaged install never registers them.
  const isDevelopment = context.extensionMode === vscode.ExtensionMode.Development;
  void vscode.commands.executeCommand('setContext', 'codingbot.devMode', isDevelopment);

  const startCommand = vscode.commands.registerCommand(
    'codingbot.startBridge',
    async () => {
      if (bridge) {
        vscode.window.showWarningMessage(
          `CodingBot Bridge: already running on 127.0.0.1:${bridge.port}`
        );
        return;
      }
      try {
        bridge = await startBridgeServer({
          getWorkspaceFolders: () =>
            (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath),
        });
        vscode.window.showInformationMessage(
          `CodingBot Bridge: listening on 127.0.0.1:${bridge.port} (token length ${bridge.token.length})`
        );
      } catch (err) {
        vscode.window.showErrorMessage(
          `CodingBot Bridge: failed to start — ${(err as Error).message}`
        );
      }
    }
  );

  const stopCommand = vscode.commands.registerCommand(
    'codingbot.stopBridge',
    async () => {
      if (!bridge) {
        vscode.window.showWarningMessage('CodingBot Bridge: not running.');
        return;
      }
      const port = bridge.port;
      await bridge.close();
      bridge = null;
      vscode.window.showInformationMessage(
        `CodingBot Bridge: stopped (was on port ${port}).`
      );
    }
  );

  context.subscriptions.push(startCommand, stopCommand);

  if (isDevelopment) {
    const copyTokenCommand = vscode.commands.registerCommand(
      'codingbot.copyBridgeToken',
      async () => {
        if (!bridge) {
          vscode.window.showWarningMessage('CodingBot Bridge: start the bridge first.');
          return;
        }
        // The token is copied to the clipboard only. It is never shown or logged.
        await vscode.env.clipboard.writeText(bridge.token);
        vscode.window.showInformationMessage(
          'CodingBot Bridge: token copied. It stops working when the bridge stops. Do not share it.'
        );
      }
    );
    context.subscriptions.push(copyTokenCommand);
  }
}

export async function deactivate(): Promise<void> {
  if (bridge) {
    await bridge.close();
    bridge = null;
  }
}