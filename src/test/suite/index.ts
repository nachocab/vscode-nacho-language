import * as assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as vscode from "vscode";

export async function run(): Promise<void> {
  const extension = vscode.extensions.getExtension("nachocab.nacho");
  assert.ok(extension, "VS Code should load the Nacho extension");
  await extension.activate();

  const directory = await mkdtemp(join(tmpdir(), "nacho-fixture-"));
  try {
    const uri = vscode.Uri.file(join(directory, "notes.txt"));
    await writeFile(
      uri.fsPath,
      "## Parent\n  paragraph\n### Child\n  detail\n#### Grandchild\n  example"
    );
    const document = await vscode.workspace.openTextDocument(uri);
    assert.equal(document.languageId, "nacho");

    const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
      "vscode.executeDocumentSymbolProvider",
      uri
    );
    assert.ok(symbols, "Nacho should provide document symbols");
    assert.equal(symbols.length, 1);
    const [parent] = symbols;
    assert.equal(parent.name, "Parent");
    assert.equal(parent.kind, vscode.SymbolKind.Event);
    assert.ok(parent.range.isEqual(new vscode.Range(0, 0, 5, 9)));
    assert.equal(parent.children.length, 1);
    const [child] = parent.children;
    assert.equal(child.name, "Child");
    assert.equal(child.kind, vscode.SymbolKind.Field);
    assert.ok(child.range.isEqual(new vscode.Range(2, 0, 5, 9)));
    assert.equal(child.children.length, 1);
    const [grandchild] = child.children;
    assert.equal(grandchild.name, "Grandchild");
    assert.equal(grandchild.kind, vscode.SymbolKind.Constructor);
    assert.ok(grandchild.range.isEqual(new vscode.Range(4, 0, 5, 15)));

    const folds = await vscode.commands.executeCommand<vscode.FoldingRange[]>(
      "vscode.executeFoldingRangeProvider",
      uri
    );
    assert.ok(folds, "Nacho should provide folding ranges");
    assert.deepEqual(
      folds.map(({ start, end }) => [start, end]),
      [[0, 5], [2, 5], [4, 5]]
    );
    console.log("Nacho document symbols and folding passed");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
