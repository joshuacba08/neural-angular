import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { knowledgeFolder, readJson, type Domain } from './knowledge.ts';

export interface Recipe {
  id: string;
  title: string;
  description: string;
  domains: Domain[];
  file: string;
  /** Steps outside the component, such as styles and providers. */
  setup: string[];
}

const folder = join(knowledgeFolder, 'recipes');

/** Recipes that only need the given domains. */
export function listRecipes(domains: readonly Domain[]): Recipe[] {
  const recipes = readJson<Recipe[]>(join(folder, 'index.json')) ?? [];
  return recipes.filter((recipe) =>
    recipe.domains.every((domain) => domains.includes(domain)),
  );
}

export function recipeCode(recipe: Recipe): string {
  return readFileSync(join(folder, recipe.file), 'utf8').trimEnd();
}
