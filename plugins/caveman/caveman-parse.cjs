// caveman — shared mode-change parser (#602)
let cavemanConfig;
try {
  cavemanConfig = require('./caveman-config');
} catch (e) {
  cavemanConfig = require('./caveman-config.cjs');
}
const { VALID_MODES } = cavemanConfig;

const INDEPENDENT_MODES = new Set(['commit', 'review', 'compress']);
const QUOTED_SPAN_REGEX = /(["`])(?:(?!\1).)*\1/g;

function normalizeModeArg(arg) {
  return (arg || '').replace(/^[^a-z0-9]+/, '').replace(/[^a-z0-9-]+$/, '');
}

function resolveModeArg(rawArg, getDefaultMode) {
  const arg = normalizeModeArg(rawArg);
  if (!arg) {
    if (rawArg) return { action: 'unresolved' };
    const mode = getDefaultMode();
    return mode === 'off' ? { action: 'clear' } : { action: 'set', mode };
  }
  if (arg === 'off' || arg === 'stop' || arg === 'disable') return { action: 'clear' };
  if (arg === 'wenyan-full') return { action: 'set', mode: 'wenyan' };
  if (VALID_MODES.includes(arg) && !INDEPENDENT_MODES.has(arg)) return { action: 'set', mode: arg };
  if (INDEPENDENT_MODES.has(arg)) return { action: 'unresolved', independentMode: arg };
  return { action: 'unresolved' };
}

function parseModeChange(promptRaw, options) {
  options = options || {};
  const getDefaultMode = options.getDefaultMode || cavemanConfig.getDefaultMode;

  let prompt = (promptRaw || '').trim();
  if (options.unwrapQuotes) {
    const wrapped = /^(["'`])([\s\S]*)\1$/.exec(prompt);
    if (wrapped) prompt = wrapped[2].trim();
  }
  const firstLine = prompt.toLowerCase().split(/\r?\n/, 1)[0];
  prompt = prompt.toLowerCase().replace(/\s+/g, ' ');
  if (!prompt) return null;

  const naturalLanguage = !options.skipNaturalLanguage && !prompt.startsWith('/');
  const nlPrompt = naturalLanguage ? prompt.replace(QUOTED_SPAN_REGEX, ' ') : '';

  const wantsOff = naturalLanguage && (
    /\b(stop|disable|deactivate|quit|exit|kill)\s+(the\s+)?caveman\b/.test(nlPrompt) ||
    /\bcaveman(\s+mode)?\s+(off|stop|disabled?)\b/.test(nlPrompt) ||
    /\bturn\s+off\s+(the\s+)?caveman\b/.test(nlPrompt) ||
    /^(please\s+)?(go\s+|back\s+to\s+|switch\s+(back\s+)?to\s+|return\s+to\s+)?normal\s+mode\b/.test(nlPrompt) ||
    (/\bnormal\s+mode\b/.test(nlPrompt) && /\bcaveman\b/.test(nlPrompt))
  );
  if (wantsOff) return { action: 'clear' };

  if (options.expandedTpl) {
    if (/^generate a commit message for the current staged changes\b/.test(prompt)) {
      return { action: 'set', mode: 'commit' };
    }
    if (/^review the current diff\b/.test(prompt)) {
      return { action: 'set', mode: 'review' };
    }
    if (/^compress the file at:/.test(prompt)) {
      return { action: 'set', mode: 'compress' };
    }
    const tpl = /^activate caveman mode:[ \t]*(\S*)/.exec(firstLine);
    if (tpl) return resolveModeArg(tpl[1], getDefaultMode);
  }

  if (naturalLanguage) {
    const isQuestion =
      /^(what|whats|what's|how|why|when|where|who|does|do|did|is|are|can|could|would|should|tell me|explain)\b/.test(nlPrompt);

    if (!isQuestion) {
      if (/\b(activate|enable|start|turn on|use|switch to|want|give me)\b[^.]{0,40}\bcaveman\b/.test(nlPrompt) ||
          /\btalk like\b[^.]{0,40}\bcaveman\b/.test(nlPrompt) ||
          /\bcaveman\s+mode\s+(on|please|now)\b/.test(nlPrompt) ||
          /^caveman(\s+mode)?\s*[.!]*$/.test(nlPrompt) ||
          /\b(less tokens|fewer tokens|be brief|be terse|shorter answers)\b(?!\s+(in|for|on|about|when|during|with)\b)/.test(nlPrompt)) {
        const mode = getDefaultMode();
        return mode !== 'off' ? { action: 'set', mode } : null;
      }
    }
  }

  if (prompt.startsWith('/caveman')) {
    const parts = prompt.split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1] || '';

    if (cmd === '/caveman-commit' || cmd === '/caveman:caveman-commit') {
      return { action: 'set', mode: 'commit' };
    }
    if (cmd === '/caveman-review' || cmd === '/caveman:caveman-review') {
      return { action: 'set', mode: 'review' };
    }
    if (cmd === '/caveman-compress' || cmd === '/caveman:caveman-compress') {
      return { action: 'set', mode: 'compress' };
    }
    if (cmd === '/caveman' || cmd === '/caveman:caveman') {
      return resolveModeArg(arg, getDefaultMode);
    }
  }

  return null;
}

module.exports = { parseModeChange, INDEPENDENT_MODES };
