// caveman — opencode plugin (project-local)
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, unlinkSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

function loadConfig() {
  const target = join(here, 'caveman-config.cjs');
  const code = readFileSync(target, 'utf8').replace(/^#![^\n]*\n/, '');
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', '__dirname', '__filename', code)(
    mod, mod.exports, createRequire(pathToFileURL(target).href), dirname(target), target
  );
  return mod.exports;
}
const config = loadConfig();
const { getDefaultMode, safeWriteFlag, readFlag } = config;

function loadParse() {
  const target = join(here, 'caveman-parse.cjs');
  const code = readFileSync(target, 'utf8').replace(/^#![^\n]*\n/, '');
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', '__dirname', '__filename', code)(
    mod, mod.exports, createRequire(pathToFileURL(target).href), dirname(target), target
  );
  return mod.exports;
}
const { parseModeChange, INDEPENDENT_MODES } = loadParse();

function getFlagPath() {
  return join(process.cwd(), '.caveman-active');
}

const flagPath = getFlagPath();

function removeFlag() {
  try {
    unlinkSync(flagPath);
  } catch (error) {
    if (process.env.CAVEMAN_DEBUG === '1' && error.code !== 'ENOENT') {
      console.error(`caveman: failed to remove flag ${flagPath}: ${error.message}`);
    }
  }
}

function reinforcementLine(mode) {
  return 'CAVEMAN MODE ACTIVE (' + mode + ') — session ruleset applies.';
}

function applyModeChange(change) {
  if (!change) return;
  if (change.action === 'clear') {
    removeFlag();
    return;
  }
  if (change.action === 'set' && change.mode) {
    safeWriteFlag(flagPath, change.mode);
  }
}

function handleSessionCreated() {
  const mode = getDefaultMode(process.cwd());
  if (mode === 'off') {
    removeFlag();
    return;
  }
  safeWriteFlag(flagPath, mode);
}

export const CavemanPlugin = async (_ctx) => {
  handleSessionCreated();

  return {
    event: async ({ event } = {}) => {
      if (event && event.type === 'session.created') handleSessionCreated();
    },

    'chat.message': async (_input, output) => {
      if (!output || !output.parts) return;
      for (const part of output.parts) {
        if (part && part.type === 'text' && part.text) {
          const change = parseModeChange(part.text, { getDefaultMode: () => getDefaultMode(process.cwd()), expandedTpl: true, unwrapQuotes: true });
          if (change) applyModeChange(change);
        }
      }
    },

    'experimental.chat.system.transform': async (_input, output) => {
      if (!output || !Array.isArray(output.system)) return;
      const active = readFlag(flagPath) || 'full';
      if (active && !INDEPENDENT_MODES.has(active)) {
        const line = reinforcementLine(active);
        const stale = /CAVEMAN MODE ACTIVE \([a-z-]+\) — session ruleset applies\./g;
        let found = false;
        for (let i = 0; i < output.system.length; i++) {
          if (typeof output.system[i] === 'string' && stale.test(output.system[i])) {
            stale.lastIndex = 0;
            output.system[i] = output.system[i].replace(stale, line);
            found = true;
          }
          stale.lastIndex = 0;
        }
        if (found) return;
        if (output.system.length > 0) {
          output.system[output.system.length - 1] += '\n\n' + line;
        } else {
          output.system.push(line);
        }
      }
    },
  };
};

export default CavemanPlugin;
