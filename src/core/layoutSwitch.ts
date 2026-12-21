import type {
  LayoutId,
  ModularNode,
  Module,
  Slide,
  SlideComponent,
  SplitDirection,
  SubModule,
} from '../types/deck';
import { getLayoutDefinition } from './layouts';

/** Maximum nesting levels: 0 (Module) -> 1..5 nested split levels */
export const MAX_SPLIT_DEPTH = 6;

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36).slice(-4)}`;
}

export function createEmptyModule(index: number): Module {
  return {
    id: createId('mod'),
    title: `Module ${index + 1}`,
    style: 'card',
    components: [],
  };
}

export function createEmptySubModule(index: number): SubModule {
  return {
    id: createId('sub'),
    title: `Cell ${index + 1}`,
    style: 'card',
    weight: 1,
    components: [],
  };
}

/** Recursively clones a SubModule subtree with fresh unique IDs. */
export function cloneSubModuleTree(sm: SubModule): SubModule {
  return {
    ...structuredClone(sm),
    id: createId('sub'),
    components: sm.components.map((c) => ({ ...structuredClone(c), id: createId('cmp') })),
    subModules: sm.subModules?.map((child) => cloneSubModuleTree(child)),
  };
}

/** Recursively clones a top-level Module tree with fresh unique IDs. */
export function cloneModuleTree(mod: Module): Module {
  return {
    ...structuredClone(mod),
    id: createId('mod'),
    components: mod.components.map((c) => ({ ...structuredClone(c), id: createId('cmp') })),
    subModules: mod.subModules?.map((child) => cloneSubModuleTree(child)),
  };
}

/** Recursively counts all leaf components inside a Module or SubModule tree. */
export function countModuleComponents(node: ModularNode): number {
  if (node.subModules && node.subModules.length > 0) {
    return node.subModules.reduce((sum, sm) => sum + countModuleComponents(sm), 0);
  }
  return node.components.length;
}

/** Recursively flattens all leaf components from a node subtree in visual order. */
export function flattenNodeComponents(node: ModularNode): SlideComponent[] {
  if (node.subModules && node.subModules.length > 0) {
    return node.subModules.flatMap((sm) => flattenNodeComponents(sm));
  }
  return [...node.components];
}

export interface NodeLookupResult {
  node: ModularNode;
  depth: number;
  parent: ModularNode | null;
}

/** Finds any Module or nested SubModule by ID inside a top-level Module tree. */
export function findNodeById(root: Module, targetId: string): NodeLookupResult | null {
  if (root.id === targetId) {
    return { node: root, depth: 0, parent: null };
  }
  const search = (parent: ModularNode, depth: number): NodeLookupResult | null => {
    for (const child of parent.subModules ?? []) {
      if (child.id === targetId) {
        return { node: child, depth, parent };
      }
      const deeper = search(child, depth + 1);
      if (deeper) return deeper;
    }
    return null;
  };
  return search(root, 1);
}

/** Builds a breadcrumb trail from the root Module down to `targetId`. */
export function getNodeBreadcrumb(
  root: Module,
  rootIndex: number,
  targetId: string
): { id: string; label: string }[] {
  const path: { id: string; label: string }[] = [{ id: root.id, label: `#${rootIndex + 1}` }];
  if (root.id === targetId) return path;

  const walk = (parent: ModularNode): boolean => {
    const children = parent.subModules ?? [];
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      path.push({ id: child.id, label: `Cell #${i + 1}` });
      if (child.id === targetId) return true;
      if (walk(child)) return true;
      path.pop();
    }
    return false;
  };

  return walk(root) ? path : [{ id: root.id, label: `#${rootIndex + 1}` }];
}

/** Immutably updates any Module or nested SubModule by ID. */
export function updateNodeById(
  root: Module,
  targetId: string,
  updater: (node: ModularNode) => ModularNode
): Module {
  if (root.id === targetId) {
    return updater(root) as Module;
  }
  if (!root.subModules || root.subModules.length === 0) {
    return root;
  }

  let changed = false;
  const mapSub = (sm: SubModule): SubModule => {
    if (sm.id === targetId) {
      changed = true;
      return updater(sm) as SubModule;
    }
    if (!sm.subModules || sm.subModules.length === 0) return sm;
    const nextChildren = sm.subModules.map(mapSub);
    return nextChildren.some((c, i) => c !== sm.subModules![i])
      ? { ...sm, subModules: nextChildren }
      : sm;
  };

  const nextSubs = root.subModules.map(mapSub);
  return changed ? { ...root, subModules: nextSubs } : root;
}

