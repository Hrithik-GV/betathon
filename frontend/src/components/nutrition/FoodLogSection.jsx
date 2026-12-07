import { Trash2 } from 'lucide-react';
import { MEAL_CATEGORIES } from '../../utilities/nutritionModel';

export function FoodLogSection({ entriesByMeal, onRemoveEntry }) {
  return (
    <section
      aria-label="Daily Food Log"
      className="border border-[#202420]/15 bg-[#F5F3ED]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#202420]/15 px-5 py-3.5">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#595E59]">
            Categorized Intake Ledger
          </div>
          <h2 className="mt-1 font-serif text-2xl font-normal text-[#202420]">
            Daily Food Log
          </h2>
        </div>
        <span className="text-[11px] text-[#595E59]">
          Breakfast · Lunch · Dinner · Snacks
        </span>
      </div>

      <div className="divide-y divide-[#202420]/15">
        {MEAL_CATEGORIES.map((category) => {
          const items = entriesByMeal[category.id] || [];
          const categoryCalories = items.reduce(
            (sum, item) => sum + Math.round((item.calories || 0) * (item.servings || 1)),
            0
          );

          return (
            <div key={category.id} className="px-5 py-4">
              {/* Meal Category Header */}
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[10px] text-[#7E827D]">{category.code}</span>
                  <h3 className="font-serif text-lg font-normal text-[#202420]">
                    {category.label}
                  </h3>
                </div>
                <div className="tabular-nums text-xs text-[#595E59]">
                  <span className="font-semibold text-[#202420]">{categoryCalories}</span> kcal
                  <span className="mx-1.5 text-[#202420]/25">·</span>
                  <span>
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              {/* Empty State vs Logged Entries */}
              {items.length === 0 ? (
                <p className="mt-2 border-l border-[#202420]/15 pl-3 text-xs text-[#7E827D]">
                  No entries recorded for {category.label.toLowerCase()}. Use Scan Meal or Scan Packaged Food to log intake.
                </p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#202420]/12 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#595E59]">
                        <th className="py-1.5 pr-4">Item</th>
                        <th className="px-3 py-1.5">Calories</th>
                        <th className="px-3 py-1.5">P / C / F (g)</th>
                        <th className="px-3 py-1.5">Fibre / Sugar / Na</th>
                        <th className="py-1.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#202420]/10">
                      {items.map((item) => {
                        const s = item.servings || 1;
                        return (
                          <tr key={item.entryId}>
                            <td className="py-2.5 pr-4">
                              <div className="font-medium text-[#202420]">{item.name}</div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#595E59]">
                                <span>
                                  {s}× {item.servingLabel}
                                </span>
                                {item.isMockData && (
                                  <span className="font-mono uppercase tracking-wider text-[#9A6E1F]">
                                    Mock Sample
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 tabular-nums font-semibold text-[#202420]">
                              {Math.round(item.calories * s)} kcal
                            </td>
                            <td className="px-3 py-2.5 tabular-nums text-[#202420]">
                              {(item.protein_g * s).toFixed(1)} / {(item.carbs_g * s).toFixed(1)} /{' '}
                              {(item.fats_g * s).toFixed(1)}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums text-[#595E59]">
                              {item.fibre_g === null || item.fibre_g === undefined
                                ? 'Not Available'
                                : `${(item.fibre_g * s).toFixed(1)}g`}{' '}
                              ·{' '}
                              {item.sugar_g === null || item.sugar_g === undefined
                                ? 'Not Available'
                                : `${(item.sugar_g * s).toFixed(1)}g`}{' '}
                              ·{' '}
                              {item.sodium_mg === null || item.sodium_mg === undefined
                                ? 'Not Available'
                                : `${Math.round(item.sodium_mg * s)}mg`}
                            </td>
                            <td className="py-2.5 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() => onRemoveEntry(item.entryId)}
                                className="inline-flex items-center gap-1 border border-[#202420]/15 px-2 py-1 text-[10px] font-medium text-[#595E59] hover:border-[#B84F38] hover:text-[#B84F38]"
                                aria-label={`Remove ${item.name}`}
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                                <span className="hidden sm:inline">Remove</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
