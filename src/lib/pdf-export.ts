import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { CATEGORY_MAP } from "@/lib/business-categories";
import { formatDistance, formatRupiah } from "@/lib/geo";
import { LocationAnalysis } from "@/types/lokacuan";

export interface BEPExportSummary {
  monthlyRent: number;
  monthlyOperational: number;
  marginPerOrder: number;
  dailyTargetOrders: number;
  monthlyTargetOrders: number;
}

export function exportAnalysisPDF(
  analysis: LocationAnalysis,
  bep?: BEPExportSummary
) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const category = CATEGORY_MAP[analysis.categoryId];

  // Header Banner
  doc.setFillColor(5, 150, 105); // emerald-600
  doc.rect(0, 0, 210, 30, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("LokaCuan — Laporan Analisis Kelayakan Lokasi", 14, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `WebGIS & SPK Metode Simple Additive Weighting (SAW) | Dicetak: ${new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}`,
    14,
    22
  );

  // Location & Score Box
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("1. Ringkasan Titik Lokasi", 14, 40);

  autoTable(doc, {
    startY: 44,
    theme: "grid",
    styles: { fontSize: 9.5, cellPadding: 3 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42] },
    body: [
      ["Kategori Usaha", category.name],
      ["Alamat / Area", analysis.address],
      [
        "Koordinat & Radius",
        `${analysis.lat.toFixed(5)}, ${analysis.lng.toFixed(5)} (Radius ${analysis.radius} m)`,
      ],
      [
        "Skor Kelayakan (SAW)",
        `${analysis.saw.score}% — ${analysis.saw.status.toUpperCase()}`,
      ],
      ["Target Pasar Utama", analysis.insight.targetMarket],
    ],
  });

  // SAW Breakdown Table
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let currentY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("2. Rincian Perhitungan SPK (Metode SAW)", 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [["Kriteria", "Sifat", "Bobot", "Temuan", "Normalisasi (r)", "Kontribusi"]],
    body: analysis.saw.criteria.map((c) => [
      c.label,
      c.type === "benefit" ? "Benefit" : "Cost",
      `${Math.round(c.weight * 100)}%`,
      `${c.rawValue} titik`,
      c.normalizedScore.toFixed(2),
      `${c.weightedScore.toFixed(1)} poin`,
    ]),
    styles: { fontSize: 9, cellPadding: 2.8 },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
  });

  // AI Insight & Strategies
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  currentY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("3. Rekomendasi Taktis Bisnis", 14, currentY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  const summaryLines = doc.splitTextToSize(analysis.insight.summary, 182);
  doc.text(summaryLines, 14, currentY + 6);
  currentY += 6 + summaryLines.length * 4.5 + 3;

  autoTable(doc, {
    startY: currentY,
    head: [["Aspek", "Poin Analisis"]],
    body: [
      [
        "Kekuatan Lokasi",
        analysis.insight.strengths.map((s) => `• ${s}`).join("\n") || "-",
      ],
      [
        "Risiko & Tantangan",
        analysis.insight.risks.map((r) => `• ${r}`).join("\n") || "-",
      ],
      [
        "Strategi Disarankan",
        analysis.insight.strategies.map((s) => `• ${s}`).join("\n") || "-",
      ],
    ],
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: { 0: { cellWidth: 42, fontStyle: "bold" } },
    headStyles: { fillColor: [5, 150, 105], textColor: [255, 255, 255] },
  });

  // BEP Section (if provided)
  if (bep) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    currentY = (doc as any).lastAutoTable.finalY + 8;
    if (currentY > 245) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("4. Estimasi Titik Impas (Break-Even Point / BEP)", 14, currentY);

    autoTable(doc, {
      startY: currentY + 4,
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 2.8 },
      body: [
        ["Biaya Sewa / Bulan", formatRupiah(bep.monthlyRent)],
        ["Biaya Operasional / Bulan", formatRupiah(bep.monthlyOperational)],
        ["Total Biaya Tetap / Bulan", formatRupiah(bep.monthlyRent + bep.monthlyOperational)],
        ["Estimasi Margin / Transaksi", formatRupiah(bep.marginPerOrder)],
        [
          "Target Pembeli / Hari (30 hari)",
          `${bep.dailyTargetOrders} transaksi/hari (${bep.monthlyTargetOrders} transaksi/bulan)`,
        ],
      ],
    });
  }

  // Top POIs List
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  currentY = (doc as any).lastAutoTable.finalY + 8;
  if (currentY > 235) {
    doc.addPage();
    currentY = 20;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("5. Daftar Fasilitas & Kompetitor Terdekat (Top 15)", 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [["Nama Titik (POI)", "Kategori", "Jarak", "Sumber"]],
    body: analysis.pois.slice(0, 15).map((p) => [
      p.name,
      p.subcategory,
      formatDistance(p.distance),
      p.source === "google_places"
        ? "Google Maps"
        : p.source === "osm"
          ? "OpenStreetMap"
          : p.source === "local_seed"
            ? "Database Lokal"
            : "Input Manual",
    ]),
    styles: { fontSize: 8.5, cellPadding: 2.4 },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255] },
  });

  const safeSlug = analysis.label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 32);
  doc.save(`LokaCuan-${category.id}-${safeSlug || "laporan"}.pdf`);
}
