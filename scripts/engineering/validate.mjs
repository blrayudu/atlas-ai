import { mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";

const checks = [
  { name: "lint", command: "npm", args: ["run", "lint"] },
  { name: "build", command: "npm", args: ["run", "build"] },
  { name: "launch-readiness", command: "npm", args: ["run", "validate:launch"] },
];

const startedAt = new Date().toISOString();
const results = [];

function runCheck(check) {
  return new Promise((resolve) => {
    const child = spawn(check.command, check.args, {
      cwd: process.cwd(),
      shell: process.platform === "win32",
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
      process.stdout.write(chunk);
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      process.stderr.write(chunk);
    });

    child.on("error", (error) => {
      resolve({
        name: check.name,
        command: `${check.command} ${check.args.join(" ")}`,
        status: "FAILED",
        exitCode: null,
        stdout,
        stderr: `${stderr}${error.message}`,
      });
    });

    child.on("close", (exitCode) => {
      resolve({
        name: check.name,
        command: `${check.command} ${check.args.join(" ")}`,
        status: exitCode === 0 ? "PASSED" : "FAILED",
        exitCode,
        stdout,
        stderr,
      });
    });
  });
}

for (const check of checks) {
  const result = await runCheck(check);
  results.push(result);
  if (result.status === "FAILED") break;
}

const failed = results.find((result) => result.status === "FAILED");
const report = {
  version: 1,
  status: failed ? "FAILED" : "PASSED",
  startedAt,
  completedAt: new Date().toISOString(),
  checks: results,
  repair: {
    required: Boolean(failed),
    maxAttempts: 3,
    reason: failed ? `${failed.name} failed with exit code ${failed.exitCode}` : null,
  },
};

await mkdir(".atlas", { recursive: true });
await writeFile(".atlas/engineering-validation.json", `${JSON.stringify(report, null, 2)}\n`);

if (failed) {
  process.exitCode = 1;
}
