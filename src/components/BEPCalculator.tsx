"use client";

import { Calculator, TrendingUp, Users, Wallet } from "lucide-react";
import { formatRupiah } from "@/lib/geo";
import { BEPExportSummary } from "@/lib/pdf-export";

interface BEPCalculatorProps {
  monthlyRent: number;
  monthlyOperational: number;
  marginPerOrder: number;
  avgOrderValue: number;
  sawScore: number;
  onChange: (next: {
    monthlyRent: number;
    monthlyOperational: number;
    marginPerOrder: number;
  }) => void;
}

export function computeBEP(
  monthlyRent: number,
  monthlyOperational: number,
  marginPerOrder: number
): BEPExportSummary {
  const fixedCost = Math.max(0, monthlyRent) + Math.max(0, monthlyOperational);
  const safeMargin = Math.max(500, marginPerOrder);
  const monthlyTargetOrders = Math.ceil(fixedCost / safeMargin);
  const dailyTargetOrders = Math.ceil(monthlyTargetOrders / 30);

  return {
    monthlyRent,
    monthlyOperational,
    marginPerOrder: safeMargin,
    dailyTargetOrders,
    monthlyTargetOrders,
  };
}

export default function BEPCalculator({
  monthlyRent,
  monthlyOperational,
  marginPerOrder,
  avgOrderValue,
  sawScore,
  onChange,
}: BEPCalculatorProps) {
  const bep = computeBEP(monthlyRent, monthlyOperational, marginPerOrder);
  const totalFixed = monthlyRent + monthlyOperational;
  const breakEvenRevenue = bep.monthlyTargetOrders * Math.max(avgOrderValue, marginPerOrder);

  const feasibilityNote =
    bep.dailyTargetOrders <= 20
      ? {
          tone: "emerald",
          text: "Target sangat realistis untuk UMKM pemula di lokasi dengan skor baik.",
        }
      : bep.dailyTargetOrders <= 45
        ? {
            tone: "amber",
            text: "Target moderat. Pastikan promosi rutin & jam operasional optimal.",
          }
        : {
            tone: "rose",
            text: "Target cukup tinggi. Pertimbangkan negosiasi sewa atau naikkan margin paket bundling.",
          };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
          <Calculator className="w-4 h-4 text-emerald-600" />
          Simulasi Biaya & Margin
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Biaya Sewa Tempat / Bulan (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={250000}
              value={monthlyRent}
              onChange={(e) =>
                onChange({
                  monthlyRent: Math.max(0, Number(e.target.value) || 0),
                  monthlyOperational,
                  marginPerOrder,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Biaya Operasional Tetap / Bulan (Listrik, Gaji, Wi-Fi)
            </label>
            <input
              type="number"
              min={0}
              step={250000}
              value={monthlyOperational}
              onChange={(e) =>
                onChange({
                  monthlyRent,
                  monthlyOperational: Math.max(0, Number(e.target.value) || 0),
                  marginPerOrder,
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Estimasi Margin Bersih / Transaksi (Rp)
            </label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={marginPerOrder}
              onChange={(e) =>
                onChange({
                  monthlyRent,
                  monthlyOperational,
                  marginPerOrder: Math.max(500, Number(e.target.value) || 500),
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-emerald-600 text-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-100">
            <Users className="w-3.5 h-3.5" />
            Target Pembeli / Hari
          </div>
          <div className="mt-1.5 text-2xl font-extrabold tracking-tight">
            {bep.dailyTargetOrders}
            <span className="text-xs font-medium text-emerald-100 ml-1">
              org/hari
            </span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-100/90">
            Agar balik modal (30 hari kerja)
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
            Target / Bulan
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tracking-tight">
            {bep.monthlyTargetOrders}
            <span className="text-xs font-medium text-slate-500 ml-1">
              trx
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Omzet impas ~{formatRupiah(breakEvenRevenue)}
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-600">
            Total Biaya Tetap / Bulan
          </span>
        </div>
        <span className="text-sm font-bold text-slate-900">
          {formatRupiah(totalFixed)}
        </span>
      </div>

      <div
        className={`rounded-xl p-3 text-xs leading-relaxed border ${
          feasibilityNote.tone === "emerald"
            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
            : feasibilityNote.tone === "amber"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
        }`}
      >
        <span className="font-bold">Catatan Kelayakan Finansial: </span>
        {feasibilityNote.text}{" "}
        {sawScore >= 72
          ? "Dengan skor spasial yang Sangat Strategis, trafik sekitar mendukung pencapaian target ini."
          : "Kombinasikan dengan pemasaran online untuk menjaga kestabilan omzet harian."}
      </div>
    </div>
  );
}
