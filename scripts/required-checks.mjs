const terminal = new Set(['success','neutral','skipped']);
const failed = new Set(['failure','error','cancelled','timed_out','action_required','startup_failure']);

export function classifyRequiredChecks({policy, checks, unavailable = false}) {
  if (unavailable || !policy || !Array.isArray(policy.required)) return {state:'unavailable',reason:'Repository policy or check results could not be verified'};
  if (policy.required.length === 0) {
    if (policy.verified !== true) return {state:'unavailable',reason:'No required checks reported without verified repository policy'};
    return {state:'none-configured',reason:'Repository policy positively confirms no required checks'};
  }
  if (!Array.isArray(checks)) return {state:'unavailable',reason:'Required check results are unavailable'};
  const byName = new Map(checks.map(check => [check.name, String(check.state || check.conclusion || '').toLowerCase()]));
  const states = policy.required.map(name => byName.get(name));
  if (states.some(state => state && failed.has(state))) return {state:'failed',reason:'At least one required check failed'};
  if (states.every(state => state && terminal.has(state))) return {state:'completed',reason:'All configured required checks completed successfully'};
  return {state:'pending',reason:'One or more required checks are pending or have not reported'};
}

export function requiredNamesFromPolicy({classic = null, rules = null}) {
  const names = new Set();
  if (classic) for (const name of classic.required_status_checks?.contexts || []) names.add(name);
  if (classic) for (const check of classic.required_status_checks?.checks || []) if (check.context) names.add(check.context);
  if (Array.isArray(rules)) for (const rule of rules) {
    if (rule.type === 'required_status_checks') for (const item of rule.parameters?.required_status_checks || []) if (item.context) names.add(item.context);
  }
  return [...names].sort();
}

export function hasUnresolvedRequiredPolicy(rules = []) {
  return rules.some(rule => ['workflows','required_workflows'].includes(rule.type));
}
