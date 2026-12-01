# Santa's Secret Kitchen

A single-player browser-based typing, cooking, and stealth survival game. Whip up Santa's midnight treat across seven kitchen phases, nail timing-based stove skill checks, and slip out of sight before Santa walks through the doorway.

---

## Gameplay Overview

Every shift races against Santa's arrival clock across **7 sequential phases**:

1. **Recipe Discovery** — Read tonight's order and type the recipe briefing to unlock the pantry.
2. **Ingredient Collection** — Gather required ingredients by typing short keywords (Normal Mode) or exact ingredient names (Extra Baked Mode) while avoiding decoy items.
3. **Ingredient Preparation** — Chop, measure, crack, and melt ingredients on the chopping board (`3` streamlined steps in Normal Mode, full ingredient list in Extra Baked).
4. **Mixing & Combining** — Follow multi-stage mixing instructions before firing up the stove.
5. **Cooking Skill Checks** — Hit rotating stove timing zones (`Space` or click) across stirring, whisking, frying, flipping, and baking stations. Landing **Perfect** hits awards `+1.5s` on Santa's clock; **Critical** misses trigger kitchen complications and cost time.
6. **Plating & Presentation** — Layer garnishes and presentation details onto the dish.
7. **Final Serving** — Type the final serving prompt to place the meal on the hearth table before Santa arrives.

---

## Difficulty Modes & Recipes

### Difficulty Modes
- **Normal Mode** (`1.0x` mode multiplier)
  - Short 2–4 word kitchen prompts, 3 prep steps, and keyword ingredient matching.
  - Forgiving capitalization and optional trailing punctuation, plus a toggleable next-word hint.
  - Wider stove skill-check zones and a more relaxed arrival timer.
- **Extra Baked Mode** (`1.35x` mode multiplier + `100` completion bonus)
  - Detailed multi-clause culinary instructions and full prep list.
  - Exact capitalization, spelling, and punctuation required.
  - Narrower, faster stove gauges and tighter Santa patrol timings.

### Recipes & Tiers
| Dish | Tier | Tier Multiplier | Ingredients |
| --- | --- | --- | --- |
| **Santa's Ultimate Christmas Cookies** | Tier 1 (Quick) | `1.00x` | 5 |
| **North Pole Hot Chocolate** | Tier 1 (Quick) | `1.00x` | 5 |
| **Santa's Secret Cinnamon Pancakes** | Tier 2 (Classic) | `1.15x` | 5 |
| **Reindeer Special Gingerbread Cake** | Tier 2 (Classic) | `1.15x` | 5 |
| **Christmas Roast Dinner** | Tier 3 (Feast) | `1.30x` | 5 |

---

## Stealth & Hiding Mechanics

Santa's footsteps progress from **Quiet outside** → **Footsteps in the snow** → **Sleigh bells near** → **Santa at the door!**
- Press **`Tab`** or **`1`–`4`** (or click a spot in the Hiding Spots panel) to duck behind cover:
  - `[1]` Behind Kitchen Counter
  - `[2]` Inside Pantry
  - `[3]` Behind Refrigerator
  - `[4]` Inside Storage Cabinet
- Staying visible when Santa checks the doorway ends the run immediately. Hiding consumes breath stamina and pauses cooking while Santa's arrival timer keeps running.

---

## Scoring Criteria & Leaderboard

### Base Performance Score (`0–1000` pts on victory; capped at `480` pts on defeat)
- **Typing Accuracy & Craft (`350` pts)** — Weighted by overall accuracy, first-attempt precision, and mistake penalties.
- **Speed & Rhythm (`200` pts)** — WPM gated by accuracy alongside word-to-word consistency.
- **Cooking & Ingredients (`200` pts)** — Average stove skill-check score minus decoy ingredient penalties.
- **Plating Quality (`150` pts)** — Precision during final plating steps.
- **Stealth & Time Margin (`100` pts)** — Stealth rating plus remaining time on Santa's clock.

### Difficulty-Scaled Final Score
Higher difficulty earns a higher final score:
- `Total Multiplier = Mode Multiplier × Tier Multiplier`
  - **Normal · Tier 1**: `1.00x` (max `1,000` pts)
  - **Normal · Tier 2**: `1.15x` (max `1,150` pts)
  - **Normal · Tier 3**: `1.30x` (max `1,300` pts)
  - **Extra Baked · Tier 1**: `1.35x` + `100` bonus (max `1,450` pts)
  - **Extra Baked · Tier 2**: `1.55x` + `100` bonus (max `1,650` pts)
  - **Extra Baked · Tier 3**: `1.76x` + `100` bonus (max `1,860` pts)

Chef grades (**S+**, **S**, **A**, **B**, **C**, **D**) evaluate base performance, while the final outputted score scales with recipe tier and shift difficulty. At the end of every run, players are prompted for their name to record their score on the **Kitchen Leaderboard** (persisted locally in `localStorage`).

---

## Controls

- **Title Screen**: `Enter` or `Space` to start immediately.
- **Typing Phases**: Keyboard input (`Backspace` to fix typos).
- **Cooking Skill Checks**: `Space` (or click **Strike on Gold**).
- **Stealth**: `Tab` to toggle quick hide, or `1`–`4` (`Alt+1`–`4` while typing) to pick a hiding spot.
- **Pause**: `Esc` to pause or resume.

---

## Tech Stack & Project Structure

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, HTML5 Canvas 2D, Web Audio API (procedural holiday synth & kitchen SFX).
- **Key Files**:
  - `src/game/recipes.ts` — 5 holiday recipes, ingredients, skill-check stations, and plating steps.
  - `src/game/typingEngine.ts` — Character-level evaluation, Normal vs Extra Baked rules, and 12 typing metrics.
  - `src/game/skillCheckEngine.ts` — Rotating dial zone generation and hit grading.
  - `src/game/stealthEngine.ts` — Santa alert state machine, doorway checks, and hiding stamina.
  - `src/game/rankingEngine.ts` — Difficulty-scaled scoring formula and grade calculation.
  - `src/game/storage.ts` — Local profile, leaderboard entries, achievements, and career statistics.
  - `src/game/audioEngine.ts` — Procedural Web Audio music & sound effects.

---

## Development & Testing

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Run unit tests for game engines
npx tsx --test src/game/gameLogic.test.ts

# Production build
npm run build
```