/** Immutably deletes a nested SubModule by ID (never deletes the sole remaining child or root). */
export function deleteSubNodeById(root: Module, targetId: string): Module {
  if (!root.subModules || root.subModules.length === 0) return root;

  const prune = (children: SubModule[]): SubModule[] => {
    const idx = children.findIndex((c) => c.id === targetId);
    if (idx !== -1) {
      return children.length > 1 ? children.filter((c) => c.id !== targetId) : children;
    }
    return children.map((c) =>
      c.subModules && c.subModules.length > 0
        ? { ...c, subModules: prune(c.subModules) }
        : c
    );
  };

  return { ...root, subModules: prune(root.subModules) };
}

/** Splits any Module or SubModule into 2 children (vertical or horizontal), preserving existing components in child #1. */
export function splitModule<T extends ModularNode>(
  node: T,
  direction: SplitDirection = 'vertical'
): T {
  if (node.subModules && node.subModules.length > 0) {
    if (node.subModules.length >= 4) return node;
    return {
      ...node,
      subDirection: node.subDirection ?? direction,
      subModules: [...node.subModules, createEmptySubModule(node.subModules.length)],
    };
  }
  const first: SubModule = {
    id: createId('sub'),
    title: 'Cell 1',
    style: 'card',
    weight: 1,
    components: [...node.components],
  };
  const second = createEmptySubModule(1);
  return {
    ...node,
    components: [],
    subDirection: direction,
    subModules: [first, second],
  };
}

/** Backwards-compatible helper for vertical split */
export function splitModuleVertically(mod: Module): Module {
  return splitModule(mod, 'vertical');
}

/** Merges all nested descendant sub-modules back into the node's flat components array. */
export function mergeSubModulesIntoParent<T extends ModularNode>(node: T): T {
  if (!node.subModules || node.subModules.length === 0) return node;
  const merged = flattenNodeComponents(node);
  return {
    ...node,
    components: merged,
    subModules: undefined,
    subDirection: undefined,
  };
}

export interface LayoutSwitchAnalysis {
  requiresConfirmation: boolean;
  fromCount: number;
  toCount: number;
  overflowModuleTitle?: string;
  overflowComponentCount: number;
}

export function analyzeLayoutSwitch(slide: Slide, targetLayoutId: LayoutId): LayoutSwitchAnalysis {
  const targetDef = getLayoutDefinition(targetLayoutId);
  const fromCount = slide.modules.length;
  const toCount = targetDef.slotCount;
  const overflowModules = slide.modules.slice(toCount);
  const overflowComponentCount = overflowModules.reduce(
    (sum, mod) => sum + countModuleComponents(mod),
    0
  );

  return {
    requiresConfirmation: toCount < fromCount && overflowComponentCount > 0,
    fromCount,
    toCount,
    overflowModuleTitle: overflowModules[0]?.title,
    overflowComponentCount,
  };
}

/**
 * Safely switches a slide's layout preserving all user content (including deeply nested sub-modules).
 */
export function applyLayoutSwitch(slide: Slide, targetLayoutId: LayoutId): Slide {
  const targetDef = getLayoutDefinition(targetLayoutId);
  const toCount = targetDef.slotCount;

  if (slide.modules.length === toCount) {
    return { ...slide, layoutId: targetLayoutId, moduleWeights: undefined };
  }

  if (slide.modules.length < toCount) {
    const nextModules = [...slide.modules];
    while (nextModules.length < toCount) {
      nextModules.push(createEmptyModule(nextModules.length));
    }
    return { ...slide, layoutId: targetLayoutId, moduleWeights: undefined, modules: nextModules };
  }

  // Decreasing slot count: merge overflowing components into the last remaining slot
  const kept = slide.modules.slice(0, toCount).map((m) => ({
    ...m,
    components: [...m.components],
    subModules: m.subModules?.map((sm) => structuredClone(sm)),
  }));
  const overflow = slide.modules.slice(toCount);
  const last = kept[kept.length - 1];

  const appendToDeepestLast = (node: ModularNode, items: SlideComponent[]) => {
    if (node.subModules && node.subModules.length > 0) {
      appendToDeepestLast(node.subModules[node.subModules.length - 1], items);
    } else {
      node.components.push(...items);
    }
  };

  for (const extra of overflow) {
    appendToDeepestLast(last, flattenNodeComponents(extra));
  }

  return { ...slide, layoutId: targetLayoutId, moduleWeights: undefined, modules: kept };
}
