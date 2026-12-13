import { execSync } from "node:child_process";
const steps = [
  ["next typegen", "npx next typegen"],
  ["typescript", "npm exec tsc -- --noEmit --pretty false"],
  ["lint", "npm run lint"],
  ["unit tests", "node --test tests/*.test.mjs"],
  ["production build", "npm run build"],
];
let failed = 0;
for (const [label, command] of steps) {
  process.stdout.write(`\n› ${label}\n`);
  try {
    execSync(command, { stdio: "inherit", cwd: process.cwd() });
    process.stdout.write(`  PASS  ${label}\n`);
  } catch {
    failed++;
    process.stdout.write(`  FAIL  ${label}\n`);
  }
}
process.stdout.write(`\n${failed ? `${failed} check(s) failed` : "All checks passed."}\n`);
process.exit(failed ? 1 : 0);
