import * as vscode from 'vscode';
import { startBridgeServer, BridgeServerHandle } from './bridge/server';

let bridge: BridgeServerHandle | null = null;

export function activate(context: vscode.ExtensionContext): void {
  console.log('CodingBot Bridge extension activated');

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
        bridge = await startBridgeServer();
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
}

export async function deactivate(): Promise<void> {
  if (bridge) {
    await bridge.close();
    bridge = null;
  }
}