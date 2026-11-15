import * as vscode from "vscode";
import * as path from "path";
import { PATTERNS } from "./patterns";

const HASH_COMMENT = new Set(["python", "shellscript", "yaml", "dockerfile", "ruby", "perl", "r", "toml",
  "properties", "makefile", "powershell", "dotenv", "ini", "elixir", "julia", "coffeescript"]);
const DASH_COMMENT = new Set(["sql", "lua", "haskell"]);

function ruleId(diagnostic: vscode.Diagnostic): string {
  const code = diagnostic.code;
  return typeof code === "object" && code !== null ? String(code.value) : String(code ?? "");
}

function ignoreComment(document: vscode.TextDocument, id: string): string {
  const lang = document.languageId;
  const name = path.basename(document.fileName);
  if (HASH_COMMENT.has(lang) || name.startsWith(".env") || name === "Dockerfile") {
    return `  # leakscan:ignore ${id}`;
  }
  if (DASH_COMMENT.has(lang)) {
    return `  -- leakscan:ignore ${id}`;
  }
  return `  // leakscan:ignore ${id}`;
}

export class LeakScanCodeActionProvider implements vscode.CodeActionProvider {
  public static readonly providedCodeActionKinds = [
    vscode.CodeActionKind.QuickFix,
  ];

  provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range,
    context: vscode.CodeActionContext
  ): vscode.CodeAction[] {
    const actions: vscode.CodeAction[] = [];

    const leakscanDiagnostics = context.diagnostics.filter(
      (d) => d.source === "LeakScan"
    );

    for (const diagnostic of leakscanDiagnostics) {
      // Action 1: Move to .env file
      const moveToEnv = new vscode.CodeAction(
        "Move secret to .env file",
        vscode.CodeActionKind.QuickFix
      );
      moveToEnv.command = {
        command: "leakscan.moveToEnv",
        title: "Move to .env",
        arguments: [document, diagnostic],
      };
      moveToEnv.diagnostics = [diagnostic];
      moveToEnv.isPreferred = true;
      actions.push(moveToEnv);

      // Action 2: Suppress this rule on this line
      const id = ruleId(diagnostic);
      const suppress = new vscode.CodeAction(
        `Ignore ${id} on this line`,
        vscode.CodeActionKind.QuickFix
      );
      suppress.edit = new vscode.WorkspaceEdit();
      const line = document.lineAt(diagnostic.range.start.line);
      const lineEnd = new vscode.Position(
        diagnostic.range.start.line,
        line.text.length
      );
      suppress.edit.insert(document.uri, lineEnd, ignoreComment(document, id));
      suppress.diagnostics = [diagnostic];
      actions.push(suppress);

      // Action 3: Copy secret type for rotation docs
      const rotateInfo = new vscode.CodeAction(
        "How to rotate this secret",
        vscode.CodeActionKind.QuickFix
      );
      rotateInfo.command = {
        command: "leakscan.showRotationGuide",
        title: "Show rotation guide",
        arguments: [ruleId(diagnostic)],
      };
      rotateInfo.diagnostics = [diagnostic];
      actions.push(rotateInfo);
    }

    return actions;
  }
}

export function registerCodeActionCommands(
  context: vscode.ExtensionContext
): void {
  // Command: Move secret to .env
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "leakscan.moveToEnv",
      async (document: vscode.TextDocument, diagnostic: vscode.Diagnostic) => {
        const line = document.lineAt(diagnostic.range.start.line);
        const text = line.text;

        // Try to extract variable name and value
        const assignMatch = text.match(
          /(?:const|let|var|export)?\s*([A-Za-z_][A-Za-z0-9_]*)\s*[=:]\s*['"](.*?)['"]/
        );
        const envMatch = text.match(
          /([A-Za-z_][A-Za-z0-9_]*)\s*[=:]\s*['"](.*?)['"]/
        );

        const match = assignMatch || envMatch;
        if (!match) {
          vscode.window.showWarningMessage(
            "LeakScan: Could not parse variable assignment. Move the secret manually."
          );
          return;
        }

        const varName = match[1].toUpperCase();
        const secretValue = match[2];

        // Find or create .env file
        const workspaceFolder = vscode.workspace.getWorkspaceFolder(
          document.uri
        );
        if (!workspaceFolder) {
          vscode.window.showErrorMessage("LeakScan: No workspace folder found.");
          return;
        }

        const envPath = vscode.Uri.joinPath(workspaceFolder.uri, ".env");
        const gitignorePath = vscode.Uri.joinPath(
          workspaceFolder.uri,
          ".gitignore"
        );

        // Append to .env
        const envLine = `${varName}=${secretValue}\n`;
        try {
          const existing = await vscode.workspace.fs.readFile(envPath);
          const content = Buffer.from(existing).toString("utf-8");
          if (!content.includes(`${varName}=`)) {
            await vscode.workspace.fs.writeFile(
              envPath,
              Buffer.from(content + envLine)
            );
          }
        } catch {
          // .env doesn't exist, create it
          await vscode.workspace.fs.writeFile(envPath, Buffer.from(envLine));
        }

        // Ensure .env is in .gitignore
        try {
          const gitignoreContent = Buffer.from(
            await vscode.workspace.fs.readFile(gitignorePath)
          ).toString("utf-8");
          if (!gitignoreContent.includes(".env")) {
            await vscode.workspace.fs.writeFile(
              gitignorePath,
              Buffer.from(gitignoreContent + "\n.env\n")
            );
          }
        } catch {
          // .gitignore doesn't exist, create it
          await vscode.workspace.fs.writeFile(
            gitignorePath,
            Buffer.from(".env\n")
          );
        }

        // Replace the secret in the source file with env reference
        const edit = new vscode.WorkspaceEdit();
        const ext = path.extname(document.fileName);
        let replacement: string;

        if ([".py"].includes(ext)) {
          replacement = `${match[1]} = os.environ["${varName}"]`;
        } else if ([".js", ".ts", ".mjs", ".cjs"].includes(ext)) {
          replacement = `const ${match[1]} = process.env.${varName};`;
        } else if ([".rb"].includes(ext)) {
          replacement = `${match[1]} = ENV["${varName}"]`;
        } else if ([".go"].includes(ext)) {
          replacement = `${match[1]} := os.Getenv("${varName}")`;
        } else {
          replacement = `${match[1]} = $${varName}  // moved to .env`;
        }

        edit.replace(document.uri, line.range, replacement);
        await vscode.workspace.applyEdit(edit);

        vscode.window.showInformationMessage(
          `LeakScan: Moved ${varName} to .env and added .env to .gitignore.`
        );
      }
    )
  );

  // Command: Show rotation guide
  context.subscriptions.push(
    vscode.commands.registerCommand(
      "leakscan.showRotationGuide",
      (id: string) => {
        const pattern = PATTERNS.find((p) => p.id === id || p.name === id);
        const url =
          pattern?.rotationUrl ||
          "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository";

        vscode.env.openExternal(vscode.Uri.parse(url));
      }
    )
  );
}
