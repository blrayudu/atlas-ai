import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const repository = process.env.REPOSITORY;
const prNumber = process.env.PR_NUMBER;
const expectedHeadSha = process.env.HEAD_SHA;

if (!repository || !prNumber || !expectedHeadSha) {
  throw new Error("REPOSITORY, PR_NUMBER, and HEAD_SHA are required");
}

const runGh = (args) => {
  const output = execFileSync("gh", args, {
    encoding: "utf8",
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return output.trim();
};

const api = (path, jq) => {
  const args = ["api", path];
  if (jq) args.push("--jq", jq);
  return runGh(args);
};

const policy = readFileSync(".github/atlas-autonomy.yml", "utf8");
const readScalar = (key) => {
  const match = policy.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim();
};

const readNestedList = (section, key) => {
  const sectionMatch = policy.match(new RegExp(`^${section}:\\n([\\s\\S]*?)(?=^\\S|$)`, "m"));
  if (!sectionMatch) return [];
  const keyMatch = sectionMatch[1].match(new RegExp(`^  ${key}:\\n((?:    - .+\\n?)*)`, "m"));
  if (!keyMatch) return [];
  return [...keyMatch[1].matchAll(/^    - (.+)$/gm)].map((match) => match[1].trim());
};

const readNestedScalar = (section, key) => {
  const sectionMatch = policy.match(new RegExp(`^${section}:\\n([\\s\\S]*?)(?=^\\S|$)`, "m"));
  if (!sectionMatch) return undefined;
  const match = sectionMatch[1].match(new RegExp(`^  ${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim();
};

const mode = readScalar("mode");
if (mode !== "autonomous") {
  throw new Error(`Autonomous mode is not enabled (mode=${mode ?? "missing"})`);
}

const requiredChecks = readNestedList("merge", "required_checks");
const blockedFragments = readNestedList("autonomous_gate", "blocked_path_fragments");
const requiredMetadata = readNestedList("required_pr_metadata", "items");
const baseBranch = readNestedScalar("scope", "base_branch") ?? "main";

const pr = JSON.parse(api(`repos/${repository}/pulls/${prNumber}`));
const fail = (message) => {
  throw new Error(message);
};

if (pr.state !== "open") fail(`PR #${prNumber} is not open`);
if (pr.draft) fail(`PR #${prNumber} is still a draft`);
if (pr.base?.ref !== baseBranch) fail(`PR base branch is ${pr.base?.ref ?? "missing"}, expected ${baseBranch}`);
if (pr.head?.sha !== expectedHeadSha) fail(`PR head changed from ${expectedHeadSha} to ${pr.head?.sha ?? "missing"}`);
if (pr.mergeable !== true) fail(`PR #${prNumber} is not currently mergeable`);

const body = pr.body ?? "";
for (const required of requiredMetadata) {
  if (!new RegExp(`^#{1,6}\\s*${required}\\b|\\b${required}\\s*[:：]`, "im").test(body)) {
    fail(`Missing required PR metadata: ${required}`);
  }
}

const files = JSON.parse(api(`repos/${repository}/pulls/${prNumber}/files?per_page=100`));
for (const file of files) {
  for (const fragment of blockedFragments) {
    if (file.filename.includes(fragment)) {
      fail(`Human-gated path detected: ${file.filename} (matched ${fragment})`);
    }
  }
}

const checkRuns = JSON.parse(api(`repos/${repository}/commits/${expectedHeadSha}/check-runs?per_page=100`)).check_runs ?? [];
for (const requiredCheck of requiredChecks) {
  const matching = checkRuns.filter((check) => check.name === requiredCheck);
  if (matching.length === 0) fail(`Required check is missing: ${requiredCheck}`);
  const latest = matching.at(-1);
  if (latest.status !== "completed" || latest.conclusion !== "success") {
    fail(`Required check is not successful: ${requiredCheck} (${latest.status}/${latest.conclusion})`);
  }
}

const strategy = readNestedScalar("merge", "strategy") ?? "squash";
if (strategy !== "squash") fail(`Unsupported autonomous merge strategy: ${strategy}`);

console.log(`Autonomous gate passed for PR #${prNumber} at ${expectedHeadSha}`);
console.log(`Required checks: ${requiredChecks.join(", ")}`);
console.log(`Changed files inspected: ${files.length}`);

runGh([
  "pr",
  "merge",
  String(prNumber),
  "--repo",
  repository,
  "--squash",
  "--delete-branch",
  "--match-head-commit",
  expectedHeadSha,
]);

const mergedPr = JSON.parse(api(`repos/${repository}/pulls/${prNumber}`));
if (mergedPr.merged !== true || !mergedPr.merge_commit_sha) {
  fail(`Merge command returned without a verified merged state for PR #${prNumber}`);
}

const mainRef = JSON.parse(api(`repos/${repository}/git/ref/heads/${baseBranch}`));
if (mainRef.object?.sha !== mergedPr.merge_commit_sha) {
  fail(`Main does not point to verified merge commit ${mergedPr.merge_commit_sha}`);
}

console.log(`Verified merged state: ${mergedPr.merge_commit_sha}`);
console.log(`Verified ${baseBranch} points to the merge commit.`);
