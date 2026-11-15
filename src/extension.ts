import * as vscode from "vscode";
import { scanDocument, Finding } from "./scanner";
import {
  LeakScanCodeActionProvider,
  registerCodeActionCommands,
} from "./codeActions";

let diagnosticCollection: vscode.DiagnosticCollection;
let debounceTimer: NodeJS.Timeout | undefined;

const SEVERITY_MAP: Record<string, vscode.DiagnosticSeverity> = {
  CRITICAL: vscode.DiagnosticSeverity.Error,
  HIGH: vscode.DiagnosticSeverity.Error,
  MEDIUM: vscode.DiagnosticSeverity.Warning,
  LOW: vscode.DiagnosticSeverity.Information,
};

export function activate(context: vscode.ExtensionContext) {
  diagnosticCollection =
    vscode.languages.createDiagnosticCollection("leakscan");
  context.subscriptions.push(diagnosticCollection);

  // Register code action provider (quick fixes)
  context.subscriptions.push(
    vscode.languages.registerCodeActionsProvider(
      { scheme: "file" },
      new LeakScanCodeActionProvider(),
      {
        providedCodeActionKinds:
          LeakScanCodeActionProvider.providedCodeActionKinds,
      }
    )
  );

  // Register quick fix commands
  registerCodeActionCommands(context);

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((doc) => {
      if (isEnabled()) {
        runScan(doc);
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (isEnabled() && getConfig().get<boolean>("scanOnSave", true)) {
        runScan(doc);
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (isEnabled() && getConfig().get<boolean>("scanOnType", true)) {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
        }
        debounceTimer = setTimeout(() => {
          runScan(event.document);
        }, 500);
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("leakscan.scanCurrentFile", () => {
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        const findings = runScan(editor.document);
        if (findings.length === 0) {
          vscode.window.showInformationMessage(
            "LeakScan: No secrets found in this file."
          );
        } else {
          vscode.window.showWarningMessage(
            `LeakScan: Found ${findings.length} potential secret(s).`
          );
        }
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("leakscan.scanWorkspace", async () => {
      const files = await vscode.workspace.findFiles(
        "**/*",
        getExcludePattern()
      );

      let totalFindings = 0;
      let filesScanned = 0;

      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: "LeakScan: Scanning workspace...",
          cancellable: true,
        },
        async (progress, token) => {
          for (const file of files) {
            if (token.isCancellationRequested) {
              break;
            }

            try {
              const doc = await vscode.workspace.openTextDocument(file);
              const findings = runScan(doc);
              totalFindings += findings.length;
              filesScanned++;

              progress.report({
                increment: (1 / files.length) * 100,
                message: `${filesScanned}/${files.length} files`,
              });
            } catch {
              // Skip files that can't be opened
            }
          }
        }
      );

      if (totalFindings === 0) {
        vscode.window.showInformationMessage(
          `LeakScan: No secrets found. Scanned ${filesScanned} files.`
        );
      } else {
        vscode.window.showWarningMessage(
          `LeakScan: Found ${totalFindings} potential secret(s) across ${filesScanned} files. Check the Problems panel.`
        );
      }
    })
  );

  vscode.workspace.textDocuments.forEach((doc) => {
    if (isEnabled()) {
      runScan(doc);
    }
  });

  context.subscriptions.push(
    vscode.workspace.onDidCloseTextDocument((doc) => {
      diagnosticCollection.delete(doc.uri);
    })
  );
}

function runScan(document: vscode.TextDocument): Finding[] {
  if (document.uri.scheme !== "file") {
    return [];
  }

  const ignorePaths = getConfig().get<string[]>("ignorePaths", []);
  const relativePath = vscode.workspace.asRelativePath(document.uri);
  for (const pattern of ignorePaths) {
    if (matchGlob(relativePath, pattern)) {
      diagnosticCollection.delete(document.uri);
      return [];
    }
  }

  const threshold = getConfig().get<string>("severityThreshold", "LOW");
  const findings = scanDocument(document, threshold);

  const diagnostics: vscode.Diagnostic[] = findings.map((finding) => {
    const diagnostic = new vscode.Diagnostic(
      finding.range,
      `[${finding.pattern.severity}] ${finding.pattern.name}. Blast radius: ${finding.pattern.blastRadius}.`,
      SEVERITY_MAP[finding.pattern.severity] ??
        vscode.DiagnosticSeverity.Warning
    );
    diagnostic.source = "LeakScan";
    diagnostic.code = {
      value: finding.pattern.id,
      target: vscode.Uri.parse(`https://vasishta03.github.io/leakscan/rules/${finding.pattern.id}/`),
    };
    return diagnostic;
  });

  diagnosticCollection.set(document.uri, diagnostics);
  return findings;
}

function isEnabled(): boolean {
  return getConfig().get<boolean>("enabled", true);
}

function getConfig(): vscode.WorkspaceConfiguration {
  return vscode.workspace.getConfiguration("leakscan");
}

function getExcludePattern(): string {
  const ignorePaths = getConfig().get<string[]>("ignorePaths", [
    "**/node_modules/**",
    "**/.git/**",
    "**/dist/**",
    "**/build/**",
  ]);
  return `{${ignorePaths.join(",")}}`;
}

function matchGlob(filepath: string, pattern: string): boolean {
  const regexStr = pattern
    .replace(/\*\*/g, "DOUBLESTAR")
    .replace(/\*/g, "[^/]*")
    .replace(/DOUBLESTAR/g, ".*")
    .replace(/\?/g, "[^/]");
  try {
    return new RegExp(`^${regexStr}$`).test(filepath);
  } catch {
    return false;
  }
}

export function deactivate() {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
  diagnosticCollection.clear();
}
