"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Coffee,
  Compass,
  GitCompare,
  Loader2,
  MapPin,
  Printer,
  Scissors,
  Search,
  Shirt,
  Sparkles,
  Utensils,
} from "lucide-react";
import AddLocalPoiModal from "@/components/AddLocalPoiModal";
import AnalysisPanel from "@/components/AnalysisPanel";
import CompareModal from "@/components/CompareModal";
import { TEGAL_PRESETS } from "@/data/tegal-seed-pois";
import {
  BUSINESS_CATEGORIES,
  CATEGORY_MAP,
  RADIUS_OPTIONS,
} from "@/lib/business-categories";
import {
  BusinessCategoryId,
  LocationAnalysis,
  POICategory,
  POIItem,
} from "@/types/lokacuan";

const MapCanvas = dynamic(() => import("@/components/MapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-500">
      <Loader2 className="w-7 h-7 animate-spin text-emerald-600 mb-2" />
      <span className="text-xs font-semibold">Memuat Peta Interaktif...</span>
    </div>
  ),
});

interface GeocodeSuggestion {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
}

const CUSTOM_POI_STORAGE_KEY = "lokacuan_custom_pois_v1";

function CategoryIcon({
  id,
  className,
}: {
  id: BusinessCategoryId;
  className?: string;
}) {
  switch (id) {
    case "coffee_shop":
      return <Coffee className={className} />;
    case "fotokopi":
      return <Printer className={className} />;
    case "kuliner":
      return <Utensils className={className} />;
    case "laundry":
      return <Shirt className={className} />;
    case "barbershop":
      return <Scissors className={className} />;
  }
}

