"use client";

import { Award, MapPin, Trash2, X } from "lucide-react";
import { CATEGORY_MAP } from "@/lib/business-categories";
import { LocationAnalysis } from "@/types/lokacuan";

interface CompareModalProps {
  isOpen: boolean;
  locations: LocationAnalysis[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onSelectLocation: (loc: LocationAnalysis) => void;
}

export default function CompareModal({
  isOpen,
  locations,
  onClose,
  onRemove,
  onSelectLocation,
}: CompareModalProps) {
  if (!isOpen) return null;

  const sorted = [...locations].sort((a, b) => b.saw.score - a.saw.score);
  const bestId = sorted[0]?.id;

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Perbandingan Lokasi (Compare Mode)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bandingkan skor SPK (SAW) hingga 3 titik lokasi secara berdampingan.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition"
            aria-label="Tutup perbandingan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-auto custom-scroll">
          {locations.length === 0 ? (
            <div className="text-center py-12">
              <MapPin className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700">
                Belum ada lokasi yang disimpan untuk dibandingkan.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Klik tombol <strong>&quot;Simpan Bandingkan&quot;</strong> di panel hasil analisis untuk menambahkan hingga 3 titik.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {sorted.map((loc, idx) => {
                const isBest = loc.id === bestId && locations.length > 1;
                const cat = CATEGORY_MAP[loc.categoryId];

                return (
                  <div
                    key={loc.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between transition ${
                      isBest
                        ? "border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white">
                            #{idx + 1}
                          </span>
                          {isBest && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                              <Award className="w-3 h-3" />
                              Rekomendasi Terbaik
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => onRemove(loc.id)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded"
                          title="Hapus dari perbandingan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                        {loc.label}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                        {loc.address}
                      </p>

                      <div className="mt-2 flex items-center gap-2 text-[11px] font-medium text-slate-600">
                        <span className="px-2 py-0.5 rounded bg-slate-100">
                          {cat.shortName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100">
                          Radius {loc.radius}m
                        </span>
                      </div>

                      {/* Score */}
                      <div className="mt-4 p-3 rounded-lg bg-white border border-slate-200/80 flex items-center justify-between">
                        <div>
                          <div className="text-[11px] font-semibold text-slate-500">
                            Skor SAW
                          </div>
                          <div
                            className={`text-xs font-bold mt-0.5 ${
                              loc.saw.statusColor === "emerald"
                                ? "text-emerald-700"
                                : loc.saw.statusColor === "amber"
                                  ? "text-amber-700"
                                  : "text-rose-700"
                            }`}
                          >
                            {loc.saw.status}
                          </div>
                        </div>
                        <div className="text-3xl font-extrabold text-slate-900">
                          {loc.saw.score}%
                        </div>
                      </div>

                      {/* Criteria counts */}
                      <div className="mt-3 space-y-1.5 text-xs">
                        {loc.saw.criteria.map((c) => (
                          <div
                            key={c.key}
                            className="flex items-center justify-between py-1 border-b border-slate-100 last:border-none"
                          >
                            <span className="text-slate-600">{c.label}</span>
                            <span className="font-semibold text-slate-900">
                              {c.rawValue} titik ({c.weightedScore} pt)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        onSelectLocation(loc);
                        onClose();
                      }}
                      className="mt-4 w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                    >
                      Lihat di Peta
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
