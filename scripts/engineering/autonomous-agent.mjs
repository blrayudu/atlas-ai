import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) throw new Error('OPENAI_API_KEY is required');
const model = process.env.ATLAS_OPENAI_MODEL || 'gpt-5.3-codex';
const taskId = process.env.ATLAS_TASK_ID || '';
const maxRepair = Number(process.env.ATLAS_MAX_REPAIR_ATTEMPTS || '2');
const repo = process.env.GITHUB_REPOSITORY;
const runtimePath = '.atlas/autonomous-runtime.json';

mkdirSync('.atlas', { recursive: true });

function writeRuntime(status, stage, message, extra = {}) {
  const payload = {
    status,
    stage,
    message,
    taskId: extra.taskId || taskId || null,
    model,
    timestamp: new Date().toISOString(),
    ...extra,
  };
  writeFileSync(runtimePath, `${JSON.stringify(payload, null, 2)}\n`);
}

function fail(message) {
  writeRuntime('FAILED', 'ERROR', message);
  throw new Error(message);
}

const log = (stage, message, extra = {}) => {
  writeRuntime('RUNNING', stage, message, extra);
  console.log(`[Atlas][${stage}] ${message}`);
};

process.on('uncaughtException', (error) => {
  writeRuntime('FAILED', 'UNCAUGHT_EXCEPTION', error instanceof Error ? error.message : String(error));
  console.error(error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  writeRuntime('FAILED', 'UNHANDLED_REJECTION', reason instanceof Error ? reason.message : String(reason));
  console.error(reason);
  process.exit(1);
});

const sh = (cmd, args = [], opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: 'pipe', ...opts });
const run = (cmd, args = []) => spawnSync(cmd, args, { encoding: 'utf8' });

const queue = JSON.parse(readFileSync('.github/engineering-queue.json', 'utf8'));
const eligible = queue.tasks
  .filter((t) => t.approval === 'APPROVED' && t.status === 'QUEUED' && t.attempts < t.maxAttempts)
  .filter((t) => t.dependencies.every((dep) => queue.tasks.find((x) => x.id === dep)?.status === 'COMPLETED'))
  .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
const task = taskId ? queue.tasks.find((t) => t.id === taskId) : eligible[0];
if (!task) fail('No eligible approved engineering task');
if (task.approval !== 'APPROVED' || task.status !== 'QUEUED') fail(`Task ${task.id} is not approved/queued`);
if (!task.dependencies.every((dep) => queue.tasks.find((x) => x.id === dep)?.status === 'COMPLETED')) fail(`Task ${task.id} has incomplete dependencies`);

const blocked = ['.env', 'secret', 'credential', 'security', 'auth', 'authorization', 'billing', 'payment', 'database', 'migration', 'supabase', 'stripe', '.github/workflows'];
const isBlockedPath = (path) => blocked.some((fragment) => path.toLowerCase().includes(fragment));

function repoTree() {
  return sh('git', ['ls-files']).split('\n').filter(Boolean).slice(0, 5000).join('\n');
}

function readFiles(paths) {
  return paths.map((path) => `--- ${path} ---\n${sh('git', ['show', `HEAD:${path}`])}`).join('\n');
}

async function respond(instructions, input, maxTokens = 12000) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, instructions, input: input ?? '', max_output_tokens: maxTokens }),
  });
  const body = await response.text();
  if (!response.ok) fail(`OpenAI API ${response.status}: ${body}`);
  const data = JSON.parse(body);
  const output = data.output_text || data.output?.flatMap((item) => item.content || []).map((item) => item.text || '').join('') || '';
  if (!output.trim()) fail(`OpenAI API returned no text output: ${JSON.stringify(data).slice(0, 2000)}`);
  return output;
}

function extractJson(text) {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const raw = fenced?.[1] || text;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end < start) fail(`Model did not return JSON. Output: ${text.slice(0, 2000)}`);
  return JSON.parse(raw.slice(start, end + 1));
}

function extractDiff(text) {
  const fenced = text.match(/```(?:diff|patch)?\s*([\s\S]*?)```/i);
  const raw = fenced?.[1] || text;
  const start = raw.indexOf('diff --git ');
  if (start < 0) fail(`Model did not return a git diff. Output: ${text.slice(0, 3000)}`);
  return `${raw.slice(start).trim()}\n`;
}

const common = `You are the Atlas autonomous engineering agent for ${repo}. Follow AGENTS.md and the repository architecture. Work only on the approved task below. Never invent a different task. Do not touch secrets, credentials, auth/authorization, tenancy, billing/payment, database/migrations, security controls, production infrastructure, communication systems, or GitHub workflow files. Keep changes minimal and production-safe. Do not add dependencies unless required by the task. Task: ${JSON.stringify(task)}`;

