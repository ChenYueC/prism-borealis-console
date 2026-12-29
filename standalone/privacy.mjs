// Boundary between the renderer and the sidecar. Never serialize arbitrary errors.
const reasons = new Set([
  'invalid_ed25519_signature', 'signature_verify_failed', 'sha256_mismatch',
  'outer_sha256_mismatch', 'outer_file_count_mismatch', 'outer_target_is_directory',
  'signed_version_mismatch', 'stale_signed_version', 'canonical_manifest_missing',
  'file_count_mismatch', 'missing_file', 'untrusted_update_url', 'download_too_large',
  'invalid_redirect', 'too_many_redirects', 'rollback_failed', 'linked_outer_target',
  'invalid_release_tag', 'no_matching_release_asset', 'updater_stopped', 'fetch_unavailable',
  'network_error', 'update_failed', 'update_notification_failed', 'update_state_write_failed',
  'zip_invalid', 'EACCES', 'EPERM', 'EISDIR', 'ENOSPC', 'EEXIST', 'EBUSY', 'ENOENT',
]);

export function publicError(error) {
  if (!error) return '';
  if (reasons.has(error.code)) return error.code;
  const text = typeof error === 'string' ? error : error.message;
  if (typeof text !== 'string') return 'update_failed';
  const name = text.split(/[: /]/, 1)[0];
  if (reasons.has(name) || /^http_[45]\d\d$/.test(name)) return name;
  if (/^(zip_|corrupt_|invalid_zip)/.test(name)) return 'zip_invalid';
  if (/fetch|network|timeout|offline/i.test(text)) return 'network_error';
  return 'update_failed';
}

export function publicVersion(raw) {
  return typeof raw === 'string' && /^v?\d{1,6}\.\d{1,6}\.\d{1,6}(?:-[a-z\d.-]{1,32})?(?:\+[a-z\d.-]{1,16})?$/i.test(raw)
    ? raw : '';
}

// Settings sent by a page can change presentation only. Update origin, frequency
// and release selection belong to the local configuration, never the page.
const presentationKeys = [
  'borealisHomePreset', 'themeOverride', 'motionLevel', 'performanceMode',
  'targetFps', 'batterySaver', 'sidebarCompact', 'soundEnabled', 'themePrefs',
];
export function rendererPatch(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  return Object.fromEntries(presentationKeys.filter(key => Object.hasOwn(input, key))
    .map(key => [key, input[key]]));
}
