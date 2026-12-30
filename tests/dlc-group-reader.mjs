import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DLC_DIR = path.join(ROOT_DIR, 'prism-dlc');

// Paired modular factory -> consumer mapping matching prism-dlc/dlc.manifest.json entry.scripts order.
export const FACTORY_BY_CONSUMER = Object.freeze({
  'borealis-action-orb.js': 'borealis-orb-gestures.js',
  'borealis-ambient-stage.js': 'borealis-ambient-field.js',
  'borealis-celebrate-fx.js': 'borealis-celebration-shapes.js',
  'borealis-conversation-fx.js': 'borealis-conversation-shapes.js',
  'borealis-swarm-glyphs.js': 'borealis-swarm-drawing.js',
  'borealis-workspace-fx.js': 'borealis-workspace-transitions.js',
  'borealis-client.js': 'borealis-client-bindings.js',
  'borealis-quick-settings.js': 'borealis-settings-controls.js',
  'borealis-account-hero.js': 'borealis-account-data.js',
  'borealis-session-masthead.js': 'borealis-masthead-fields.js',
  'borealis-home-popovers.js': 'borealis-home-stats.js',
  'borealis-home-stage.js': 'borealis-home-mount.js',
  'borealis-home-theater.js': 'borealis-home-interactions.js',
  'borealis-prism-compat.js': 'borealis-prism-surfaces.js',
  'borealis-icons-status.js': 'borealis-status-rows.js',
  'borealis-user-profile.js': 'borealis-cascade-state.js',
  'borealis-icon-kit.js': 'borealis-icon-paths.js',
});

export function readDlcGroup(rel, dlcDir = DLC_DIR) {
  if (rel.endsWith('.css') && !rel.endsWith('-continued.css')) {
    const base = fs.readFileSync(path.join(dlcDir, rel), 'utf8');
    const contPath = path.join(dlcDir, rel.replace(/\.css$/, '-continued.css'));
    return fs.existsSync(contPath) ? `${base}${fs.readFileSync(contPath, 'utf8')}` : base;
  }
  const factory = FACTORY_BY_CONSUMER[rel];
  if (factory) {
    const factoryPath = path.join(dlcDir, factory);
    if (fs.existsSync(factoryPath)) {
      return `${fs.readFileSync(factoryPath, 'utf8')}\n${fs.readFileSync(path.join(dlcDir, rel), 'utf8')}`;
    }
  }
  return fs.readFileSync(path.join(dlcDir, rel), 'utf8');
}
