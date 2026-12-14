import React, { useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { DISTRICTS_DATA, DIVISIONS } from '../data/districtsData';
import { DistrictData, DivisionId } from '../types/district';
import { formatBnNumber, formatBnPercent, toBnDigits } from '../utils/bengaliFormat';

interface SidebarProps {
  isOpen: boolean;
  isSoftwareGl: boolean;
  selectedDistrictId: string | null;
  activeDivision: DivisionId | 'all';
  onChangeDivision: (division: DivisionId | 'all') => void;
  onSelectDistrict: (district: DistrictData) => void;
  onClose: () => void;
}

const DIVISION_LIST: Array<{ id: DivisionId | 'all'; label: string }> = [
  { id: 'all', label: 'সব (৬৪)' },
  { id: 'dhaka', label: 'ঢাকা' },
  { id: 'chattogram', label: 'চট্টগ্রাম' },
  { id: 'sylhet', label: 'সিলেট' },
  { id: 'rangpur', label: 'রংপুর' },
  { id: 'rajshahi', label: 'রাজশাহী' },
  { id: 'khulna', label: 'খুলনা' },
  { id: 'barishal', label: 'বরিশাল' },
  { id: 'mymensingh', label: 'ময়মনসিংহ' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  isSoftwareGl,
  selectedDistrictId,
  activeDivision,
  onChangeDivision,
  onSelectDistrict,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filteredDistricts = useMemo(() => {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    return DISTRICTS_DATA.filter((d) => {
      const matchesDiv = activeDivision === 'all' || d.division === activeDivision;
      if (!matchesDiv) return false;
      if (!q) return true;
      return (
        d.nameBn.includes(trimmed) ||
        d.nameEn.toLowerCase().includes(q) ||
        d.divisionNameBn.includes(trimmed) ||
        d.divisionNameEn.toLowerCase().includes(q) ||
        d.landmarkBn.includes(trimmed) ||
        d.agriculture.famousCrops.some((c) => c.toLowerCase().includes(q)) ||
        d.agriculture.newCrops.some((c) => c.toLowerCase().includes(q)) ||
        d.agriculture.crops.some((c) => c.nameBn.includes(trimmed))
      );
    }).sort((a, b) => Number(b.featured) - Number(a.featured) || a.nameBn.localeCompare(b.nameBn, 'bn'));
  }, [query, activeDivision]);

  if (!isOpen) return null;

  const glassClass = isSoftwareGl
    ? 'bg-white/96 dark:bg-[#0D1520]/96'
    : 'bg-white/88 dark:bg-[#0D1520]/86 backdrop-blur-xl';

  return (
    <aside
      aria-label="বাংলাদেশের ৬৪ জেলার তালিকা"
      className={`fixed top-16 bottom-0 left-0 z-30 w-full sm:w-[360px] border-r border-stone-200/80 dark:border-white/12 shadow-2xl flex flex-col ${glassClass}`}
    >
      <div className="shrink-0 px-5 pt-5 pb-4 border-b border-stone-200/75 dark:border-white/10 space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bengali text-lg font-semibold text-stone-900 dark:text-white">
              জেলা তালিকা
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400">
              ৬৪ জেলার মধ্যে {toBnDigits(filteredDistricts.length)}টি প্রদর্শিত
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="জেলা তালিকা বন্ধ করুন"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 dark:text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="জেলা বা ফসলের নাম লিখুন (যেমন: দিনাজপুর, জিরা, আলু)..."
            aria-label="বাংলাদেশের জেলা বা ফসল খুঁজুন"
            className="w-full rounded-lg border border-stone-200 dark:border-white/12 bg-stone-50 dark:bg-white/[0.04] pl-9 pr-8 py-2 text-sm text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="অনুসন্ধান মুছে ফেলুন"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Division Filter Buttons */}
        <div className="flex flex-wrap gap-1.5">
          {DIVISION_LIST.map((div) => {
            const active = activeDivision === div.id;
            return (
              <button
                key={div.id}
                type="button"
                onClick={() => onChangeDivision(div.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-100 dark:bg-white/[0.05] text-stone-600 dark:text-slate-300 hover:bg-stone-200 dark:hover:bg-white/10'
                }`}
              >
                {div.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Districts List */}
      <div className="flex-1 overflow-y-auto atlas-scroll p-3 space-y-1">
        {filteredDistricts.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <p className="text-sm font-medium text-stone-700 dark:text-slate-300">
              কোনো জেলা পাওয়া যায়নি
            </p>
            <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
              অনুসন্ধান মুছে ফেলুন অথবা &lsquo;সব (৬৪)&rsquo; বিভাগ নির্বাচন করুন।
            </p>
          </div>
        ) : (
          filteredDistricts.map((district) => {
            const isSelected = district.id === selectedDistrictId;
            const divMeta = DIVISIONS[district.division];
            return (
              <button
                key={district.id}
                type="button"
                onClick={() => {
                  onSelectDistrict(district);
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`w-full text-left rounded-xl px-3.5 py-2.5 transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-emerald-600/12 dark:bg-emerald-500/15 border border-emerald-600/40 dark:border-emerald-400/40'
                    : 'border border-transparent hover:bg-stone-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bengali font-semibold text-sm text-stone-900 dark:text-white truncate">
                      {district.nameBn}
                    </span>
                    {district.featured && (
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                        প্রধান জেলা
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate mt-0.5 font-mono-tabular">
                    {divMeta.nameBn} · {formatBnNumber(district.areaKm2)} বর্গ কিমি · অপচয়{' '}
                    {formatBnPercent(district.agriculture.weightedLossPercent)}
                  </div>
                </div>
                <MapPin
                  className={`h-4 w-4 shrink-0 ${
                    isSelected
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-stone-400 dark:text-slate-500'
                  }`}
                />
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