export default function LokaCuanApp() {
  const defaultPreset = TEGAL_PRESETS[0];

  const [categoryId, setCategoryId] = useState<BusinessCategoryId>("coffee_shop");
  const [radius, setRadius] = useState<number>(500);
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: defaultPreset.lat,
    lng: defaultPreset.lng,
  });
  const [customLabel, setCustomLabel] = useState<string | undefined>(
    defaultPreset.name
  );

  const [analysis, setAnalysis] = useState<LocationAnalysis | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Clean collapsible floating panels (auto-collapse one on narrower screens to prevent overlap)
  const [guideOpen, setGuideOpen] = useState<boolean>(true);
  const [resultOpen, setResultOpen] = useState<boolean>(true);

  const openResultPanel = useCallback(() => {
    setResultOpen(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setGuideOpen(false);
    }
  }, []);

  const toggleGuidePanel = useCallback(() => {
    setGuideOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && window.innerWidth < 1024) {
        setResultOpen(false);
      }
      return next;
    });
  }, []);

  // Ensure no overlap on initial mount for narrow viewports
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setResultOpen(false);
    }
  }, []);

  const [visibleLayers, setVisibleLayers] = useState<Record<POICategory, boolean>>({
    education: true,
    office_public: true,
    crowd_hub: true,
    competitor: true,
  });
  const [focusedPoiId, setFocusedPoiId] = useState<string | null>(null);

  // Compare Mode (max 3 locations)
  const [savedLocations, setSavedLocations] = useState<LocationAnalysis[]>([]);
  const [compareOpen, setCompareOpen] = useState<boolean>(false);

  // Hybrid Local POIs
  const [customPois, setCustomPois] = useState<POIItem[]>([]);
  const [addPoiOpen, setAddPoiOpen] = useState<boolean>(false);

  // Search (Nominatim)
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<GeocodeSuggestion[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);

  // BEP Calculator state
  const [bepValues, setBepValues] = useState(() => ({
    monthlyRent: CATEGORY_MAP.coffee_shop.defaultBEP.monthlyRent,
    monthlyOperational: CATEGORY_MAP.coffee_shop.defaultBEP.monthlyOperational,
    marginPerOrder: CATEGORY_MAP.coffee_shop.defaultBEP.marginPerOrder,
  }));

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_POI_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as POIItem[];
        if (Array.isArray(parsed)) setCustomPois(parsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleCategoryChange = (nextId: BusinessCategoryId) => {
    setCategoryId(nextId);
    const def = CATEGORY_MAP[nextId].defaultBEP;
    setBepValues({
      monthlyRent: def.monthlyRent,
      monthlyOperational: def.monthlyOperational,
      marginPerOrder: def.marginPerOrder,
    });
  };

  const runAnalysis = useCallback(
    async (
      targetLat: number,
      targetLng: number,
      targetRadius: number,
      targetCategory: BusinessCategoryId,
      targetCustomPois: POIItem[],
      labelHint?: string
    ) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      setFocusedPoiId(null);

      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: targetLat,
            lng: targetLng,
            radius: targetRadius,
            categoryId: targetCategory,
            label: labelHint,
            customPois: targetCustomPois,
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error("Gagal memindai lokasi");
        }

        const data = (await res.json()) as LocationAnalysis;
        setAnalysis(data);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setErrorMsg("Gagal memindai lokasi. Coba klik titik lain.");
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    runAnalysis(
      coords.lat,
      coords.lng,
      radius,
      categoryId,
      customPois,
      customLabel
    );
  }, [coords.lat, coords.lng, radius, categoryId, customPois, customLabel, runAnalysis]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) return;

    setSearching(true);
    setShowDropdown(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSearchResult = (item: GeocodeSuggestion) => {
    setCoords({ lat: item.lat, lng: item.lng });
    setCustomLabel(item.shortName);
    setSearchQuery(item.shortName);
    setShowDropdown(false);
    setResultOpen(true);
  };

  const handleMapSelect = useCallback((lat: number, lng: number) => {
    setCoords({ lat, lng });
    setCustomLabel(undefined);
    setResultOpen(true);
  }, []);

  const handleSaveCompare = () => {
    if (!analysis) return;
    setSavedLocations((prev) => {
      const exists = prev.some(
        (loc) =>
          Math.abs(loc.lat - analysis.lat) < 0.0002 &&
          Math.abs(loc.lng - analysis.lng) < 0.0002 &&
          loc.categoryId === analysis.categoryId &&
          loc.radius === analysis.radius
      );
      if (exists) return prev;
      if (prev.length >= 3) {
        return [...prev.slice(1), analysis];
      }
      return [...prev, analysis];
    });
  };

  const isCurrentSaved = analysis
    ? savedLocations.some(
        (loc) =>
          Math.abs(loc.lat - analysis.lat) < 0.0002 &&
          Math.abs(loc.lng - analysis.lng) < 0.0002 &&
          loc.categoryId === analysis.categoryId &&
          loc.radius === analysis.radius
      )
    : false;

  const handleAddCustomPoi = (poi: POIItem) => {
    setCustomPois((prev) => {
      const next = [...prev, poi];
      try {
        localStorage.setItem(CUSTOM_POI_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const toggleLayer = (layer: POICategory) => {
    setVisibleLayers((prev) => ({ ...prev, [layer]: !prev[layer] }));
  };

  const activeCategory = CATEGORY_MAP[categoryId];

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-slate-100">
      {/* FULL-SCREEN INTERACTIVE MAP */}
      <div className="absolute inset-0 z-0">
        <MapCanvas
          lat={coords.lat}
          lng={coords.lng}
          radius={radius}
          pois={analysis?.pois || []}
          visibleLayers={visibleLayers}
          focusedPoiId={focusedPoiId}
          onLocationSelect={handleMapSelect}
        />
      </div>

      {/* FLOATING LEFT CARD: Guided 1-2-3 Control (Google Maps Style) */}
      <div className="fixed top-3 left-3 sm:top-4 sm:left-4 z-30 w-[calc(100vw-1.5rem)] sm:w-[320px] xl:w-[340px] pointer-events-auto">
        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden max-h-[calc(100dvh-1.5rem)] flex flex-col">
          {/* Card Header */}
          <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <Compass className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-tight text-slate-900">
                  Loka<span className="text-emerald-600">Cuan</span>
                </div>
                <div className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                  Cakupan Aktif: Kota Tegal
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCompareOpen(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                  savedLocations.length > 0
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
                title="Bandingkan lokasi tersimpan"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>{savedLocations.length}</span>
              </button>

              <button
                onClick={toggleGuidePanel}
                className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 transition"
                aria-label={guideOpen ? "Tutup panel kontrol" : "Buka panel kontrol"}
                title={guideOpen ? "Ringkas" : "Buka Pengaturan"}
              >
                {guideOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Collapsed Mini Summary */}
          {!guideOpen && (
            <button
              onClick={toggleGuidePanel}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs text-slate-700 hover:bg-slate-50 transition"
            >
              <span className="font-semibold truncate">
                {activeCategory.shortName} • Radius {radius}m
              </span>
              <span className="text-emerald-600 font-bold shrink-0">Ubah</span>
            </button>
          )}

          {/* Expanded 1-2 Guided Steps */}
          {guideOpen && (
            <div className="p-3.5 sm:p-4 space-y-3.5 sm:space-y-4 overflow-y-auto custom-scroll">
              {/* STEP 1: Choose Business */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
                    1
                  </span>
                  <span className="text-xs font-bold text-slate-800">
                    Mau buka usaha apa?
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {BUSINESS_CATEGORIES.map((cat) => {
                    const active = categoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => {
                          handleCategoryChange(cat.id);
                          setResultOpen(true);
                        }}
                        className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl border text-[11px] font-bold transition ${
                          active
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                            : "bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-slate-100"
                        }`}
                      >
                        <CategoryIcon id={cat.id} className="w-4 h-4" />
                        <span className="truncate max-w-full">
                          {cat.shortName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STEP 2: Choose Location & Radius */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold">
                    2
                  </span>
                  <span className="text-xs font-bold text-slate-800">
                    Pilih lokasi & jarak jangkauan
                  </span>
                </div>

                {/* Search Box */}
                <div className="relative">
                  <form onSubmit={handleSearchSubmit} className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onFocus={() =>
                        searchResults.length > 0 && setShowDropdown(true)
                      }
                      placeholder="Cari jalan / kelurahan..."
                      className="w-full pl-9 pr-14 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="submit"
                      disabled={searching}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition"
                    >
                      {searching ? "..." : "Cari"}
                    </button>
                  </form>

                  {showDropdown && (
                    <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden z-50">
                      {searchResults.length === 0 ? (
                        <div className="px-3.5 py-3 text-xs text-slate-500">
                          {searching
                            ? "Mencari alamat..."
                            : "Alamat tidak ditemukan."}
                        </div>
                      ) : (
                        searchResults.map((item, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSelectSearchResult(item)}
                            className="w-full text-left px-3 py-2.5 hover:bg-emerald-50 border-b border-slate-100 last:border-none flex items-start gap-2"
                          >
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 truncate">
                                {item.shortName}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">
                                {item.displayName}
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Quick Tegal Area Chips */}
                <div>
                  <div className="text-[10px] font-semibold text-slate-400 mb-1.5">
                    Atau coba titik cepat di Kota Tegal:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TEGAL_PRESETS.map((preset) => {
                      const isActive = customLabel === preset.name;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => {
                            setCoords({ lat: preset.lat, lng: preset.lng });
                            setCustomLabel(preset.name);
                            setResultOpen(true);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                            isActive
                              ? "bg-emerald-50 border-emerald-400 text-emerald-800"
                              : "bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {preset.name.replace("Koridor ", "").replace("Kawasan ", "")}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Radius Toggle */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Radius Pemindaian
                  </span>
                  <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200">
                    {RADIUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setRadius(opt.value);
                          setResultOpen(true);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          radius === opt.value
                            ? "bg-white text-emerald-700 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick trigger to reopen Result Sheet if closed */}
              {!resultOpen && analysis && (
                <button
                  onClick={openResultPanel}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-between shadow-sm transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Lihat Hasil: {analysis.saw.score}% ({analysis.saw.status})
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* FLOATING RIGHT CARD (Desktop) / BOTTOM SHEET (Mobile): Collapsible Result Sheet */}
      {resultOpen ? (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-auto sm:top-4 sm:right-4 z-30 sm:w-[375px] xl:w-[400px] pointer-events-auto">
          <AnalysisPanel
            analysis={analysis}
            loading={loading}
            isSavedForCompare={isCurrentSaved}
            savedCompareCount={savedLocations.length}
            visibleLayers={visibleLayers}
            bepValues={bepValues}
            onToggleLayer={toggleLayer}
            onBepChange={setBepValues}
            onSaveCompare={handleSaveCompare}
            onOpenCompare={() => setCompareOpen(true)}
            onOpenAddPoi={() => setAddPoiOpen(true)}
            onFocusPoi={(id) => setFocusedPoiId(id)}
            onClose={() => setResultOpen(false)}
          />
        </div>
      ) : (
        analysis && (
          <button
            onClick={openResultPanel}
            className={`${
              guideOpen ? "hidden sm:inline-flex" : "inline-flex"
            } fixed bottom-4 left-3 right-3 sm:left-auto sm:bottom-auto sm:top-4 sm:right-4 z-30 items-center justify-between sm:justify-start gap-2.5 px-4 py-3 sm:py-2.5 rounded-2xl sm:rounded-full bg-white/95 backdrop-blur-md shadow-xl border border-emerald-200 hover:border-emerald-400 transition`}
          >
            <span className="inline-flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  analysis.saw.statusColor === "emerald"
                    ? "bg-emerald-500"
                    : analysis.saw.statusColor === "amber"
                      ? "bg-amber-500"
                      : "bg-rose-500"
                }`}
              />
              <span className="text-xs font-extrabold text-slate-900">
                {analysis.saw.score}% {analysis.saw.status}
              </span>
            </span>
            <span className="text-xs font-bold text-emerald-600">
              Buka Hasil →
            </span>
          </button>
        )
      )}

      {/* SUBTLE BOTTOM-CENTER MAP HINT */}
      <div className="hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
        <div className="px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-emerald-200/90 shadow-md text-[11px] font-semibold text-slate-700 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 border border-emerald-700" />
          Area hijau = cakupan Kota Tegal • Klik peta atau geser pin untuk cek titik lain
        </div>
      </div>

      {/* ERROR TOAST */}
      {errorMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold shadow-lg">
          {errorMsg}
        </div>
      )}

      {/* MODALS */}
      <CompareModal
        isOpen={compareOpen}
        locations={savedLocations}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) =>
          setSavedLocations((prev) => prev.filter((item) => item.id !== id))
        }
        onSelectLocation={(loc) => {
          setCategoryId(loc.categoryId);
          setRadius(loc.radius);
          setCoords({ lat: loc.lat, lng: loc.lng });
          setCustomLabel(loc.label);
          setResultOpen(true);
        }}
      />

      <AddLocalPoiModal
        isOpen={addPoiOpen}
        defaultLat={coords.lat}
        defaultLng={coords.lng}
        activeCategoryId={categoryId}
        onClose={() => setAddPoiOpen(false)}
        onAdd={handleAddCustomPoi}
      />
    </div>
  );
}
