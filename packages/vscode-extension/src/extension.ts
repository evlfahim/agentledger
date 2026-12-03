import * as vscode from 'vscode';
import type { LedgerEntry } from '@agentledger/core';
import { formatCompareDocument, runLabel, runDescription, runTooltip, outcomeIcon } from './format';

type Core = typeof import('@agentledger/core');
let core: Core | null = null;

async function loadCore(): Promise<Core> {
  if (!core) core = await import('@agentledger/core');
  return core;
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const c = await loadCore();
  const provider = new RunsTreeProvider(c);
  const tree = vscode.window.createTreeView('agentledger.runs', { treeDataProvider: provider });
  context.subscriptions.push(tree);

  context.subscriptions.push(
    vscode.commands.registerCommand('agentledger.refresh', () => provider.refresh()),
    vscode.commands.registerCommand('agentledger.compare', async () => {
      const entries = provider.load();
      if (entries.length < 2) {
        vscode.window.showWarningMessage('AgentLedger: need at least 2 runs to compare.');
        return;
      }
      const picks = await vscode.window.showQuickPick(
        entries.map((e) => ({
          label: `${e.id.slice(0, 8)} — ${e.agent} — ${e.outcome}`,
          description: e.prompt.slice(0, 80),
          detail: `${e.timestamp} · $${e.cost_usd.toFixed(4)}`,
          entry: e
        })),
        { canPickMany: true, title: 'Select runs to compare', placeHolder: 'Pick 2+ runs' }
      );
      if (!picks || picks.length < 2) return;
      const result = c.compareEntries(picks.map((p) => p.entry));
      const doc = await vscode.workspace.openTextDocument({ content: formatCompareDocument(result), language: 'markdown' });
      await vscode.window.showTextDocument(doc, { preview: true });
    })
  );

  provider.refresh();
}

export function deactivate(): void {}

class RunsTreeProvider implements vscode.TreeDataProvider<RunItem> {
  private _onDidChange = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChange.event;

  constructor(private readonly core: Core) {}

  refresh(): void {
    this._onDidChange.fire();
  }

  load(): LedgerEntry[] {
    const folder = vscode.workspace.workspaceFolders?.[0];
    const path = this.core.defaultLedgerPath(folder?.uri.fsPath ?? process.cwd());
    try {
      return this.core.readLedger(path);
    } catch (err) {
      vscode.window.showErrorMessage(`AgentLedger: failed to read ledger: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  getTreeItem(item: RunItem): vscode.TreeItem {
    return item;
  }

  getChildren(): RunItem[] {
    return this.load().slice().reverse().map((e) => new RunItem(e));
  }
}

class RunItem extends vscode.TreeItem {
  constructor(public readonly entry: LedgerEntry) {
    super(runLabel(entry), vscode.TreeItemCollapsibleState.None);
    this.tooltip = runTooltip(entry);
    this.description = runDescription(entry);
    this.iconPath = new vscode.ThemeIcon(outcomeIcon(entry));
    this.contextValue = 'agentledger.run';
  }
}
