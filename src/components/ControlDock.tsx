import React from 'react';
import { ChevronDown, ChevronUp, Compass, Moon, Sun, Waves } from 'lucide-react';
import { DistrictData } from '../types/district';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  showRivers: boolean;
  onToggleRivers: () => void;
  onResetCamera: () => void;
  spotlightDistricts: DistrictData[];
  selectedDistrictId: string | null;
  onSelectDistrict: (district: DistrictData) => void;
  isSoftwareGl: boolean;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  collapsed,
  onToggleCollapsed,
  theme,
  onToggleTheme,
  showRivers,
  onToggleRivers,
  onResetCamera,
  spotlightDistricts,
  selectedDistrictId,
  onSelectDistrict,
  isSoftwareGl,
}) => {
  const dockSurface = isSoftwareGl
    ? 'bg-white/95 dark:bg-[#0F1824]/95'
    : 'bg-white/88 dark:bg-[#0F1824]/86 backdrop-blur-lg';

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
      {/* Collapse / Expand Toggle */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        className={`pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-stone-300/80 dark:border-white/15 text-[11px] font-medium text-stone-700 dark:text-slate-300 shadow-sm hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${dockSurface}`}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>নিয়ন্ত্রণ দেখুন</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>নিয়ন্ত্রণ লুকান</span>
          </>
        )}
      </button>

      {/* Main Dock Bar */}
      {!collapsed && (
        <div
          className={`pointer-events-auto flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 px-3 py-2 rounded-2xl border border-stone-300/80 dark:border-white/15 shadow-xl ${dockSurface}`}
        >
          {/* Quick Spotlight Districts */}
          <div className="flex items-center gap-1 pr-2 border-r border-stone-200 dark:border-white/12 overflow-x-auto max-w-[60vw] sm:max-w-none">
            {spotlightDistricts.map((d) => {
              const active = d.id === selectedDistrictId;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onSelectDistrict(d)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'text-stone-700 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10'
                  }`}
                >
                  {d.nameBn}
                </button>
              );
            })}
          </div>

          {/* Viewport Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onResetCamera}
              title="সম্পূর্ণ বাংলাদেশের ৩ডি মানচিত্র দেখুন"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>সম্পূর্ণ মানচিত্র</span>
            </button>

            <button
              type="button"
              onClick={onToggleRivers}
              title="প্রধান নদ-নদী দেখান বা লুকান"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showRivers
                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                  : 'text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-white/10'
              }`}
            >
              <Waves className="h-3.5 w-3.5" />
              <span>নদ-নদী</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'হালকা থিমে যান' : 'গাঢ় থিমে যান'}
              aria-label={theme === 'dark' ? 'হালকা থিমে যান' : 'গাঢ় থিমে যান'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>হালকা</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-700" />
                  <span>গাঢ়</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
