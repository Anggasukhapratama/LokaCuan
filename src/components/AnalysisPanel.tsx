"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  GitCompare,
  GraduationCap,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Store,
  X,
  Zap,
} from "lucide-react";
import BEPCalculator, { computeBEP } from "@/components/BEPCalculator";
import { CATEGORY_MAP } from "@/lib/business-categories";
import { buildGoogleMapsSearchUrl, formatDistance } from "@/lib/geo";
import { exportAnalysisPDF } from "@/lib/pdf-export";
import { LocationAnalysis, POICategory } from "@/types/lokacuan";

interface AnalysisPanelProps {
  analysis: LocationAnalysis | null;
  loading: boolean;
  isSavedForCompare: boolean;
  savedCompareCount: number;
  visibleLayers: Record<POICategory, boolean>;
  bepValues: {
    monthlyRent: number;
    monthlyOperational: number;
    marginPerOrder: number;
  };
  onToggleLayer: (layer: POICategory) => void;
  onBepChange: (next: {
    monthlyRent: number;
    monthlyOperational: number;
    marginPerOrder: number;
  }) => void;
  onSaveCompare: () => void;
  onOpenCompare: () => void;
  onOpenAddPoi: () => void;
  onFocusPoi: (poiId: string) => void;
  onClose: () => void;
}

type SimpleTab = "advice" | "nearby" | "bep";

