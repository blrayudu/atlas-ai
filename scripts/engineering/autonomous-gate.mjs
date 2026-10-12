import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const repository = process.env.REPOSITORY;
const prNumber = process.env.PR_NUMBER;
const expectedHeadSha = process.env.HEAD_SHA;

if (!repository || !prNumber || !expectedHeadSha) {
  throw new Error("REPOSITORY, PR_NUMBER, and HEAD_SHA are required");
}

const runGh = (args) => execFileSync("gh", args, {
  encoding: "utf8",
  env: process.env,
  stdio: ["ignore", "pipe", "pipe"],
}).trim();

const api = (path) => JSON.parse(runGh(["api", path]));
const policy = readFileSync(".github/atlas-autonomy.yml", "utf8");

const readScalar = (key) => policy.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1]?.trim();

const readSection = (section) => {
  const match = policy.match(new RegExp(`^${section}:\\n([\\s\\S]*?)(?=^\\S[^\\n]*:\\s*$)`, "m"));
  return match?.[1] ?? "";
};

const readNestedList = (section, key) => {
  const sectionText = readSection(section);
  const match = sectionText.match(new RegExp(`^  ${key}:\\n((?:    - .+\\n?)*)`, "m"));
  return match ? [...match[1].matchAll(/^    - (.+)$/gm)].map((m) => m[1].trim()) : [];
};

const readTopLevelList = (section) => {
  const match = policy.match(new RegExp(`^${section}:\\n((?:  - .+\\n?)*)`, "m"));
  return match ? [...match[1].matchAll(/^  - (.+)$/gm)].map((m) => m[1].trim()) : [];
};

const readNestedScalar = (section, key) => {
  const sectionText = readSection(section);
  return sectionText.match(new RegExp(`^  ${key}:\\s*(.+)$`, "m"))?.[1]?.trim();
};

const fail = (message) => {
  throw new Error(message);
};

if (readScalar("mode") !== "autonomous") fail("Autonomous mode is not enabled");

const requiredChecks = readNestedList("merge", "required_checks");
const blockedFragments = readNestedList("autonomous_gate", "blocked_path_fragments");
const allowedExactPaths = readNestedList("autonomous_gate", "allowed_path_exact");
const requiredMetadata = readTopLevelList("required_pr_metadata");
const baseBranch = readNestedScalar("scope", "base_branch") ?? "main";
const strategy = readNestedScalar("merge", "strategy") ?? "squash";

if (requiredChecks.length === 0) fail("No required CI checks are configured");
if (strategy !== "squash") fail(`Unsupported autonomous merge strategy: ${strategy}`);

const pr = api(`repos/${repository}/pulls/${prNumber}`);
if (pr.state !== "open") fail(`PR #${prNumber} is not open`);
if (pr.draft) fail(`PR #${prNumber} is still a draft`);
if (pr.base?.ref !== baseBranch) fail(`PR base branch is ${pr.base?.ref ?? "missing"}, expected ${baseBranch}`);
if (pr.head?.sha !== expectedHeadSha) fail(`PR head changed from ${expectedHeadSha} to ${pr.head?.sha ?? "missing"}`);
if (pr.mergeable !== true) fail(`PR #${prNumber} is not currently mergeable`);

const body = pr.body ?? "";
for (const required of requiredMetadata) {
  const pattern = required.replaceAll("_", "[ _-]+");
  const marker = new RegExp(`(^|\\n)#{1,6}\\s*${pattern}\\b|(^|\\n)${pattern}\\s*[:：]`, "i");
  if (!marker.test(body)) fail(`Missing required PR metadata: ${required}`);
}

const files = api(`repos/${repository}/pulls/${prNumber}/files?per_page=100`);
for (const file of files) {
  if (allowedExactPaths.includes(file.filename)) continue;
  for (const fragment of blockedFragments) {
    if (file.filename.includes(fragment)) {
      fail(`Human-gated path detected: ${file.filename} (matched ${fragment})`);
    }
  }
}

const checkRuns = api(`repos/${repository}/commits/${expectedHeadSha}/check-runs?per_page=100`).check_runs ?? [];
for (const requiredCheck of requiredChecks) {
  const matches = checkRuns.filter((check) => check.name === requiredCheck);
  if (matches.length === 0) fail(`Required check is missing: ${requiredCheck}`);
  const latest = matches.at(-1);
  if (latest.status !== "completed" || latest.conclusion !== "success") {
    fail(`Required check is not successful: ${requiredCheck} (${latest.status}/${latest.conclusion})`);
  }
}

console.log(`Autonomous gate passed for PR #${prNumber} at ${expectedHeadSha}`);
console.log(`Required checks: ${requiredChecks.join(", ")}`);
console.log(`Changed files inspected: ${files.length}`);

runGh([
  "pr", "merge", String(prNumber),
  "--repo", repository,
  "--squash",
  "--delete-branch",
  "--match-head-commit", expectedHeadSha,
]);

const mergedPr = api(`repos/${repository}/pulls/${prNumber}`);
if (mergedPr.merged !== true || !mergedPr.merge_commit_sha) {
  fail(`Merge command returned without a verified merged state for PR #${prNumber}`);
}

const mainRef = api(`repos/${repository}/git/ref/heads/${baseBranch}`);
if (mainRef.object?.sha !== mergedPr.merge_commit_sha) {
  fail(`Main does not point to verified merge commit ${mergedPr.merge_commit_sha}`);
}

console.log(`Verified merged state: ${mergedPr.merge_commit_sha}`);
console.log(`Verified ${baseBranch} points to the merge commit.`);
