// Graduation requires a reviewed change to this policy. A version string or a
// successful synthetic run cannot authorize the first stable release.
export const releasePhase = 'beta';

export function classifyTag(version) {
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) throw new Error('invalid_release_version');
  if (!version.startsWith('0.') && !version.includes('-')) {
    throw new Error('stable_blocked_pending_standalone_acceptance');
  }
  return { phase: releasePhase, prerelease: true };
}
