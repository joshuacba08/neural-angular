import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export type NeuralIconCategoryId =
  | 'action'
  | 'navigation'
  | 'status'
  | 'media'
  | 'system';

export interface NeuralIconEntry {
  name: string;
  category: NeuralIconCategoryId;
  categoryLabel: string;
  label: string;
  description: string;
}

export const NEURAL_ICON_CATEGORY_META: Record<
  NeuralIconCategoryId,
  { id: NeuralIconCategoryId; label: string }
> = {
  action: { id: 'action', label: 'Actions' },
  navigation: { id: 'navigation', label: 'Navigation' },
  status: { id: 'status', label: 'Status' },
  media: { id: 'media', label: 'Media' },
  system: { id: 'system', label: 'System' },
};

const neuralIconsSource = readFileSync(
  resolve(process.cwd(), '../../packages/ui/src/icon/neural-icons.ts'),
  'utf-8',
);

const registryBlockMatch = neuralIconsSource.match(
  /export const NEURAL_LUCIDE_ICON_REGISTRY\s*=\s*\{([\s\S]*?)\}\s*as const/,
);

const registryBlock = registryBlockMatch?.[1] ?? '';

const entryPattern =
  /(?:'([^']+)'|([a-z0-9-]+)):\s*\{\s*category:\s*'([^']+)',\s*label:\s*'([^']+)',\s*description:\s*'([^']+)',?\s*\}/g;

const parsedIcons: NeuralIconEntry[] = [];
let match: RegExpExecArray | null;

while ((match = entryPattern.exec(registryBlock)) !== null) {
  const name = match[1] ?? match[2] ?? '';
  const category = match[3] as NeuralIconCategoryId;
  const label = match[4] ?? name;
  const description = match[5] ?? '';

  if (name && category in NEURAL_ICON_CATEGORY_META) {
    parsedIcons.push({
      name,
      category,
      categoryLabel: NEURAL_ICON_CATEGORY_META[category].label,
      label,
      description,
    });
  }
}

export const neuralIconsCatalog: NeuralIconEntry[] = parsedIcons;

export const neuralIconCategoryCounts: Record<NeuralIconCategoryId, number> = {
  action: parsedIcons.filter((i) => i.category === 'action').length,
  navigation: parsedIcons.filter((i) => i.category === 'navigation').length,
  status: parsedIcons.filter((i) => i.category === 'status').length,
  media: parsedIcons.filter((i) => i.category === 'media').length,
  system: parsedIcons.filter((i) => i.category === 'system').length,
};
