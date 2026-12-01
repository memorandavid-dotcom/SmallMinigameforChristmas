import { useState } from 'react';
import { X, ChefHat, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { RECIPES } from '../../game/recipes';
import type { DifficultyMode, Recipe } from '../../game/types';

interface RecipeCollectionModalProps {
  selectedRecipeId: string;
  difficulty: DifficultyMode;
  clearedRecipeIds: string[];
  onSelectAndPlay: (recipe: Recipe) => void;
  onClose: () => void;
}

export function RecipeCollectionModal({
  selectedRecipeId,
  difficulty,
  clearedRecipeIds,
  onSelectAndPlay,
  onClose,
}: RecipeCollectionModalProps) {
  const [tierFilter, setTierFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visibleRecipes = RECIPES.filter((r) =>
    tierFilter === 'all' ? true : r.difficultyTier === tierFilter
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recipe Collection"
      data-testid="recipe-collection-dialog"
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#120b08]/95"
    >
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-20 border-b border-[#402b1e] bg-[#1a110d] px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ChefHat className="h-5 w-5 text-[#f1c47b]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-[#fff5e8] sm:text-2xl">
                Santa&apos;s Recipe Book
              </h2>
              <p className="text-xs text-[#bfa78d]">
                {RECIPES.length} holiday dishes · Scroll to browse all recipes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1 rounded-lg border border-[#4a3223] bg-[#140d0a] p-1 sm:flex">
              {([
                { id: 'all', label: 'All' },
                { id: 1, label: 'Quick' },
                { id: 2, label: 'Classic' },
                { id: 3, label: 'Feast' },
              ] as const).map((t) => (
                <button
                  key={String(t.id)}
                  type="button"
                  onClick={() => setTierFilter(t.id)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    tierFilter === t.id
                      ? 'bg-[#d98b34] text-[#170e09]'
                      : 'text-[#cbb59d] hover:text-[#fff5e8]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Recipe Collection"
              className="flex items-center gap-1.5 rounded-lg border border-[#4f3526] bg-[#261913] px-3 py-2 text-xs font-semibold text-[#e6d3bc] hover:bg-[#35231b]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>
        </div>
      </div>

      {/* Naturally Flowing Scrollable Recipe Grid */}
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center gap-1 overflow-x-auto pb-1 sm:hidden">
          {([
            { id: 'all', label: 'All' },
            { id: 1, label: 'Quick' },
            { id: 2, label: 'Classic' },
            { id: 3, label: 'Feast' },
          ] as const).map((t) => (
            <button
              key={String(t.id)}
              type="button"
              onClick={() => setTierFilter(t.id)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold ${
                tierFilter === t.id
                  ? 'bg-[#d98b34] text-[#170e09]'
                  : 'border border-[#4a3223] bg-[#1a110d] text-[#cbb59d]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleRecipes.map((recipe) => {
            const isCleared = clearedRecipeIds.includes(recipe.id);
            const isSelected = recipe.id === selectedRecipeId;
            const isExpanded = expandedId === recipe.id;
            const estTime = recipe.estimatedTimeSec[difficulty];
            const arrivalTime = recipe.santaArrivalSec[difficulty];

            return (
              <article
                key={recipe.id}
                data-testid={`recipe-card-${recipe.id}`}
                className={`scroll-mt-24 flex flex-col overflow-hidden rounded-xl border bg-[#201510] ${
                  isSelected ? 'border-[#e6a64c]' : 'border-[#442e20]'
                }`}
              >
                <div className="relative h-48 w-full overflow-hidden bg-[#140d0a]">
                  <img
                    src={recipe.imagePath}
                    alt={recipe.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-4 py-3">
                    <div className="text-xs font-medium text-[#f1c47b]">
                      Tier {recipe.difficultyTier} · {recipe.ingredients.length} Ingredients
                      {isCleared ? ' · Served' : ''}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#fff5e8]">
                      {recipe.name}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-3">
                    <p className="text-sm leading-relaxed text-[#dfd0bc]">
                      {recipe.description}
                    </p>

                    <div className="flex items-center gap-2 text-xs text-[#bfa78d] font-mono-tabular">
                      <Clock className="h-3.5 w-3.5 text-[#f1c47b]" aria-hidden="true" />
                      <span>
                        Prep ~{estTime}s · Santa arrives in {arrivalTime}s
                      </span>
                    </div>

                    <div className="border-t border-[#382419] pt-2.5 text-xs text-[#c5b099]">
                      <span className="font-semibold text-[#f3e4d0]">Pantry items: </span>
                      {recipe.ingredients.map((i) => i.name).join(', ')}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : recipe.id)}
                      className="flex items-center gap-1 text-xs font-semibold text-[#f1c47b] hover:underline"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hide kitchen notes</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View kitchen notes</span>
                        </>
                      )}
                    </button>

                    {isExpanded && (
                      <div className="space-y-1.5 border-t border-[#382419] pt-2.5 text-xs text-[#d6c3ac]">
                        <div>
                          <strong className="text-[#fff5e8]">Cooking Stations: </strong>
                          {recipe.cookingSteps.map((s) => s.title).join(' → ')}
                        </div>
                        <div>
                          <strong className="text-[#fff5e8]">Plating: </strong>
                          {recipe.platingSteps.map((p) => p.layerLabel).join(' + ')}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectAndPlay(recipe)}
                    data-testid={`cook-recipe-${recipe.id}`}
                    className="mt-4 w-full rounded-lg bg-[#d98b34] px-4 py-2.5 text-sm font-bold text-[#170e09] transition-colors hover:bg-[#e89c46]"
                  >
                    Bake {recipe.name}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