log('SELECT', `${task.id} — ${task.title}`, { taskId: task.id });
const tree = repoTree();
log('INSPECT', 'Requesting repository inspection plan from OpenAI');
const planText = await respond(
  `${common}\nFirst inspect the repository. Return ONLY JSON with keys files (array of existing repository paths you need to inspect, max 12) and plan (short array of concrete implementation steps).`,
  `Repository file tree:\n${tree}\n\nRead the task and choose the smallest relevant set of files.`,
  5000,
);
const plan = extractJson(planText);
const files = Array.isArray(plan.files) ? plan.files.filter((path) => typeof path === 'string') : [];
if (!files.length) fail('Model selected no files to inspect');
if (files.some(isBlockedPath)) fail(`Model requested a blocked path: ${files.join(', ')}`);
log('PLAN', `Inspecting ${files.length} file(s)`);
const context = readFiles(files);

let diff = '';
let validation = '';
for (let attempt = 0; attempt <= maxRepair; attempt += 1) {
  log('IMPLEMENT', `Generating patch attempt ${attempt + 1}/${maxRepair + 1}`);
  const prompt = attempt === 0
    ? `${common}\nImplement the task now. Return ONLY a unified git diff beginning with "diff --git". Do not include explanations. Modify only relevant existing/new files. Do not touch blocked paths.\nPlan: ${JSON.stringify(plan.plan)}\nInspected files:\n${context}`
    : `${common}\nA previous implementation failed validation. Return ONLY a corrected unified git diff beginning with "diff --git". Fix the validation failure while preserving the task scope.\nValidation output:\n${validation}\nCurrent git diff:\n${diff}\nRelevant files:\n${context}`;
  const patchText = await respond(prompt, '', 14000);
  diff = extractDiff(patchText);
  const patchFile = '/tmp/atlas.patch';
  writeFileSync(patchFile, diff);
  const checked = run('git', ['apply', '--check', patchFile]);
  if (checked.status !== 0) {
    validation = `git apply --check failed:\n${checked.stderr || checked.stdout}`;
    log('REPAIR', validation);
    if (attempt === maxRepair) fail(validation);
    continue;
  }
  const applied = run('git', ['apply', '--whitespace=fix', patchFile]);
  if (applied.status !== 0) {
    validation = `git apply failed:\n${applied.stderr || applied.stdout}`;
    log('REPAIR', validation);
    if (attempt === maxRepair) fail(validation);
    continue;
  }
  const changed = sh('git', ['diff', '--name-only']).split('\n').filter(Boolean);
  if (changed.some(isBlockedPath)) fail(`Blocked path changed: ${changed.join(', ')}`);
  log('VALIDATE', `Running engineering validation after attempt ${attempt + 1}`);
  const check = run('npm', ['run', 'validate:engineering']);
  validation = `${check.stdout || ''}\n${check.stderr || ''}`.trim();
  if (check.status === 0) {
    log('VALIDATE', 'Validation passed');
    break;
  }
  log('REPAIR', `Validation failed on attempt ${attempt + 1}`);
  if (attempt === maxRepair) fail(`Validation failed after ${maxRepair + 1} attempts:\n${validation}`);
  run('git', ['reset', '--hard', 'HEAD']);
}

const changed = sh('git', ['diff', '--name-only']).split('\n').filter(Boolean);
if (!changed.length) fail('Agent produced no repository changes');
log('PR', `Preparing ${changed.length} changed file(s)`);
const branch = `atlas/auto-${task.id.toLowerCase()}-${Date.now()}`;
sh('git', ['switch', '-c', branch]);
sh('git', ['config', 'user.name', 'atlas-autonomous-agent']);
sh('git', ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com']);
sh('git', ['add', '--', ...changed]);
sh('git', ['commit', '-m', `${task.id}: ${task.title}`]);
log('PR', `Pushing ${branch}`);
sh('git', ['push', '--set-upstream', 'origin', branch]);
const body = `## Milestone\n${task.id} — ${task.title}\n\n## Scope\n${task.scope}\n\n## Safety\nAutonomous coding agent used only for an approved queued task. Blocked paths and sensitive boundaries are enforced. No secrets or credentials are committed.\n\n## Validation\n\`npm run validate:engineering\` passed in the agent runner.\n\n## Known Limitations\nImplementation is generated by the configured OpenAI execution provider; merge remains behind the repository autonomous gate.\n\n## Next Step\nLet the autonomous merge gate validate and merge this approved task, then select the next dependency-satisfied task.`;
const pr = run('gh', ['pr', 'create', '--base', 'main', '--head', branch, '--title', `${task.id}: ${task.title}`, '--body', body]);
if (pr.status !== 0) fail(`gh pr create failed:\n${pr.stderr || pr.stdout}`);
writeRuntime('COMPLETED', 'PR', pr.stdout.trim(), { branch });
log('PR', pr.stdout.trim());
