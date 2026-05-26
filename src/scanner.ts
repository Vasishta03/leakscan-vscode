import * as vscode from "vscode";
import { PATTERNS, Pattern } from "./patterns";

const ALLOWLIST_RE = /#\s*(?:nosec|gitleaks:allow|secretscanner:allow)\b/i;

export interface Finding {
  range: vscode.Range;
  pattern: Pattern;
  matchedValue: string;
}

const SEVERITY_ORDER: Record<string, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function scanDocument(
  document: vscode.TextDocument,
  severityThreshold: string
): Finding[] {
  const findings: Finding[] = [];
  const threshold = SEVERITY_ORDER[severityThreshold] ?? 3;

  for (let lineIndex = 0; lineIndex < document.lineCount; lineIndex++) {
    const line = document.lineAt(lineIndex);
    const text = line.text;

    if (ALLOWLIST_RE.test(text)) {
      continue;
    }

    for (const pattern of PATTERNS) {
      if (SEVERITY_ORDER[pattern.severity] > threshold) {
        continue;
      }

      pattern.regex.lastIndex = 0;

      let match: RegExpExecArray | null;
      while ((match = pattern.regex.exec(text)) !== null) {
        const startPos = new vscode.Position(lineIndex, match.index);
        const endPos = new vscode.Position(
          lineIndex,
          match.index + match[0].length
        );

        findings.push({
          range: new vscode.Range(startPos, endPos),
          pattern,
          matchedValue: match[0].substring(0, 40),
        });

        if (match[0].length === 0) {
          pattern.regex.lastIndex++;
        }
      }
    }
  }

  return findings;
}
