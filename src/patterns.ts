export interface Pattern {
  name: string;
  regex: RegExp;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  description: string;
}

export const PATTERNS: Pattern[] = [
  // CRITICAL
  {
    name: "AWS Access Key ID",
    regex: /(?:A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|APKA|ASIA)[A-Z0-9]{16}/g,
    severity: "CRITICAL",
    description: "AWS access key ID",
  },
  {
    name: "AWS Secret Access Key",
    regex: /(?:aws)(?:.{0,20})?['"\s]([0-9a-zA-Z/+]{40})/gi,
    severity: "CRITICAL",
    description: "AWS secret access key",
  },
  {
    name: "GCP Service Account",
    regex: /"type"\s*:\s*"service_account"/g,
    severity: "CRITICAL",
    description: "GCP service account JSON",
  },
  {
    name: "RSA Private Key",
    regex: /-----BEGIN RSA PRIVATE KEY-----/g,
    severity: "CRITICAL",
    description: "RSA private key (PKCS#1)",
  },
  {
    name: "EC Private Key",
    regex: /-----BEGIN EC PRIVATE KEY-----/g,
    severity: "CRITICAL",
    description: "EC private key",
  },
  {
    name: "PGP Private Key",
    regex: /-----BEGIN PGP PRIVATE KEY BLOCK-----/g,
    severity: "CRITICAL",
    description: "PGP private key block",
  },
  {
    name: "OpenSSH Private Key",
    regex: /-----BEGIN OPENSSH PRIVATE KEY-----/g,
    severity: "CRITICAL",
    description: "OpenSSH private key",
  },
  {
    name: "PKCS8 Private Key",
    regex: /-----BEGIN PRIVATE KEY-----/g,
    severity: "CRITICAL",
    description: "PKCS#8 unencrypted private key",
  },
  {
    name: "Azure Storage Key",
    regex: /DefaultEndpointsProtocol=https;AccountName=[^;]+;AccountKey=[A-Za-z0-9+/]{86}==/g,
    severity: "CRITICAL",
    description: "Azure storage account connection string",
  },
  {
    name: "Age Secret Key",
    regex: /AGE-SECRET-KEY-1[QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L]{58}/g,
    severity: "CRITICAL",
    description: "Age encryption secret key",
  },

  // HIGH
  {
    name: "GitHub Personal Token",
    regex: /ghp_[0-9a-zA-Z]{36}/g,
    severity: "HIGH",
    description: "GitHub personal access token",
  },
  {
    name: "GitHub OAuth Token",
    regex: /gho_[0-9a-zA-Z]{36}/g,
    severity: "HIGH",
    description: "GitHub OAuth token",
  },
  {
    name: "GitHub App Token",
    regex: /(?:ghu|ghs)_[0-9a-zA-Z]{36}/g,
    severity: "HIGH",
    description: "GitHub app/server token",
  },
  {
    name: "GitLab Personal Token",
    regex: /glpat-[A-Za-z0-9\-_]{20}/g,
    severity: "HIGH",
    description: "GitLab personal access token",
  },
  {
    name: "Stripe Live Secret Key",
    regex: /sk_live_[0-9a-zA-Z]{24,}/g,
    severity: "HIGH",
    description: "Stripe live secret key",
  },
  {
    name: "Stripe Live Publishable",
    regex: /pk_live_[0-9a-zA-Z]{24,}/g,
    severity: "HIGH",
    description: "Stripe live publishable key",
  },
  {
    name: "Twilio Account SID",
    regex: /\bAC[0-9a-fA-F]{32}\b/g,
    severity: "HIGH",
    description: "Twilio account SID",
  },
  {
    name: "SendGrid API Key",
    regex: /SG\.[0-9a-zA-Z\-_]{22}\.[0-9a-zA-Z\-_]{43}/g,
    severity: "HIGH",
    description: "SendGrid API key",
  },
  {
    name: "Slack Bot Token",
    regex: /xoxb-[0-9]{10,13}-[0-9]{10,13}-[a-zA-Z0-9]{24}/g,
    severity: "HIGH",
    description: "Slack bot token",
  },
  {
    name: "Slack Webhook",
    regex: /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[a-zA-Z0-9]+/g,
    severity: "HIGH",
    description: "Slack incoming webhook URL",
  },
  {
    name: "Anthropic API Key",
    regex: /sk-ant-[0-9a-zA-Z\-]{40,}/g,
    severity: "HIGH",
    description: "Anthropic API key",
  },
  {
    name: "OpenAI API Key",
    regex: /sk-[0-9a-zA-Z]{48}/g,
    severity: "HIGH",
    description: "OpenAI legacy API key",
  },
  {
    name: "OpenAI Project Key",
    regex: /sk-proj-[A-Za-z0-9\-_]{100,}/g,
    severity: "HIGH",
    description: "OpenAI project-scoped API key",
  },
  {
    name: "HuggingFace Token",
    regex: /hf_[a-zA-Z0-9]{34,}/g,
    severity: "HIGH",
    description: "HuggingFace API token",
  },
  {
    name: "Telegram Bot Token",
    regex: /\d{8,10}:[A-Za-z0-9_-]{35}/g,
    severity: "HIGH",
    description: "Telegram bot token",
  },
  {
    name: "Discord Bot Token",
    regex: /[MN][A-Za-z0-9]{23}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27}/g,
    severity: "HIGH",
    description: "Discord bot token",
  },
  {
    name: "Discord Webhook",
    regex: /https:\/\/discord(?:app)?\.com\/api\/webhooks\/[0-9]{17,20}\/[A-Za-z0-9._-]{60,}/g,
    severity: "HIGH",
    description: "Discord webhook URL",
  },
  {
    name: "NPM Access Token",
    regex: /npm_[A-Za-z0-9]{36}/g,
    severity: "HIGH",
    description: "NPM access token",
  },
  {
    name: "PyPI API Token",
    regex: /pypi-[A-Za-z0-9_\-]{97,}/g,
    severity: "HIGH",
    description: "PyPI API token",
  },
  {
    name: "Shopify Access Token",
    regex: /shpat_[a-fA-F0-9]{32}/g,
    severity: "HIGH",
    description: "Shopify private access token",
  },
  {
    name: "DigitalOcean Token",
    regex: /dop_v1_[a-f0-9]{64}/g,
    severity: "HIGH",
    description: "DigitalOcean personal access token",
  },
  {
    name: "Vercel Token",
    regex: /vercel_[A-Za-z0-9]{24,}/g,
    severity: "HIGH",
    description: "Vercel access token",
  },
  {
    name: "Supabase API Key",
    regex: /sbp_[a-f0-9]{40}/g,
    severity: "HIGH",
    description: "Supabase project API key",
  },
  {
    name: "PlanetScale Token",
    regex: /pscale_tkn_[A-Za-z0-9_-]{32,}/g,
    severity: "HIGH",
    description: "PlanetScale database token",
  },
  {
    name: "Grafana Service Token",
    regex: /glsa_[A-Za-z0-9]{32}_[A-Fa-f0-9]{8}/g,
    severity: "HIGH",
    description: "Grafana service account token",
  },
  {
    name: "Sentry Auth Token",
    regex: /sntrys_[A-Za-z0-9]{38,}/g,
    severity: "HIGH",
    description: "Sentry auth token",
  },
  {
    name: "Doppler Token",
    regex: /dp\.st\.[A-Za-z0-9_-]{40,}/g,
    severity: "HIGH",
    description: "Doppler service token",
  },
  {
    name: "Mailgun API Key",
    regex: /key-[0-9a-zA-Z]{32}/g,
    severity: "HIGH",
    description: "Mailgun API key",
  },
  {
    name: "Postman API Key",
    regex: /PMAK-[A-Za-z0-9]{24}-[A-Za-z0-9]{34}/g,
    severity: "HIGH",
    description: "Postman API key",
  },
  {
    name: "Replicate API Token",
    regex: /r8_[A-Za-z0-9]{40}/g,
    severity: "HIGH",
    description: "Replicate API token",
  },
  {
    name: "Linear API Key",
    regex: /lin_api_[A-Za-z0-9]{40}/g,
    severity: "HIGH",
    description: "Linear API key",
  },
  {
    name: "Vault Service Token",
    regex: /hvs\.[A-Za-z0-9_-]{90,}/g,
    severity: "HIGH",
    description: "HashiCorp Vault service token",
  },
  {
    name: "Flutterwave Secret Key",
    regex: /FLWSECK-[a-f0-9]{32}-X/g,
    severity: "HIGH",
    description: "Flutterwave secret key",
  },
  {
    name: "Infisical Token",
    regex: /st\.[a-f0-9]{8}\.[a-f0-9]{32}\.[a-f0-9]{16}/g,
    severity: "HIGH",
    description: "Infisical service token",
  },

  // MEDIUM
  {
    name: "Generic API Key",
    regex: /(?:api_key|apikey|api-key)\s*[=:]\s*['"]?([0-9a-zA-Z\-_]{16,})['"]?/gi,
    severity: "MEDIUM",
    description: "Generic API key assignment",
  },
  {
    name: "Generic Secret",
    regex: /(?:secret|secret_key|client_secret)\s*[=:]\s*['"]?([0-9a-zA-Z\-_]{16,})['"]?/gi,
    severity: "MEDIUM",
    description: "Generic secret assignment",
  },
  {
    name: "Generic Password",
    regex: /(?:password|passwd|pwd)\s*[=:]\s*['"]([^'"]{8,})['"]/gi,
    severity: "MEDIUM",
    description: "Hardcoded password",
  },
  {
    name: "JWT Token",
    regex: /eyJ[a-zA-Z0-9\-_]+\.eyJ[a-zA-Z0-9\-_]+\.[a-zA-Z0-9\-_]+/g,
    severity: "MEDIUM",
    description: "JWT token",
  },
  {
    name: "Database URL",
    regex: /(?:mongodb|postgres|mysql|redis|amqp|elasticsearch):\/\/[^\s'"]+:[^\s'"@]+@/gi,
    severity: "MEDIUM",
    description: "Database/broker URL with credentials",
  },
  {
    name: "Google API Key",
    regex: /AIza[0-9A-Za-z\-_]{35}/g,
    severity: "MEDIUM",
    description: "Google API key",
  },
  {
    name: "Stripe Test Key",
    regex: /sk_test_[0-9a-zA-Z]{24,}/g,
    severity: "MEDIUM",
    description: "Stripe test secret key",
  },
];
