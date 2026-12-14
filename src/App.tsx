import { useCallback, useEffect, useMemo, useState } from 'react';
import { Compass } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { DistrictDetails } from './components/DistrictDetails';
import { MapComponent } from './components/MapComponent';
import { Sidebar } from './components/Sidebar';
import { DISTRICTS_BY_ID, DISTRICTS_DATA } from './data/districtsData';
import { DistrictData, DivisionId } from './types/district';

const NAV_DIVISIONS: Array<{ id: DivisionId | 'all'; label: string }> = [
  { id: 'all', label: 'সকল বিভাগ' },
  { id: 'dhaka', label: 'ঢাকা' },
  { id: 'chattogram', label: 'চট্টগ্রাম' },
  { id: 'sylhet', label: 'সিলেট' },
  { id: 'rangpur', label: 'রংপুর' },
];

const SPOTLIGHT_IDS = ['dhaka', 'dinajpur', 'chattogram', 'sylhet', 'coxs_bazar', 'rajshahi', 'khulna'];

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictData | null>(null);
  const [activeDivision, setActiveDivision] = useState<DivisionId | 'all'>('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showRivers, setShowRivers] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [isSoftwareGl, setIsSoftwareGl] = useState(false);

  const spotlightDistricts = useMemo(
    () =>
      SPOTLIGHT_IDS.map((id) => DISTRICTS_BY_ID[id]).filter((d): d is DistrictData => Boolean(d)),
    [],
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Keyboard shortcuts: H to toggle dock, Escape to close panels
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'Escape') {
        if (selectedDistrict) {
          setSelectedDistrict(null);
        } else if (sidebarOpen) {
          setSidebarOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDistrict, sidebarOpen]);

  const handleSelectDistrict = useCallback((district: DistrictData | null) => {
    setSelectedDistrict(district);
  }, []);

  const handleSelectDistrictById = useCallback((id: string) => {
    const found = DISTRICTS_BY_ID[id] ?? DISTRICTS_DATA[0];
    if (found) setSelectedDistrict(found);
  }, []);

  const handleChangeDivision = useCallback((div: DivisionId | 'all') => {
    setActiveDivision(div);
    setSelectedDistrict(null);
  }, []);

  const handleResetOverview = useCallback(() => {
    setSelectedDistrict(null);
    setActiveDivision('all');
    setResetSignal((n) => n + 1);
  }, []);

  return (
    <div className="relative flex flex-col h-screen w-screen overflow-hidden bg-[#F3F1EC] dark:bg-[#0B1117] text-stone-900 dark:text-slate-100">
      {/* Top Bar (3-zone contract: Wordmark — 5 Nav Links — 1 Primary Action) */}
      <header className="relative z-40 h-16 shrink-0 flex items-center justify-between gap-8 px-5 sm:px-8 border-b border-stone-200/80 dark:border-white/10 bg-[#F3F1EC]/90 dark:bg-[#0B1117]/90">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            handleResetOverview();
          }}
          className="font-bengali text-lg font-bold tracking-tight text-stone-900 dark:text-white whitespace-nowrap shrink-0"
        >
          বাংলাদেশ ৩ডি কৃষি মানচিত্র
        </a>

        {/* Zone 2: Clean Single-Line Division Nav Links */}
        <nav
          aria-label="বিভাগভিত্তিক দ্রুত নির্বাচন"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_DIVISIONS.map((item) => {
            const active = activeDivision === item.id && !selectedDistrict;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChangeDivision(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-emerald-700 dark:hover:text-emerald-400 ${
                  active
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-stone-600 dark:text-slate-300'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[1.5px] bg-emerald-600 dark:bg-emerald-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>{sidebarOpen ? 'তালিকা বন্ধ করুন' : 'জেলা তালিকা'}</span>
          </button>
        </div>
      </header>

      {/* Main 3D Map Viewport */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        <MapComponent
          selectedDistrict={selectedDistrict}
          activeDivision={activeDivision}
          theme={theme}
          showRivers={showRivers}
          resetSignal={resetSignal}
          onSelectDistrict={handleSelectDistrict}
          onSoftwareGlDetected={setIsSoftwareGl}
        />

        {/* Quiet Editorial Intro Anchor (Top-Left, non-blocking) */}
        {!selectedDistrict && !sidebarOpen && (
          <div className="pointer-events-none absolute top-5 left-5 sm:left-8 z-10 max-w-xs sm:max-w-sm">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              বাংলাদেশ · ৬৪ জেলা · ৮ বিভাগ · ২০২৬ কৃষি হিসাব
            </p>
            <h1 className="font-bengali text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-white mt-1 text-balance">
              ৩ডি জেলা ও কৃষি উৎপাদন মানচিত্র
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-slate-400 mt-1.5 leading-relaxed">
              যেকোনো জেলায় ক্লিক করে ২০২৬ সালের ফসল উৎপাদন, প্রসেসিং অভাবে অপচয় ও নতুন ফসলের নির্ভুল হিসাব দেখুন।
            </p>
          </div>
        )}

        {/* Directory Sidebar (Left Slide-Over) */}
        <Sidebar
          isOpen={sidebarOpen}
          isSoftwareGl={isSoftwareGl}
          selectedDistrictId={selectedDistrict?.id ?? null}
          activeDivision={activeDivision}
          onChangeDivision={handleChangeDivision}
          onSelectDistrict={handleSelectDistrict}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Glassmorphism District Details Drawer (Right Slide-Over) */}
        <DistrictDetails
          district={selectedDistrict}
          isSoftwareGl={isSoftwareGl}
          onClose={() => setSelectedDistrict(null)}
          onSelectDistrictById={handleSelectDistrictById}
          featuredIds={SPOTLIGHT_IDS}
        />

        {/* Collapsible Bottom Control Dock */}
        <ControlDock
          collapsed={dockCollapsed}
          onToggleCollapsed={() => setDockCollapsed((c) => !c)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          showRivers={showRivers}
          onToggleRivers={() => setShowRivers((r) => !r)}
          onResetCamera={handleResetOverview}
          spotlightDistricts={spotlightDistricts.slice(0, 4)}
          selectedDistrictId={selectedDistrict?.id ?? null}
          onSelectDistrict={handleSelectDistrict}
          isSoftwareGl={isSoftwareGl}
        />
      </main>
    </div>
  );
}
