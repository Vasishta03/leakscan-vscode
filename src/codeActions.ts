import * as vscode from "vscode";
import * as path from "path";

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

      // Action 2: Suppress with nosec comment
      const suppress = new vscode.CodeAction(
        "Suppress this finding (add # nosec)",
        vscode.CodeActionKind.QuickFix
      );
      suppress.edit = new vscode.WorkspaceEdit();
      const line = document.lineAt(diagnostic.range.start.line);
      const lineEnd = new vscode.Position(
        diagnostic.range.start.line,
        line.text.length
      );
      suppress.edit.insert(document.uri, lineEnd, "  # nosec");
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
        arguments: [diagnostic.code as string],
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
      (secretType: string) => {
        const guides: Record<string, string> = {
          "GitHub Personal Token":
            "https://github.com/settings/tokens",
          "GitHub OAuth Token":
            "https://github.com/settings/developers",
          "AWS Access Key ID":
            "https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html#Using_RotateAccessKey",
          "OpenAI API Key":
            "https://platform.openai.com/api-keys",
          "Anthropic API Key":
            "https://console.anthropic.com/settings/keys",
          "Stripe Live Secret Key":
            "https://dashboard.stripe.com/apikeys",
          "SendGrid API Key":
            "https://app.sendgrid.com/settings/api_keys",
          "Slack Bot Token":
            "https://api.slack.com/apps",
          "Vercel Token":
            "https://vercel.com/account/tokens",
          "Supabase API Key":
            "https://supabase.com/dashboard/project/_/settings/api",
          "HuggingFace Token":
            "https://huggingface.co/settings/tokens",
          "NPM Access Token":
            "https://www.npmjs.com/settings/~/tokens",
          "GitLab Personal Token":
            "https://gitlab.com/-/user_settings/personal_access_tokens",
          "Telegram Bot Token":
            "https://core.telegram.org/bots#how-do-i-create-a-bot",
          "Google API Key":
            "https://console.cloud.google.com/apis/credentials",
          "DigitalOcean Token":
            "https://cloud.digitalocean.com/account/api/tokens",
          "Sentry Auth Token":
            "https://sentry.io/settings/account/api/auth-tokens/",
        };

        const url =
          guides[secretType] ||
          "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository";

        vscode.env.openExternal(vscode.Uri.parse(url));
      }
    )
  );
}
