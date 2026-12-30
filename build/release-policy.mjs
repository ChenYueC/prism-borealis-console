// Graduation to 1.0.0+ requires an explicit reviewed change to this policy.
// Plain 0.x tags remain non-prerelease so existing v0.2.4 updaters hitting
// /releases/latest continue discovering 0.x upgrades; hyphenated tags are prereleases.
export const releasePhase = 'beta';

export function classifyTag(version) {
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('invalid_release_version');
  if (!version.startsWith('0.') && !version.includes('-')) {
    throw new Error('stable_blocked_pending_standalone_acceptance');
  }
  return { phase: releasePhase, prerelease: version.includes('-') };
}
