import { execFileSync } from "node:child_process";
import { access, readFile } from "node:fs/promises";

const requiredFiles = [
  "package.json",
  ".env.example",
  ".github/workflows/ci.yml",
  ".github/workflows/engineering-validation.yml",
  "app/api/health/route.ts",
  "app/api/billing/summary/route.ts",
  "lib/auth/tenant.ts",
];

const requiredEnvKeys = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "GEMINI_API_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "STRIPE_PRO_PRICE_ID",
  "STRIPE_BUSINESS_PRICE_ID",
  "NEXT_PUBLIC_APP_URL",
];

const failures = [];

for (const file of requiredFiles) {
  try {
    await access(file);
  } catch {
    failures.push(`Missing required launch file: ${file}`);
  }
}

const envExample = await readFile(".env.example", "utf8");
for (const key of requiredEnvKeys) {
  if (!new RegExp(`^${key}=`, "m").test(envExample)) {
    failures.push(`Missing required environment key in .env.example: ${key}`);
  }
}

try {
  const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" });
  const forbidden = tracked
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((file) => /^\.env(?:\.|$)/.test(file) && file !== ".env.example");

  if (forbidden.length > 0) {
    failures.push(`Tracked secret environment file(s): ${forbidden.join(", ")}`);
  }
} catch (error) {
  failures.push(`Unable to inspect tracked files: ${error instanceof Error ? error.message : String(error)}`);
}

if (failures.length > 0) {
  console.error("Launch readiness: FAILED");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("Launch readiness: PASSED");
  console.log(`- ${requiredFiles.length} required production surfaces are present`);
  console.log(`- ${requiredEnvKeys.length} required environment keys are documented`);
  console.log("- no tracked secret environment file is present");
}
