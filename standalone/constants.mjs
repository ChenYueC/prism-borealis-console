import os from 'node:os';
import path from 'node:path';

export const PLUGIN_ID = 'prism-borealis-console';
export const PACK_ID = 'theme-borealis';
export const THEME_ID = 'borealis';
export const DEFAULT_REPO = 'RMvdesi/prism-borealis-console';

export const OFFICIAL_ED25519_PUBKEYS = Object.freeze([
  'x2uDORYuzN7hb7bS//VtS+WtpKSlcTgEPGPeaOZAojE=',
]);

export const MAX_DLC_FILES = 128;
export const MAX_DLC_TOTAL_BYTES = 32 * 1024 * 1024;
export const MAX_ASSET_BYTES = 8 * 1024 * 1024;
export const MAX_ZIP_BYTES = 32 * 1024 * 1024;
export const MAX_METADATA_BYTES = 512 * 1024;
export const DEFAULT_UPDATE_TTL_MS = 6 * 60 * 60 * 1000;

export const ALLOWED_PRESETS = Object.freeze([
  'terracotta',
  'porcelain',
  'lilac_mint',
  'deep_night',
]);

export const ALLOWED_MOTIONS = Object.freeze([
  'off',
  'subtle',
  'standard',
  'ultra',
]);

export function resolvePaths(opts = {}) {
  const homeDir = path.resolve(opts.homeDir || os.homedir());
  const geminiDir = path.resolve(opts.geminiDir || path.join(homeDir, '.gemini'));
  const configRoot = path.join(geminiDir, 'config');
  const pluginsDir = path.resolve(opts.pluginsDir || path.join(configRoot, 'plugins'));
  const pluginDir = path.resolve(opts.pluginDir || path.join(pluginsDir, PLUGIN_ID));
  const prismPluginDir = path.resolve(opts.prismPluginDir || path.join(pluginsDir, 'obsidian-prism'));
  const prismConfigPath = path.resolve(opts.prismConfigPath || path.join(prismPluginDir, 'config.json'));
  const prismBundleCachePath = path.resolve(
    opts.prismBundleCachePath || path.join(prismPluginDir, '.bundle-cache', 'ch-themePack.json'),
  );
  const prismOldDlcDir = path.resolve(
    opts.prismOldDlcDir || path.join(geminiDir, 'antigravity', 'sidecar_data', 'obsidian-prism', 'dlc', PACK_ID),
  );
  const hostConfigPath = path.resolve(opts.hostConfigPath || path.join(configRoot, 'config.json'));
  const pluginsConfigPath = path.resolve(opts.pluginsConfigPath || path.join(configRoot, 'plugins.json'));
  const dataDir = path.resolve(
    opts.dataDir || path.join(geminiDir, 'antigravity', 'sidecar_data', PLUGIN_ID),
  );
  const configPath = path.resolve(opts.configPath || path.join(dataDir, 'config.json'));
  const statePath = path.resolve(opts.statePath || path.join(dataDir, 'update-state.json'));
  const pidLockPath = path.resolve(opts.pidLockPath || path.join(dataDir, '.daemon.pid'));
  const stagingDir = path.resolve(opts.stagingDir || path.join(dataDir, 'staging'));
  const dlcDir = path.resolve(opts.dlcDir || path.join(pluginDir, 'prism-dlc'));

  return {
    homeDir,
    geminiDir,
    pluginsDir,
    pluginDir,
    prismPluginDir,
    prismConfigPath,
    prismBundleCachePath,
    prismOldDlcDir,
    hostConfigPath,
    pluginsConfigPath,
    dataDir,
    configPath,
    statePath,
    pidLockPath,
    stagingDir,
    dlcDir,
  };
}

export function resolveDevToolsPortCandidates(opts = {}) {
  if (Array.isArray(opts.portFiles) && opts.portFiles.length > 0) {
    return opts.portFiles
      .filter((p) => typeof p === 'string' && p.trim())
      .map((p) => path.resolve(p.trim()));
  }
  const platform = opts.platform || process.platform;
  const env = opts.env || process.env;
  const homeDir = path.resolve(opts.homeDir || os.homedir());
  const candidates = [];

  if (platform === 'win32') {
    const appData = env.APPDATA || path.join(homeDir, 'AppData', 'Roaming');
    candidates.push(path.join(appData, 'Antigravity', 'DevToolsActivePort'));
  } else if (platform === 'darwin') {
    candidates.push(
      path.join(homeDir, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort'),
    );
  } else {
    const xdg = env.XDG_CONFIG_HOME || path.join(homeDir, '.config');
    candidates.push(path.join(xdg, 'Antigravity', 'DevToolsActivePort'));
  }
  return candidates;
}
