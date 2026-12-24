import type { ReleasePlan } from './plan.ts';

export default function log (message: string): void {
  console.log(`[cz-deploy] ${message}`);
}

export function logPlan ({ commits, previous }: ReleasePlan): void {
  log(`${commits.length} commit(s) since v${previous}:`);
  commits.forEach(subject => { log(`COMMIT ${subject}`); });
}
