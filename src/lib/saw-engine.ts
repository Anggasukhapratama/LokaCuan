import { CATEGORY_MAP } from "@/lib/business-categories";
import {
  BusinessCategoryId,
  FeasibilityStatus,
  POIItem,
  SAWCriterionBreakdown,
  SAWResult,
} from "@/types/lokacuan";

/**
 * Simple Additive Weighting (SAW) Decision Engine
 *
 * Rumus:
 * 1. Normalisasi Benefit: r_ij = min(x_ij / benchmark_j, 1)
 * 2. Normalisasi Cost (Kompetitor): r_ij = 1 / (1 + x_ij / tolerance_j)
 *    (0 kompetitor => r_ij = 1.0; semakin banyak kompetitor => skor semakin turun secara halus)
 * 3. Nilai Preferensi: V_i = (sum(w_j * r_ij)) * 100
 */
export function calculateSAW(
  pois: POIItem[],
  categoryId: BusinessCategoryId,
  radius: number
): SAWResult {
  const config = CATEGORY_MAP[categoryId];

  const counts = {
    education: 0,
    office_public: 0,
    crowd_hub: 0,
    competitor: 0,
    total: pois.length,
  };

  for (const poi of pois) {
    counts[poi.category] += 1;
  }

  // Scale benchmark slightly with radius so 300m isn't unfairly penalized vs 1000m
  const radiusFactor = radius <= 300 ? 0.65 : radius <= 500 ? 1.0 : 1.45;

  const criteria: SAWCriterionBreakdown[] = config.weights.map((w) => {
    const rawValue = counts[w.key];
    const effectiveBenchmark = Math.max(1, Math.round(w.benchmark * radiusFactor));

    let normalizedScore = 0;
    let explanation = "";

    if (w.type === "benefit") {
      normalizedScore = Math.min(rawValue / effectiveBenchmark, 1);
      if (rawValue === 0) {
        explanation = `Belum terdeteksi titik ${w.label.toLowerCase()} di radius ini.`;
      } else if (normalizedScore >= 0.85) {
        explanation = `Sangat kuat (${rawValue} titik, memenuhi target ideal ${effectiveBenchmark}).`;
      } else if (normalizedScore >= 0.5) {
        explanation = `Cukup baik (${rawValue} dari target ideal ${effectiveBenchmark} titik).`;
      } else {
        explanation = `Masih terbatas (${rawValue} dari target ideal ${effectiveBenchmark} titik).`;
      }
    } else {
      // Cost criterion: fewer competitors -> higher score
      normalizedScore = 1 / (1 + rawValue / effectiveBenchmark);
      if (rawValue === 0) {
        explanation = "Belum ada kompetitor sejenis terdeteksi (peluang pionir tinggi).";
      } else if (rawValue <= Math.ceil(effectiveBenchmark * 0.5)) {
        explanation = `Persaingan sehat (${rawValue} kompetitor sejenis di sekitar).`;
      } else {
        explanation = `Persaingan cukup ketat (${rawValue} kompetitor sejenis di radius ini).`;
      }
    }

    const weightedScore = Number((w.weight * normalizedScore * 100).toFixed(1));

    return {
      key: w.key,
      label: w.label,
      type: w.type,
      weight: w.weight,
      rawValue,
      benchmark: effectiveBenchmark,
      normalizedScore: Number(normalizedScore.toFixed(3)),
      weightedScore,
      explanation,
    };
  });

  const totalScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(criteria.reduce((sum, item) => sum + item.weightedScore, 0))
    )
  );

  let status: FeasibilityStatus = "Kurang Strategis";
  let statusColor: "emerald" | "amber" | "rose" = "rose";

  if (totalScore >= 72) {
    status = "Sangat Strategis";
    statusColor = "emerald";
  } else if (totalScore >= 48) {
    status = "Cukup Potensial";
    statusColor = "amber";
  }

  return {
    score: totalScore,
    status,
    statusColor,
    criteria,
    counts,
  };
}
