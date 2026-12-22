import React, { useMemo, useState } from "react";
import { ArrowRight, Check, Plus, Search } from "lucide-react";
import type { PhysicsDomainId } from "../types";
import { BLUEPRINT_MODULES, PHYSICS_GAPS } from "../data/scientificCatalog";

interface PhysicsGapsViewProps {
  selectedModuleIds: string[];
  onToggleModule: (moduleId: string) => void;
  onOpenBlueprint: () => void;
}

export const PhysicsGapsView: React.FC<PhysicsGapsViewProps> = ({
  selectedModuleIds,
  onToggleModule,
  onOpenBlueprint,
}) => {
  const [activeId, setActiveId] = useState<PhysicsDomainId>("quantum_thermo");
  const [query, setQuery] = useState("");

  const filteredGaps = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PHYSICS_GAPS;
    return PHYSICS_GAPS.filter(
      (item) =>
        item.domain.toLowerCase().includes(q) ||
        item.headline.toLowerCase().includes(q) ||
        item.whatIsMissed.toLowerCase().includes(q) ||
        item.currentAssumption.toLowerCase().includes(q)
    );
  }, [query]);

  const activeGap =
    filteredGaps.find((g) => g.id === activeId) ?? filteredGaps[0] ?? PHYSICS_GAPS[0];

  const linkedModules = BLUEPRINT_MODULES.filter((m) =>
    activeGap.linkedBlueprintModuleIds.includes(m.id)
  );

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-8">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Cross-Disciplinary Gap Matrix</span>
            <span aria-hidden="true">·</span>
            <span>2016–2026 STEM Literature Audit</span>
            <span aria-hidden="true">·</span>
            <span>Sub-Atomic to Cellular Scales</span>
          </div>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">
            What Humans &amp; Static AI Models Are Missing in Protein Folding
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Explore the unmodeled physical and mathematical mechanisms across six foundational
            disciplines that govern folding speed, transition pathways, and environmental
            sensitivity—and wire remedies directly into your simulation blueprint.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter mechanisms or equations..."
              aria-label="Filter physics gaps"
              className="w-64 rounded-md border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onOpenBlueprint}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Open ML Blueprint ({selectedModuleIds.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[330px_minmax(0,1fr)]">
        {/* Left Navigation Index */}
        <nav aria-label="Physics and mathematics domains" className="space-y-2">
          {filteredGaps.map((item, idx) => {
            const isSelected = item.id === activeGap.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  isSelected
                    ? "border-blue-600 bg-blue-50/40"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>0{idx + 1}. {item.timescale}</span>
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">
                  {item.domain}
                </div>
                <div className="mt-1 text-xs leading-snug text-slate-600">
                  {item.headline}
                </div>
              </button>
            );
          })}
          {filteredGaps.length === 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No matching disciplines for &ldquo;{query}&rdquo;. Clear the search filter to view all
              six domains.
            </div>
          )}
        </nav>

        {/* Right Detailed Scientific Dossier */}
        <article className="rounded-lg border border-slate-200 bg-white p-6 lg:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-blue-700">{activeGap.domain}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{activeGap.scale}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{activeGap.timescale}</span>
          </div>

          <h2 className="mt-2 text-2xl font-semibold text-slate-900">
            {activeGap.headline}
          </h2>

          {/* Side-by-Side Comparison: Assumption vs Reality */}
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold text-slate-700">
                Standard Model Assumption
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {activeGap.currentAssumption}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold text-teal-700">
                What Current Folding Models Miss
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-800">
                {activeGap.whatIsMissed}
              </p>
            </div>
          </div>

          {/* Governing Equation */}
          <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4">
            <div className="text-[11px] font-semibold text-slate-600">
              Governing Mathematical Formulation
            </div>
            <div className="mt-2 overflow-x-auto font-mono text-sm font-medium text-slate-900">
              {activeGap.governingEquation}
            </div>
            <p className="mt-2 text-xs text-slate-600">{activeGap.equationNotes}</p>
          </div>

          {/* 2016-2026 Empirical Milestones */}
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-slate-900">
              Key 2016–2026 Empirical &amp; Theoretical Milestones
            </h3>
            <ul className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
              {activeGap.empiricalMilestones.map((m, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                >
                  <span className="mt-1 font-mono text-xs text-slate-400">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Linked Software / ML Architecture Remedies */}
          <div className="mt-7 border-t border-slate-200 pt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Recommended Software / AI-ML Architecture Remedies
              </h3>
              <span className="text-xs text-slate-500">
                Toggle modules directly into your blueprint stack
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
              {linkedModules.map((mod) => {
                const isAdded = selectedModuleIds.includes(mod.id);
                return (
                  <div
                    key={mod.id}
                    className="flex flex-col justify-between rounded-md border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900">{mod.name}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {mod.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-200/70">
                      <span className="font-mono text-[11px] text-slate-500">
                        Compute tier: {mod.computeCost}/10
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleModule(mod.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          isAdded
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-slate-900 text-white hover:bg-slate-800"
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            In Blueprint
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Add to Blueprint
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