export default function AnalysisPanel({
  analysis,
  loading,
  isSavedForCompare,
  savedCompareCount,
  visibleLayers,
  bepValues,
  onToggleLayer,
  onBepChange,
  onSaveCompare,
  onOpenCompare,
  onOpenAddPoi,
  onFocusPoi,
  onClose,
}: AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SimpleTab>("advice");
  const [showSawDetail, setShowSawDetail] = useState(false);
  const [poiFilter, setPoiFilter] = useState<POICategory | "all">("all");

  if (!analysis && loading) {
    return (
      <div className="flex flex-col items-center justify-center p-10 text-center bg-white rounded-2xl shadow-2xl border border-slate-200/80">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
        <p className="text-sm font-bold text-slate-900">
          Sedang menganalisis lokasi...
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Memindai keramaian & kompetitor di sekitar pin Anda
        </p>
      </div>
    );
  }

  if (!analysis) return null;

  const category = CATEGORY_MAP[analysis.categoryId];
  const { saw, insight } = analysis;

  // Gauge math
  const r = 30;
  const circ = 2 * Math.PI * r;
  const offset = circ - (saw.score / 100) * circ;

  const ringColor =
    saw.statusColor === "emerald"
      ? "#059669"
      : saw.statusColor === "amber"
        ? "#d97706"
        : "#e11d48";

  const verdictBg =
    saw.statusColor === "emerald"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : saw.statusColor === "amber"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-rose-50 text-rose-800 border-rose-200";

  const filteredPois =
    poiFilter === "all"
      ? analysis.pois
      : analysis.pois.filter((p) => p.category === poiFilter);

  const handleExportPdf = () => {
    const bepSummary = computeBEP(
      bepValues.monthlyRent,
      bepValues.monthlyOperational,
      bepValues.marginPerOrder
    );
    exportAnalysisPDF(analysis, bepSummary);
  };

  return (
    <div className="flex flex-col max-h-[72dvh] sm:max-h-[calc(100dvh-2rem)] bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-white">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
            3
          </span>
          <span className="text-xs font-bold text-slate-800">
            Hasil Analisis Lokasi
          </span>
          {loading && (
            <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          title="Sembunyikan panel hasil"
          aria-label="Sembunyikan panel hasil"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Hero Score & Interactive Map Layer Chips */}
      <div className="px-4 pt-3.5 pb-3 border-b border-slate-100 bg-gradient-to-b from-slate-50/70 to-white">
        <div className="flex items-center gap-3.5">
          {/* Score Ring */}
          <div className="relative w-[72px] h-[72px] shrink-0 flex items-center justify-center">
            <svg className="w-[72px] h-[72px] -rotate-90" viewBox="0 0 72 72">
              <circle
                cx="36"
                cy="36"
                r={r}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="6.5"
              />
              <circle
                cx="36"
                cy="36"
                r={r}
                fill="none"
                stroke={ringColor}
                strokeWidth="6.5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-extrabold text-slate-900 leading-none">
                {saw.score}%
              </span>
              <span className="text-[9px] font-semibold text-slate-400 mt-0.5">
                Kelayakan
              </span>
            </div>
          </div>

          {/* Verdict Info */}
          <div className="min-w-0 flex-1">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${verdictBg}`}
            >
              {saw.status}
            </span>
            <h2 className="text-sm font-bold text-slate-900 mt-1 truncate">
              {analysis.label}
            </h2>
            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
              {category.shortName} • Radius {analysis.radius}m • {analysis.address}
            </p>
          </div>
        </div>

        {/* 4 Interactive Summary / Map Filter Chips */}
        <div className="mt-3">
          <div className="text-[10px] font-semibold text-slate-400 mb-1.5">
            Klik kartu untuk tampilkan/sembunyikan pin di peta:
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                {
                  key: "education",
                  label: "Sekolah",
                  count: saw.counts.education,
                  icon: GraduationCap,
                  onClass: "bg-blue-50 border-blue-200 text-blue-700",
                },
                {
                  key: "office_public",
                  label: "Kantor",
                  count: saw.counts.office_public,
                  icon: Building2,
                  onClass: "bg-indigo-50 border-indigo-200 text-indigo-700",
                },
                {
                  key: "crowd_hub",
                  label: "Ramai",
                  count: saw.counts.crowd_hub,
                  icon: Store,
                  onClass: "bg-amber-50 border-amber-200 text-amber-800",
                },
                {
                  key: "competitor",
                  label: "Saingan",
                  count: saw.counts.competitor,
                  icon: Zap,
                  onClass: "bg-rose-50 border-rose-200 text-rose-700",
                },
              ] as const
            ).map((chip) => {
              const Icon = chip.icon;
              const active = visibleLayers[chip.key];
              return (
                <button
                  key={chip.key}
                  onClick={() => onToggleLayer(chip.key)}
                  className={`rounded-xl border py-2 px-1.5 text-center transition ${
                    active
                      ? chip.onClass
                      : "bg-slate-50 border-slate-200 text-slate-400 opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-center gap-1">
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-sm font-extrabold">{chip.count}</span>
                  </div>
                  <div className="text-[10px] font-semibold mt-0.5 truncate">
                    {chip.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3 Simple Tabs */}
      <div className="grid grid-cols-3 p-1.5 bg-slate-100/80 border-b border-slate-200/70 gap-1">
        {[
          { id: "advice" as const, label: "Rekomendasi", icon: Sparkles },
          { id: "nearby" as const, label: `Sekitar (${analysis.pois.length})`, icon: MapPin },
          { id: "bep" as const, label: "Hitung BEP", icon: Calculator },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                active
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-3.5">
        {activeTab === "advice" && (
          <>
            {/* Plain-language Summary */}
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  Ringkasan Saran Bisnis
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white text-emerald-700 border border-emerald-200">
                  {insight.provider === "gemini" ? "Gemini AI" : "Otomatis"}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {insight.summary}
              </p>
              <div className="text-[11px] pt-1 border-t border-emerald-200/60 text-slate-600">
                Target pembeli utama:{" "}
                <strong className="text-slate-900">{insight.targetMarket}</strong>
              </div>
            </div>

            {/* Strengths & Risks */}
            <div className="space-y-2.5">
              {insight.strengths.length > 0 && (
                <div className="rounded-xl border border-slate-200/80 p-3 bg-white">
                  <div className="text-[11px] font-bold text-emerald-700 mb-1.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Kelebihan Lokasi Ini
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {insight.strengths.map((s, i) => (
                      <li key={i} className="leading-snug flex gap-1.5">
                        <span className="text-emerald-600 font-bold">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {insight.risks.length > 0 && (
                <div className="rounded-xl border border-slate-200/80 p-3 bg-white">
                  <div className="text-[11px] font-bold text-amber-700 mb-1.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Yang Perlu Diwaspadai
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {insight.risks.map((rItem, i) => (
                      <li key={i} className="leading-snug flex gap-1.5">
                        <span className="text-amber-600 font-bold">•</span>
                        <span>{rItem}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-slate-200/80 p-3 bg-white">
                <div className="text-[11px] font-bold text-slate-800 mb-1.5">
                  Strategi yang Disarankan
                </div>
                <div className="space-y-1.5">
                  {insight.strategies.map((strat, i) => (
                    <div
                      key={i}
                      className="text-xs text-slate-700 leading-snug flex gap-2"
                    >
                      <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{strat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Collapsible SAW Technical Details (Clean for UMKM, Transparent for Judges) */}
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/70">
              <button
                onClick={() => setShowSawDetail((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100/80 transition"
              >
                <span>Lihat Detail Perhitungan Skor (Metode SAW)</span>
                {showSawDetail ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showSawDetail && (
                <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-slate-200/80 bg-white">
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Skor dihitung dengan rumus{" "}
                    <code className="px-1 py-0.5 rounded bg-slate-100 text-slate-800 font-semibold">
                      V = Σ(Bobot × Normalisasi) × 100
                    </code>
                    . Data gabungan OpenStreetMap ({analysis.dataSources.osmCount}) &
                    Database Lokal (
                    {analysis.dataSources.localCount +
                      analysis.dataSources.customCount}
                    ).
                  </p>
                  {saw.criteria.map((c) => (
                    <div key={c.key} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-800">
                          {c.label}{" "}
                          <span className="text-slate-400 font-normal">
                            ({Math.round(c.weight * 100)}%)
                          </span>
                        </span>
                        <span className="font-bold text-emerald-700">
                          +{c.weightedScore.toFixed(1)} pt
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            c.type === "benefit" ? "bg-emerald-500" : "bg-indigo-500"
                          }`}
                          style={{
                            width: `${Math.round(c.normalizedScore * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "nearby" && (
          <div className="space-y-3">
            {/* 1-Click Real-time Google Maps Competitor Verification Banner */}
            <a
              href={buildGoogleMapsSearchUrl(
                analysis.lat,
                analysis.lng,
                analysis.categoryId
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 px-3 py-2.5 transition"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-sky-900">
                  Cek Saingan Asli di Google Maps
                </div>
                <div className="text-[10px] text-sky-700 leading-snug">
                  Lihat semua UMKM {category.shortName} kecil di sekitar pin ini secara langsung
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-sky-600 shrink-0" />
            </a>

            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: "all", label: "Semua" },
                    { id: "education", label: "Sekolah" },
                    { id: "office_public", label: "Kantor" },
                    { id: "crowd_hub", label: "Ramai" },
                    { id: "competitor", label: "Saingan" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setPoiFilter(f.id)}
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold transition ${
                      poiFilter === f.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                onClick={onOpenAddPoi}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0 transition"
                title="Tambah sekolah/kantor/saingan lokal yang belum ada di peta"
              >
                <Plus className="w-3 h-3" />
                Tambah
              </button>
            </div>

            {filteredPois.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Belum ada titik terdeteksi pada kategori ini di radius{" "}
                {analysis.radius}m.
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredPois.map((poi) => (
                  <button
                    key={poi.id}
                    onClick={() => onFocusPoi(poi.id)}
                    className="w-full text-left rounded-xl border border-slate-200/80 hover:border-emerald-400 hover:bg-emerald-50/40 px-3 py-2.5 transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {poi.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {poi.subcategory}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-700 shrink-0 bg-slate-100 px-2 py-0.5 rounded-md">
                      {formatDistance(poi.distance)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "bep" && (
          <BEPCalculator
            monthlyRent={bepValues.monthlyRent}
            monthlyOperational={bepValues.monthlyOperational}
            marginPerOrder={bepValues.marginPerOrder}
            avgOrderValue={category.defaultBEP.avgOrderValue}
            sawScore={saw.score}
            onChange={onBepChange}
          />
        )}
      </div>

      {/* Clean Sticky Footer Actions */}
      <div className="px-4 py-3 border-t border-slate-100 bg-white flex items-center gap-2">
        {isSavedForCompare && savedCompareCount >= 2 ? (
          <button
            onClick={onOpenCompare}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 transition"
          >
            <GitCompare className="w-3.5 h-3.5" />
            Buka Bandingkan ({savedCompareCount})
          </button>
        ) : (
          <button
            onClick={onSaveCompare}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
              isSavedForCompare
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            {isSavedForCompare ? "Tersimpan (Pilih 1 lagi)" : "Simpan Bandingkan"}
          </button>
        )}

        <button
          onClick={handleExportPdf}
          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition shadow-xs"
        >
          <Download className="w-3.5 h-3.5" />
          PDF
        </button>
      </div>
    </div>
  );
}
