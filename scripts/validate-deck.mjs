import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const VALID_LAYOUTS = new Map([
  ['two-columns', 2],
  ['three-columns', 3],
  ['four-columns', 4],
  ['grid-2x2', 4],
  ['hero-left-3', 4],
  ['hero-left-2', 3],
  ['hero-right-3', 4],
  ['hero-right-2', 3],
  ['hero-top-3', 4],
  ['hero-top-2', 3],
  ['hero-bottom-3', 4],
  ['hero-bottom-2', 3],
]);

const VALID_COMPONENTS = new Set([
  'text',
  'kpi',
  'chart',
  'table',
  'image',
  'icon-label',
  'big-icon',
  'callout',
  'progress-bar',
  'badges',
  'divider',
  'mini-steps',
]);

const VALID_CHARTS = new Set(['bar', 'hbar', 'line', 'pie', 'donut']);

function isObj(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateNode(node, path, errors, depth = 0) {
  if (!isObj(node)) {
    errors.push(`${path}: must be an object`);
    return;
  }
  if (depth > 4) {
    errors.push(`${path}: nested subModules exceed max depth 4`);
    return;
  }
  if (node.subDirection && node.subDirection !== 'vertical' && node.subDirection !== 'horizontal') {
    errors.push(`${path}.subDirection: must be "vertical" or "horizontal"`);
  }
  if (node.showTitle !== undefined && typeof node.showTitle !== 'boolean') {
    errors.push(`${path}.showTitle: must be a boolean`);
  }
  if (node.weight !== undefined && (typeof node.weight !== 'number' || !Number.isFinite(node.weight) || node.weight <= 0)) {
    errors.push(`${path}.weight: must be a positive number`);
  }
  if (Array.isArray(node.components)) {
    node.components.forEach((cmp, ci) => {
      if (!isObj(cmp) || !VALID_COMPONENTS.has(cmp.type)) {
        errors.push(`${path}.components[${ci}]: invalid component type "${cmp?.type}"`);
        return;
      }
      if (cmp.type === 'chart') {
        if (!VALID_CHARTS.has(cmp.chartType)) {
          errors.push(`${path}.components[${ci}].chartType: invalid "${cmp.chartType}"`);
        }
        if (!Array.isArray(cmp.labels) || !Array.isArray(cmp.series)) {
          errors.push(`${path}.components[${ci}]: chart requires labels[] and series[]`);
        } else {
          cmp.series.forEach((s, si) => {
            if (!isObj(s) || !Array.isArray(s.values) || s.values.some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
              errors.push(`${path}.components[${ci}].series[${si}]: values must be finite numbers`);
            }
          });
        }
      }
    });
  }
  if (Array.isArray(node.subModules)) {
    node.subModules.forEach((sm, si) => validateNode(sm, `${path}.subModules[${si}]`, errors, depth + 1));
  }
}

function validateSlide(slide, path, errors) {
  if (!isObj(slide)) {
    errors.push(`${path}: slide must be an object`);
    return;
  }
  const expectedSlots = VALID_LAYOUTS.get(slide.layoutId);
  if (!expectedSlots) {
    errors.push(`${path}.layoutId: invalid "${slide.layoutId}"`);
    return;
  }
  if (!Array.isArray(slide.modules) || slide.modules.length !== expectedSlots) {
    errors.push(`${path}.modules: layout "${slide.layoutId}" expects ${expectedSlots} modules, got ${slide.modules?.length ?? 0}`);
  } else {
    slide.modules.forEach((m, mi) => validateNode(m, `${path}.modules[${mi}]`, errors, 0));
  }
  if (slide.moduleWeights !== undefined) {
    if (!Array.isArray(slide.moduleWeights) || slide.moduleWeights.length !== expectedSlots || slide.moduleWeights.some((w) => typeof w !== 'number' || w <= 0)) {
      errors.push(`${path}.moduleWeights: must be ${expectedSlots} positive numbers`);
    }
  }
}

const fileArg = process.argv[2];
if (!fileArg) {
  console.error('Usage: node scripts/validate-deck.mjs <path-to-json>');
  process.exit(1);
}

const fullPath = resolve(fileArg);
let data;
try {
  data = JSON.parse(readFileSync(fullPath, 'utf8'));
} catch (err) {
  console.error(`Invalid JSON in ${fullPath}: ${err.message}`);
  process.exit(1);
}

const errors = [];
let kind = 'unknown';

if (Array.isArray(data.decks)) {
  kind = 'workspace';
  data.decks.forEach((d, di) => {
    if (!Array.isArray(d.slides) || d.slides.length === 0) {
      errors.push(`decks[${di}].slides: must contain at least 1 slide`);
    } else {
      d.slides.forEach((s, si) => validateSlide(s, `decks[${di}].slides[${si}]`, errors));
    }
  });
} else if (Array.isArray(data.slides)) {
  kind = 'deck';
  if (data.slides.length === 0) errors.push('slides: must contain at least 1 slide');
  data.slides.forEach((s, si) => validateSlide(s, `slides[${si}]`, errors));
} else if (data.layoutId && Array.isArray(data.modules)) {
  kind = 'slide';
  validateSlide(data, 'slide', errors);
} else {
  errors.push('Root JSON must be a Workspace (decks[]), Deck (slides[]), or Slide (layoutId + modules[]).');
}

if (errors.length > 0) {
  console.error(`Validation FAILED (${errors.length} error(s)):`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(`OK: valid ${kind} JSON (${fullPath})`);
