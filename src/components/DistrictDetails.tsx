import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Landmark,
  Maximize2,
  Pause,
  Play,
  Sprout,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import { DistrictData, DistrictPhoto } from '../types/district';
import {
  formatBnCroreBdt,
  formatBnMtCompact,
  formatBnNumber,
  formatBnPercent,
  toBnDigits,
} from '../utils/bengaliFormat';

interface DistrictDetailsProps {
  district: DistrictData | null;
  isSoftwareGl: boolean;
  onClose: () => void;
  onSelectDistrictById: (id: string) => void;
  featuredIds: string[];
}

type InfoTab = 'crops' | 'culture' | 'economy';

const PhotoCard: React.FC<{
  photo: DistrictPhoto;
  onExpand: (photo: DistrictPhoto) => void;
}> = ({ photo, onExpand }) => {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onExpand(photo)}
      className="group relative overflow-hidden rounded-xl border border-stone-200/80 dark:border-white/10 bg-stone-100 dark:bg-slate-900/70 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-stone-200 dark:bg-slate-800 relative">
        {!failed ? (
          <img
            src={photo.src}
            alt={`${photo.title} — ${photo.location}`}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-950 p-3 text-center">
            <Landmark className="h-5 w-5 text-emerald-400 mb-1.5" />
            <span className="text-xs font-medium text-slate-200">{photo.title}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150 rounded-md bg-black/55 p-1.5 text-white">
          <Maximize2 className="h-3.5 w-3.5" />
        </div>
        <div className="absolute bottom-0 inset-x-0 p-2.5">
          <p className="text-xs font-semibold text-white leading-snug line-clamp-1">
            {photo.title}
          </p>
          <p className="text-[11px] text-slate-200/85 line-clamp-1">{photo.location}</p>
        </div>
      </div>
    </button>
  );
};

