import * as vscode from "vscode";
import { PATTERNS, Pattern } from "./patterns";

// Same suppression markers as the leakscan CLI. "leakscan:ignore LS-AWS-001,LS-GH-001" skips only those rules.
const IGNORE_RE =
  /\b(?:nosec|gitleaks:allow|secretscanner:allow)\b|leakscan:ignore(?:[ \t]+(LS-[A-Z0-9-]+(?:[ \t]*,[ \t]*LS-[A-Z0-9-]+)*))?/gi;

const PLACEHOLDER_RE =
  /example|changeme|change_me|placeholder|your[_-]?(?:api|secret|token|key|pass|access)|redacted|dummy|sample|insert[_-]?(?:your|key|token)|replace[_-]?me|\bfake|x{5,}|\*{4,}|\.{4,}|<[^>]{1,40}>|\$\{[^}]*\}|\{\{[^}]*\}\}|process\.env|os\.environ|getenv|:(?:password|passwd|pass|pwd|secret|changeme|bar)@/i;

const DUMMY_VALUES = new Set([
  "password", "passwd", "pass", "pwd", "secret", "postgres", "mysql", "root", "admin", "test", "testing",
  "changeit", "letmein", "default", "guest", "user", "username", "foo", "bar", "foobar", "mypassword",
  "qwerty", "123456", "12345678", "hunter2", "none", "null", "true", "false",
]);

// Generic rules give way when a specific rule matched the same line.
const FALLBACK_IDS = new Set([
  "LS-GEN-001", "LS-GEN-002", "LS-GEN-003", "LS-GEN-004", "LS-GEN-005",
  "LS-IAC-002", "LS-IAC-006", "LS-IAC-007", "LS-DB-001",
]);

const SEVERITY_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

export interface Finding {
  range: vscode.Range;
  pattern: Pattern;
  matchedValue: string;
}

const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const CRC_TABLE = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(s: string): number {
  let c = 0xffffffff;
  for (let i = 0; i < s.length; i++) {
    c = CRC_TABLE[(c ^ s.charCodeAt(i)) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function githubChecksumOk(token: string): boolean {
  const body = token.split("_").slice(1).join("_");
  if (body.length !== 36) {
    return true;
  }
  let n = crc32(body.slice(0, 30));
  let out = "";
  while (n > 0) {
    out = B62[n % 62] + out;
    n = Math.floor(n / 62);
  }
  return out.padStart(6, "0") === body.slice(30);
}

export function luhnOk(value: string): boolean {
  const digits = value.replace(/\D/g, "").split("").map(Number);
  if (digits.length < 13) {
    return false;
  }
  let sum = 0;
  digits.reverse().forEach((d, i) => {
    if (i % 2) {
      d *= 2;
      if (d > 9) {
        d -= 9;
      }
    }
    sum += d;
  });
  return sum % 10 === 0;
}

export function jwtOk(token: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }
  try {
    const header = JSON.parse(Buffer.from(parts[0].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8"));
    return typeof header === "object" && header !== null && "alg" in header;
  } catch {
    return false;
  }
}

export function isPlaceholder(value: string): boolean {
  if (DUMMY_VALUES.has(value.replace(/^['" ]+|['" ]+$/g, "").toLowerCase())) {
    return true;
  }
  if (PLACEHOLDER_RE.test(value)) {
    return true;
  }
  const tail = value.length > 16 ? value.split(/[_\-.]/).pop() || value : value;
  return tail.length >= 12 && new Set(tail).size <= 3;
}

function ignoredRules(text: string): Set<string> | null {
  let result: Set<string> | null = null;
  IGNORE_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = IGNORE_RE.exec(text)) !== null) {
    if (!m[1]) {
      return new Set();
    }
    result = result || new Set();
    m[1].split(",").forEach((id) => result!.add(id.trim().toUpperCase()));
  }
  return result;
}

export function scanText(
  lines: string[],
  filePath: string,
  severityThreshold: string,
  toRange: (line: number, start: number, end: number) => vscode.Range
): Finding[] {
  const findings: Finding[] = [];
  const threshold = SEVERITY_ORDER[severityThreshold] ?? 3;
  const normalized = filePath.replace(/\\/g, "/");
  const active = PATTERNS.filter(
    (p) => SEVERITY_ORDER[p.severity] <= threshold && (!p.path || p.path.test(normalized))
  );

  lines.forEach((text, lineIndex) => {
    const skip = ignoredRules(text);
    if (skip && skip.size === 0) {
      return;
    }
    const lineFindings: Finding[] = [];
    for (const pattern of active) {
      if (skip && skip.has(pattern.id)) {
        continue;
      }
      pattern.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.regex.exec(text)) !== null) {
        if (match[0].length === 0) {
          pattern.regex.lastIndex++;
          continue;
        }
        const secret = match.slice(1).find((g) => g) || match[0];
        const strictFail =
          (pattern.id.startsWith("LS-GH-00") && ["LS-GH-001", "LS-GH-002", "LS-GH-003"].includes(pattern.id) &&
            !githubChecksumOk(secret)) ||
          (pattern.id === "LS-PII-001" && !luhnOk(secret)) ||
          (pattern.id === "LS-JWT-001" && !jwtOk(secret));
        if (strictFail || (!pattern.id.startsWith("LS-KEY-") && isPlaceholder(secret))) {
          continue;
        }
        lineFindings.push({
          range: toRange(lineIndex, match.index, match.index + match[0].length),
          pattern,
          matchedValue: match[0].substring(0, 40),
        });
      }
    }
    const hasSpecific = lineFindings.some((f) => !FALLBACK_IDS.has(f.pattern.id));
    findings.push(...(hasSpecific ? lineFindings.filter((f) => !FALLBACK_IDS.has(f.pattern.id)) : lineFindings));
  });
  return findings;
}

export function scanDocument(document: vscode.TextDocument, severityThreshold: string): Finding[] {
  const lines: string[] = [];
  for (let i = 0; i < document.lineCount; i++) {
    lines.push(document.lineAt(i).text);
  }
  return scanText(
    lines,
    vscode.workspace.asRelativePath(document.uri, false),
    severityThreshold,
    (line, start, end) => new vscode.Range(line, start, line, end)
  );
}
