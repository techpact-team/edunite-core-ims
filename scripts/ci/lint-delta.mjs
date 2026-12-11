/**
 * Incremental lint gate for a repository with inherited ESLint debt.
 * New structural problems fail CI. Existing debt stays visible in full lint.
 */
import { execFileSync } from "node:child_process";
import { ESLint } from "eslint";

const base = process.env.IMS_LINT_BASE || "origin/main";
const excludedLegacyRules = new Set([
  "prettier/prettier",
  "@typescript-eslint/no-explicit-any",
]);

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const diffRange = base + "...HEAD";
const files = git("diff", "--name-only", "--diff-filter=ACMRT", diffRange)
  .split("\n")
  .filter((name) => /^((src|tests|scripts)\/).*\.(?:ts|tsx|js|jsx|mjs)$/.test(name));

const eslint = new ESLint();
let regressions = 0;
let styleDebt = 0;

const ruleCounts = (result) => {
  const values = new Map();
  for (const problem of result.messages ?? []) {
    if (problem.severity !== 2) continue;
    if (excludedLegacyRules.has(problem.ruleId)) {
      styleDebt++;
      continue;
    }
    const key = problem.ruleId || "unknown";
    values.set(key, (values.get(key) || 0) + 1);
  }
  return values;
};

for (const file of files) {
  const content = git("show", "HEAD:" + file);
  let original = null;
  try {
    original = git("show", base + ":" + file);
  } catch {
    // A new file has a zero-error baseline.
  }
  const current = ruleCounts((await eslint.lintText(content, { filePath: file }))[0]);
  const previous = original === null ? new Map() :
    ruleCounts((await eslint.lintText(original, { filePath: file }))[0]);

  for (const [rule, count] of current) {
    const delta = count - (previous.get(rule) || 0);
    if (delta <= 0) continue;
    regressions += delta;
    process.stderr.write(file + ": " + delta + " NEW error(s) for " + rule + "\n");
  }
}

process.stdout.write(
  "Incremental ESLint: " + files.length + " changed files; " +
  regressions + " new structural errors; " +
  styleDebt + " formatting/loose-type findings in reviewed snapshots.\n"
);
if (regressions > 0) process.exitCode = 1;
