import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, ShoppingBasket } from 'lucide-react';
import type { DifficultyMode, DistractorIngredient, IngredientItem } from '../../game/types';
import { audioEngine } from '../../game/audioEngine';

interface IngredientCollectionPhaseProps {
  requiredIngredients: IngredientItem[];
  distractors: DistractorIngredient[];
  difficulty: DifficultyMode;
  disabled: boolean;
  onMistake: (reason: string) => void;
  onComplete: () => void;
}

type PantryCard =
  | { kind: 'required'; item: IngredientItem }
  | { kind: 'distractor'; item: DistractorIngredient };

export function IngredientCollectionPhase({
  requiredIngredients,
  distractors,
  difficulty,
  disabled,
  onMistake,
  onComplete,
}: IngredientCollectionPhaseProps) {
  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [typedName, setTypedName] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const pantryCards = useMemo<PantryCard[]>(() => {
    const activeDistractors =
      difficulty === 'extra_baked' ? distractors : distractors.slice(0, 2);
    const all: PantryCard[] = [
      ...requiredIngredients.map((item) => ({ kind: 'required' as const, item })),
      ...activeDistractors.map((item) => ({ kind: 'distractor' as const, item })),
    ];
    return all.sort((a, b) => {
      const scoreA = a.item.name.charCodeAt(0) * 7 + a.item.name.length * 13;
      const scoreB = b.item.name.charCodeAt(0) * 7 + b.item.name.length * 13;
      return (scoreA % 17) - (scoreB % 17);
    });
  }, [requiredIngredients, distractors, difficulty]);

  useEffect(() => {
    setCollectedIds([]);
    setTypedName('');
    setFeedback(null);
    if (!disabled) {
      window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 20);
    }
  }, [requiredIngredients, difficulty, disabled]);

  const findMatchingRequired = (raw: string): IngredientItem | undefined => {
    const normalized = raw.trim();
    if (!normalized) return undefined;
    return requiredIngredients.find((ing) => {
      if (collectedIds.includes(ing.id)) return false;
      if (difficulty === 'extra_baked') {
        return ing.name === normalized;
      }
      const lower = normalized.toLowerCase();
      return (
        ing.name.toLowerCase() === lower || ing.shortKeyword.toLowerCase() === lower
      );
    });
  };

  const trySubmitIngredient = (rawInput: string) => {
    if (disabled) return;
    const normalized = rawInput.trim();
    if (!normalized) return;

    const matchReq = findMatchingRequired(normalized);
    if (matchReq) {
      const next = [...collectedIds, matchReq.id];
      setCollectedIds(next);
      setTypedName('');
      setFeedback({ type: 'ok', text: `Grabbed ${matchReq.name} (${matchReq.quantity})!` });
      audioEngine.playIngredientPick(true);
      if (next.length === requiredIngredients.length) {
        window.setTimeout(() => onComplete(), 220);
      }
      return;
    }

    const matchDistractor = distractors.find(
      (d) => d.name.toLowerCase() === normalized.toLowerCase()
    );
    if (matchDistractor) {
      audioEngine.playIngredientPick(false);
      setTypedName('');
      setFeedback({
        type: 'err',
        text: `Whoa—${matchDistractor.name} doesn't belong in this dish! (-4s)`,
      });
      onMistake(`${matchDistractor.name} is not in this recipe`);
    }
  };

  const handleCardClick = (card: PantryCard) => {
    if (disabled) return;
    if (card.kind === 'distractor') {
      audioEngine.playIngredientPick(false);
      setFeedback({
        type: 'err',
        text: `Wrong shelf pick: ${card.item.name} ruins the batch! (-4s)`,
      });
      onMistake(`Selected distractor ${card.item.name}`);
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (collectedIds.includes(card.item.id)) return;
    const hintWord = difficulty === 'normal' ? card.item.shortKeyword : card.item.name;
    setFeedback({
      type: 'ok',
      text: `Type "${hintWord}" below to toss ${card.item.name} into your basket.`,
    });
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleInputChange = (val: string) => {
    setTypedName(val);
    const matchReq = findMatchingRequired(val);
    if (matchReq) {
      trySubmitIngredient(val);
    } else if (val.length > 0) {
      audioEngine.playKeyType(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Warm Parchment Shopping List */}
      <div className="rounded-xl border border-[#d6be9b] bg-[#f5ead6] p-5 text-[#2a1a12] shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d8c19e] pb-3">
          <div className="flex items-center gap-2">
            <ShoppingBasket className="h-5 w-5 text-[#9c4e18]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-bold">Pantry Shopping List</h3>
              <p className="text-xs text-[#6a4c36]">
                {difficulty === 'normal'
                  ? 'Type any ingredient keyword (like "flour" or "egg")—watch out for decoy jars!'
                  : 'Type the exact full name of each ingredient. Avoid decoy jars!'}
              </p>
            </div>
          </div>
          <span className="font-mono-tabular text-sm font-bold text-[#1f6b47]">
            {collectedIds.length}/{requiredIngredients.length} in basket
          </span>
        </div>

        <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
          {requiredIngredients.map((ing) => {
            const done = collectedIds.includes(ing.id);
            return (
              <li
                key={ing.id}
                className={`flex items-center justify-between border-b border-[#e5d2b3] py-1.5 ${
                  done ? 'text-[#6c7b6f] line-through opacity-75' : 'text-[#2a1a12]'
                }`}
              >
                <span className="font-semibold">
                  {ing.name}
                  {!done && difficulty === 'normal' && (
                    <span className="ml-1.5 font-mono text-xs font-normal text-[#8b4c1b]">
                      [{ing.shortKeyword}]
                    </span>
                  )}
                </span>
                <span className="font-mono-tabular text-xs text-[#6a4c36]">{ing.quantity}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Typing Input for Collection */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          trySubmitIngredient(typedName);
        }}
        className="rounded-xl border border-[#5c3e2c] bg-[#211510] p-4"
      >
        <label
          htmlFor="ingredient-type-input"
          className="mb-2 block text-xs font-semibold text-[#f1c47b]"
        >
          {difficulty === 'normal'
            ? 'Type Short Keyword or Ingredient Name'
            : 'Type Exact Ingredient Name'}
        </label>
        <div className="flex gap-2">
          <input
            ref={inputRef}
            id="ingredient-type-input"
            data-testid="ingredient-input"
            type="text"
            value={typedName}
            disabled={disabled}
            autoComplete="off"
            spellCheck={false}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder={
              difficulty === 'normal'
                ? `e.g. ${requiredIngredients[0]?.shortKeyword ?? 'flour'}...`
                : `e.g. ${requiredIngredients[0]?.name ?? 'All-Purpose Flour'}...`
            }
            className="flex-1 rounded-lg border border-[#614431] bg-[#140c09] px-4 py-2.5 font-mono text-sm text-[#fff5e8] placeholder-[#755e4d] focus:border-[#e6a64c] focus:outline-none"
          />
          <button
            type="submit"
            disabled={disabled || !typedName.trim()}
            className="rounded-lg bg-[#d98b34] px-4 py-2.5 text-xs font-bold text-[#170e09] hover:bg-[#e89c46] disabled:opacity-40"
          >
            Grab
          </button>
        </div>

        {feedback && (
          <div
            className={`mt-2.5 flex items-center gap-2 text-xs font-medium ${
              feedback.type === 'ok' ? 'text-emerald-300' : 'text-red-300'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </form>

      {/* Pantry Shelf Items */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {pantryCards.map((card) => {
          const isCollected =
            card.kind === 'required' && collectedIds.includes(card.item.id);
          return (
            <button
              key={card.item.id}
              type="button"
              disabled={disabled || isCollected}
              onClick={() => handleCardClick(card)}
              data-testid={`pantry-item-${card.item.id}`}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                isCollected
                  ? 'border-emerald-600/50 bg-emerald-950/30 opacity-55'
                  : 'border-[#4a3223] bg-[#241712] hover:border-[#e6a64c] hover:bg-[#2d1d17]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold text-[#fff5e8]">{card.item.name}</div>
                {isCollected && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                )}
              </div>
              <div className="mt-1 text-[11px] text-[#bda68c]">
                {card.item.category} · {card.item.quantity} · {card.item.prepType}
              </div>
              {card.kind === 'required' && difficulty === 'normal' && !isCollected && (
                <div className="mt-2 font-mono text-[11px] text-[#f1c47b]">
                  Type &ldquo;{card.item.shortKeyword}&rdquo;
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