export const DistrictDetails: React.FC<DistrictDetailsProps> = ({
  district,
  isSoftwareGl,
  onClose,
  onSelectDistrictById,
  featuredIds,
}) => {
  const [activeTab, setActiveTab] = useState<InfoTab>('crops');
  const [lightboxPhoto, setLightboxPhoto] = useState<DistrictPhoto | null>(null);
  const [videoMode, setVideoMode] = useState<'preview' | 'youtube'>('preview');
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [previewProgress, setPreviewProgress] = useState(18);
  const [isMuted, setIsMuted] = useState(true);
  const [noticeIdx, setNoticeIdx] = useState(0);
  const [tickerPaused, setTickerPaused] = useState(false);

  // Reset internal media state when district changes
  useEffect(() => {
    setActiveTab('crops');
    setLightboxPhoto(null);
    setVideoMode('preview');
    setIsPlayingPreview(false);
    setPreviewProgress(18);
    setNoticeIdx(0);
  }, [district?.id]);

  // Animated documentary preview playback timer
  useEffect(() => {
    if (!isPlayingPreview || videoMode !== 'preview') return;
    const timer = window.setInterval(() => {
      setPreviewProgress((prev) => (prev >= 100 ? 0 : prev + 1.5));
    }, 180);
    return () => window.clearInterval(timer);
  }, [isPlayingPreview, videoMode]);

  // Notices ticker auto-advance
  const notices = district?.notices ?? [];
  useEffect(() => {
    if (!district || tickerPaused || notices.length <= 1) return;
    const timer = window.setInterval(() => {
      setNoticeIdx((prev) => (prev + 1) % notices.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [district, tickerPaused, notices.length]);

  const currentFeaturedIndex = useMemo(() => {
    if (!district) return -1;
    return featuredIds.indexOf(district.id);
  }, [district, featuredIds]);

  const cycleFeatured = (dir: -1 | 1) => {
    if (featuredIds.length === 0) return;
    if (currentFeaturedIndex === -1) {
      onSelectDistrictById(featuredIds[0]);
      return;
    }
    const next = (currentFeaturedIndex + dir + featuredIds.length) % featuredIds.length;
    onSelectDistrictById(featuredIds[next]);
  };

  if (!district) return null;

  const agri = district.agriculture;
  const activeNotice = notices[noticeIdx] ?? notices[0];
  const glassClass = isSoftwareGl
    ? 'bg-white/95 dark:bg-[#0D1520]/95'
    : 'bg-white/88 dark:bg-[#0D1520]/84 backdrop-blur-xl';

  return (
    <>
      <aside
        aria-label={`${district.nameBn} জেলার বিস্তারিত তথ্য`}
        className={`fixed top-16 bottom-0 right-0 z-30 w-full sm:w-[480px] lg:w-[520px] border-l border-stone-200/80 dark:border-white/12 shadow-2xl transition-transform duration-200 ease-out flex flex-col ${glassClass}`}
      >
        {/* Drawer Header */}
        <div className="shrink-0 px-6 pt-5 pb-4 border-b border-stone-200/75 dark:border-white/10">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="font-bengali text-2xl sm:text-[26px] font-bold tracking-tight text-stone-900 dark:text-white leading-tight">
                  {district.nameBn} জেলা
                </h2>
              </div>
              <p className="mt-1.5 text-xs text-stone-600 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  {district.divisionNameBn}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">প্রতিষ্ঠা {district.established}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {toBnDigits(district.lat.toFixed(2))}°উত্তর, {toBnDigits(district.lon.toFixed(2))}°পূর্ব
                </span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => cycleFeatured(-1)}
                title="পূর্ববর্তী প্রধান জেলা"
                aria-label="পূর্ববর্তী প্রধান জেলা"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => cycleFeatured(1)}
                title="পরবর্তী প্রধান জেলা"
                aria-label="পরবর্তী প্রধান জেলা"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-white/12 text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                title="জেলা বিবরণী বন্ধ করুন"
                aria-label="জেলা বিবরণী বন্ধ করুন"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-white/12 text-stone-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p className="mt-2.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
            {district.taglineBn}
          </p>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto atlas-scroll px-6 py-5 space-y-7">
          {/* 1. Key Metrics Strip */}
          <section aria-label="জেলার মূল পরিসংখ্যান" className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-stone-200/80 dark:border-white/10 bg-stone-50/80 dark:bg-white/[0.03] px-3 py-2.5">
              <div className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                আয়তন
              </div>
              <div className="mt-0.5 font-mono-tabular text-sm sm:text-base font-semibold text-stone-900 dark:text-white">
                {formatBnNumber(district.areaKm2)} বর্গ কিমি
              </div>
            </div>
            <div className="rounded-xl border border-stone-200/80 dark:border-white/10 bg-stone-50/80 dark:bg-white/[0.03] px-3 py-2.5">
              <div className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                জনসংখ্যা
              </div>
              <div className="mt-0.5 font-mono-tabular text-sm sm:text-base font-semibold text-stone-900 dark:text-white">
                {district.populationBn}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200/80 dark:border-white/10 bg-stone-50/80 dark:bg-white/[0.03] px-3 py-2.5">
              <div className="text-[11px] font-medium text-stone-500 dark:text-slate-400">
                সাক্ষরতা
              </div>
              <div className="mt-0.5 font-mono-tabular text-sm sm:text-base font-semibold text-stone-900 dark:text-white">
                {district.literacyRateBn}
              </div>
            </div>
          </section>

          {/* 2. Local Updates & Notices Ticker */}
          {activeNotice && (
            <section
              aria-label="স্থানীয় কৃষি ও জেলার হালনাগাদ"
              className="rounded-xl border border-stone-200/80 dark:border-white/10 bg-stone-100/75 dark:bg-white/[0.04] p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  স্থানীয় কৃষি ও জেলার হালনাগাদ
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNoticeIdx((prev) => (prev - 1 + notices.length) % notices.length)
                    }
                    aria-label="পূর্ববর্তী সংবাদ"
                    className="h-7 w-7 inline-flex items-center justify-center rounded-md text-stone-600 dark:text-slate-400 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTickerPaused((p) => !p)}
                    aria-label={tickerPaused ? 'সংবাদ চালু করুন' : 'সংবাদ থামান'}
                    className="h-7 w-7 inline-flex items-center justify-center rounded-md text-stone-600 dark:text-slate-400 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors"
                  >
                    {tickerPaused ? (
                      <Play className="h-3 w-3" />
                    ) : (
                      <Pause className="h-3 w-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoticeIdx((prev) => (prev + 1) % notices.length)}
                    aria-label="পরবর্তী সংবাদ"
                    className="h-7 w-7 inline-flex items-center justify-center rounded-md text-stone-600 dark:text-slate-400 hover:bg-stone-200/70 dark:hover:bg-white/10 transition-colors"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] text-stone-500 dark:text-slate-400 flex items-center gap-2">
                  <span className="font-medium text-stone-700 dark:text-slate-300">
                    {activeNotice.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{activeNotice.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {toBnDigits(noticeIdx + 1)}/{toBnDigits(notices.length)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-stone-900 dark:text-white leading-snug">
                  {activeNotice.headline}
                </p>
                <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
                  {activeNotice.summary}
                </p>
              </div>
            </section>
          )}

          {/* 3. Rich Text & 2026 Agricultural Production + Processing Loss Dossier */}
          <section aria-label="জেলার কৃষি ও প্রোফাইল">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-bengali text-base font-semibold text-stone-900 dark:text-white">
                {activeTab === 'crops'
                  ? `ফসল ও অপচয় (${toBnDigits(agri.year)})`
                  : activeTab === 'culture'
                    ? 'সংস্কৃতি ও ঐতিহ্য'
                    : 'অর্থনীতি ও কৃষি-বাণিজ্য'}
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-white/[0.05] border border-stone-200/70 dark:border-white/10">
                {(
                  [
                    { id: 'crops', label: 'ফসল ও অপচয়' },
                    { id: 'culture', label: 'সংস্কৃতি' },
                    { id: 'economy', label: 'অর্থনীতি' },
                  ] as Array<{ id: InfoTab; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                      activeTab === tab.id
                        ? 'bg-white dark:bg-emerald-600 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'crops' && (
              <div className="space-y-5">
                {/* 2026 Summary KPI Strip: Production, Processing Loss, Financial Loss */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-emerald-600/25 dark:border-emerald-400/20 bg-emerald-50/60 dark:bg-emerald-950/25 px-3.5 py-3">
                    <div className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                      মোট উৎপাদন ({toBnDigits(agri.year)})
                    </div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-stone-900 dark:text-white">
                      {formatBnMtCompact(agri.totalProductionMt)}
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-[11px] text-stone-600 dark:text-slate-400">
                      {formatBnNumber(agri.totalProductionMt)} মে.টন
                    </div>
                  </div>

                  <div className="rounded-xl border border-amber-600/30 dark:border-amber-400/25 bg-amber-50/70 dark:bg-amber-950/25 px-3.5 py-3">
                    <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      প্রসেসিং অভাবে নষ্ট
                    </div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-amber-900 dark:text-amber-300">
                      {formatBnMtCompact(agri.totalLossMt)}
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-[11px] font-medium text-amber-800 dark:text-amber-400">
                      গড় অপচয় {formatBnPercent(agri.weightedLossPercent)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-rose-600/25 dark:border-rose-400/25 bg-rose-50/65 dark:bg-rose-950/25 px-3.5 py-3">
                    <div className="text-[11px] font-medium text-rose-800 dark:text-rose-300">
                      আর্থিক ক্ষতি ({toBnDigits(agri.year)})
                    </div>
                    <div className="mt-1 font-mono-tabular text-base font-bold text-rose-900 dark:text-rose-300">
                      {formatBnCroreBdt(agri.totalLossValueCroreBdt)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-stone-600 dark:text-slate-400">
                      কৃষক পর্যায়ের বাজারদরে
                    </div>
                  </div>
                </div>

                {/* Net Usable Supply Bar */}
                <div className="rounded-lg border border-stone-200/80 dark:border-white/10 bg-stone-50/90 dark:bg-white/[0.03] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-stone-600 dark:text-slate-300">
                    ব্যবহারযোগ্য নিট সরবরাহ ({toBnDigits(agri.year)}):
                  </span>
                  <span className="font-mono-tabular font-semibold text-stone-900 dark:text-white">
                    {formatBnMtCompact(agri.totalUsableMt)} ({formatBnNumber(agri.totalUsableMt)} মে.টন)
                  </span>
                </div>

                {/* Summary */}
                <p className="font-bengali text-[14.5px] text-stone-700 dark:text-slate-300 leading-[1.78]">
                  {agri.summaryBn}
                </p>

                {/* Famous Crops */}
                <div className="border-y border-stone-200/80 dark:border-white/10 py-3.5 space-y-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-bengali text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      বিখ্যাত ফসলসমূহ
                    </span>
                    <span className="font-bengali text-[11px] text-stone-500 dark:text-slate-400">
                      {toBnDigits(agri.year)} সালের হিসাব
                    </span>
                  </div>
                  <p className="font-bengali text-sm font-medium text-stone-900 dark:text-white leading-relaxed">
                    {agri.famousCrops.join(' · ')}
                  </p>
                </div>

                {/* Crop-by-Crop 2026 Production & Post-Harvest Processing Loss Table */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <h4 className="font-bengali text-xs font-semibold text-stone-800 dark:text-slate-200">
                      ফসলভিত্তিক {toBnDigits(agri.year)} উৎপাদন ও প্রসেসিং অভাবে অপচয়
                    </h4>
                    <span className="font-bengali text-[11px] text-stone-500 dark:text-slate-400 shrink-0">
                      উৎপাদন বনাম নষ্ট
                    </span>
                  </div>
                  <div className="divide-y divide-stone-200/75 dark:divide-white/10 border-t border-b border-stone-200/80 dark:border-white/10">
                    {agri.crops.map((crop) => (
                      <div
                        key={`${district.id}-${crop.nameBn}`}
                        className="py-3 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-bengali text-sm font-semibold text-stone-900 dark:text-white">
                              {crop.nameBn}
                            </span>
                            <span className="text-[11px] text-stone-500 dark:text-slate-400">
                              {crop.category}
                            </span>
                          </div>
                          {crop.extraUnitNote && (
                            <p className="font-bengali text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                              {crop.extraUnitNote}
                            </p>
                          )}
                          <p className="font-bengali text-xs text-stone-600 dark:text-slate-400 mt-0.5 leading-snug">
                            {crop.note}
                          </p>
                        </div>
                        <div className="shrink-0 text-right space-y-0.5">
                          <div className="font-bengali font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            উৎপাদন: {formatBnNumber(crop.productionMt)} মে.টন
                          </div>
                          <div className="font-bengali font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                            নষ্ট: {formatBnNumber(crop.lossMt)} মে.টন ({formatBnPercent(crop.lossPercent)})
                          </div>
                          <div className="font-bengali font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400 whitespace-nowrap">
                            নিট: {formatBnNumber(crop.usableMt)} মে.টন · ক্ষতি {formatBnCroreBdt(crop.lossValueCroreBdt)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Processing & Cold Storage Bottleneck Callout */}
                <div className="rounded-xl border border-amber-600/30 dark:border-amber-400/25 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <h4 className="font-bengali text-xs font-semibold">
                      প্রসেসিং ও সংরক্ষণ সংকট ({toBnDigits(agri.year)} বিশ্লেষণ)
                    </h4>
                  </div>
                  <p className="font-bengali text-xs text-stone-700 dark:text-slate-300 leading-relaxed">
                    {agri.processingGapBn}
                  </p>
                </div>

                {/* New & Emerging Crops */}
                <div className="rounded-xl border border-emerald-600/25 dark:border-emerald-400/20 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                    <Sprout className="h-4 w-4 shrink-0" />
                    <h4 className="font-bengali text-xs font-semibold">
                      নতুন ও সম্ভাবনাময় ফসল ({toBnDigits(agri.year)})
                    </h4>
                  </div>
                  <p className="font-bengali text-sm font-semibold text-stone-900 dark:text-white leading-relaxed">
                    {agri.newCrops.join(' · ')}
                  </p>
                  <p className="font-bengali text-xs text-stone-700 dark:text-slate-300 leading-relaxed">
                    {agri.newCropsDetail}
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'culture' && (
              <div className="font-bengali text-[15px] text-stone-700 dark:text-slate-300 leading-[1.78]">
                <p>{district.cultureBn}</p>
              </div>
            )}

            {activeTab === 'economy' && (
              <div className="font-bengali text-[15px] text-stone-700 dark:text-slate-300 leading-[1.78]">
                <p>{district.economyBn}</p>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-stone-200/70 dark:border-white/10 flex items-start gap-2.5 text-xs text-stone-600 dark:text-slate-400">
              <Landmark className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-stone-800 dark:text-slate-200">
                  উল্লেখযোগ্য স্থানসমূহ:{' '}
                </span>
                <span>{district.landmarkBn}</span>
              </div>
            </div>
          </section>

          {/* 4. Embedded Photo Gallery */}
          <section aria-label="আলোকচিত্র গ্যালারি">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-bengali text-base font-semibold text-stone-900 dark:text-white">
                আলোকচিত্র গ্যালারি
              </h3>
              <span className="text-xs text-stone-500 dark:text-slate-400">
                {toBnDigits(district.photos.length)}টি দৃশ্য · বড় করে দেখতে ক্লিক করুন
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {district.photos.map((photo) => (
                <PhotoCard key={photo.id} photo={photo} onExpand={setLightboxPhoto} />
              ))}
            </div>
          </section>

          {/* 5. Video Player Section */}
          <section aria-label="ভিডিও প্রতিবেদন" className="pb-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-bengali text-base font-semibold text-stone-900 dark:text-white">
                ভিডিও প্রতিবেদন
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-white/[0.05] border border-stone-200/70 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setVideoMode('preview')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    videoMode === 'preview'
                      ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  ইন্টারঅ্যাক্টিভ প্রিভিউ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlayingPreview(false);
                    setVideoMode('youtube');
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    videoMode === 'youtube'
                      ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  <Youtube className="h-3.5 w-3.5 text-red-500" />
                  <span>ইউটিউব</span>
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-stone-200/80 dark:border-white/12 bg-slate-950">
              {videoMode === 'preview' ? (
                <div className="relative aspect-video w-full overflow-hidden">
                  <img
                    src={district.video.posterSrc}
                    alt={district.video.title}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition-transform duration-700 ${
                      isPlayingPreview ? 'scale-110' : 'scale-100'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/25" />

                  {/* Center Play/Pause Button */}
                  <button
                    type="button"
                    onClick={() => setIsPlayingPreview((p) => !p)}
                    aria-label={isPlayingPreview ? 'ভিডিও প্রিভিউ থামান' : 'ভিডিও প্রিভিউ চালান'}
                    className="absolute inset-0 flex items-center justify-center group"
                  >
                    <span className="h-12 w-12 rounded-full bg-white/95 text-stone-900 flex items-center justify-center shadow-lg transition-transform duration-150 group-hover:scale-105">
                      {isPlayingPreview ? (
                        <Pause className="h-5 w-5" />
                      ) : (
                        <Play className="h-5 w-5 ml-0.5" />
                      )}
                    </span>
                  </button>

                  {/* Top metadata */}
                  <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 flex items-center justify-between text-[11px] text-white/90">
                    <span>{district.video.sourceLabel}</span>
                    <span className="font-mono-tabular">{district.video.duration}</span>
                  </div>

                  {/* Bottom controls bar */}
                  <div className="absolute bottom-0 inset-x-0 px-3.5 py-2.5 space-y-2">
                    <p className="text-xs font-semibold text-white line-clamp-1">
                      {district.video.title}
                    </p>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setIsPlayingPreview((p) => !p)}
                        aria-label={isPlayingPreview ? 'থামান' : 'চালান'}
                        className="text-white hover:text-emerald-400 transition-colors"
                      >
                        {isPlayingPreview ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <div
                        className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const pct = ((e.clientX - rect.left) / rect.width) * 100;
                          setPreviewProgress(Math.max(0, Math.min(100, pct)));
                        }}
                      >
                        <div
                          className="h-full bg-emerald-400 transition-all duration-150"
                          style={{ width: `${previewProgress}%` }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        aria-label={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                        className="text-white hover:text-emerald-400 transition-colors"
                      >
                        {isMuted ? (
                          <VolumeX className="h-3.5 w-3.5" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    className="h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${district.video.youtubeId}?rel=0`}
                    title={district.video.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              <div className="px-4 py-3 bg-stone-50 dark:bg-[#0A1018] border-t border-stone-200/70 dark:border-white/10 flex items-center justify-between gap-3">
                <p className="text-xs text-stone-600 dark:text-slate-400 leading-relaxed line-clamp-2">
                  {district.video.synopsis}
                </p>
                <a
                  href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                    `${district.nameBn} বাংলাদেশ কৃষি প্রামাণ্যচিত্র`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <span>ইউটিউবে দেখুন</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </section>
        </div>
      </aside>

      {/* Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.title}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0D1520] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              aria-label="ছবি বন্ধ করুন"
              className="absolute top-3 right-3 z-10 h-9 w-9 inline-flex items-center justify-center rounded-lg bg-black/60 text-white hover:bg-black/80 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="aspect-[4/3] w-full bg-slate-900">
              <img
                src={lightboxPhoto.src}
                alt={lightboxPhoto.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bengali text-lg font-semibold text-white">
                  {lightboxPhoto.title}
                </h4>
                <p className="text-sm text-slate-300 mt-0.5">{lightboxPhoto.caption}</p>
              </div>
              <span className="text-xs text-emerald-400 whitespace-nowrap shrink-0">
                {lightboxPhoto.location}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
