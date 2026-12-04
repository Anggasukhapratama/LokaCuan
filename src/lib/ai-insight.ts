import { CATEGORY_MAP } from "@/lib/business-categories";
import {
  AIInsightResult,
  BusinessCategoryId,
  POIItem,
  SAWResult,
} from "@/types/lokacuan";

function buildLocalTacticalInsight(
  categoryId: BusinessCategoryId,
  address: string,
  radius: number,
  pois: POIItem[],
  saw: SAWResult
): AIInsightResult {
  const category = CATEGORY_MAP[categoryId];
  const { education, office_public, crowd_hub, competitor } = saw.counts;

  const nearestEdu = pois.find((p) => p.category === "education");
  const nearestOffice = pois.find((p) => p.category === "office_public");
  const nearestCrowd = pois.find((p) => p.category === "crowd_hub");
  const nearestComp = pois.find((p) => p.category === "competitor");

  const strengths: string[] = [];
  const risks: string[] = [];
  const strategies: string[] = [];

  if (education >= 3) {
    strengths.push(
      `Dekat dengan ${education} institusi pendidikan${nearestEdu ? ` (terdekat: ${nearestEdu.name}, ${nearestEdu.distance}m)` : ""}, menciptakan trafik harian rutin.`
    );
  } else if (education > 0 && nearestEdu) {
    strengths.push(
      `Terdapat ${education} titik pendidikan di sekitar lokasi (terdekat: ${nearestEdu.name}).`
    );
  } else {
    risks.push(
      `Minim fasilitas pendidikan dalam radius ${radius}m sehingga segmen pelajar/mahasiswa terbatas.`
    );
  }

  if (office_public >= 3) {
    strengths.push(
      `Dikelilingi ${office_public} perkantoran/layanan publik${nearestOffice ? ` seperti ${nearestOffice.name}` : ""} yang mendukung daya beli stabil pada jam kerja.`
    );
  } else if (office_public > 0 && nearestOffice) {
    strengths.push(
      `Didukung ${office_public} perkantoran/fasilitas publik (terdekat: ${nearestOffice.name}).`
    );
  } else {
    risks.push(
      `Aktivitas perkantoran dan bank relatif sepi di radius ${radius}m.`
    );
  }

  if (crowd_hub >= 2) {
    strengths.push(
      `Aksesibilitas & keramaian tinggi (${crowd_hub} pusat aktivitas${nearestCrowd ? ` termasuk ${nearestCrowd.name}` : ""}).`
    );
  } else if (crowd_hub === 0) {
    risks.push(
      `Tidak terdeteksi simpul keramaian besar (pasar/stasiun/mall) di radius ${radius}m; perlu promosi digital aktif.`
    );
  }

  if (competitor === 0) {
    strengths.push(
      `Belum ada kompetitor ${category.shortName} terdeteksi di radius ${radius}m — peluang kuat menjadi pionir area.`
    );
  } else if (competitor <= 2) {
    risks.push(
      `Terdapat ${competitor} kompetitor sejenis${nearestComp ? ` (${nearestComp.name})` : ""}. Persaingan masih sehat namun tetap butuh diferensiasi.`
    );
  } else {
    risks.push(
      `Tingkat persaingan ketat dengan ${competitor} kompetitor sejenis${nearestComp ? ` (terdekat: ${nearestComp.name}, ${nearestComp.distance}m)` : ""}.`
    );
  }

  // Category-specific tactical recommendations
  if (categoryId === "coffee_shop") {
    if (education >= office_public) {
      strategies.push(
        "Sediakan paket hemat pelajar/mahasiswa (Rp12rb–Rp18rb), Wi-Fi cepat, dan colokan listrik di tiap meja."
      );
    } else {
      strategies.push(
        "Fokus pada layanan Grab & Go pagi hari untuk pekerja kantor serta paket bundling kopi + snack rapat."
      );
    }
    strategies.push(
      competitor >= 2
        ? "Tonjolkan konsep unik (misal: signature kopi lokal/poci modern atau jam buka lebih awal pukul 07.00)."
        : "Bangun program loyalitas stamp-card untuk mengunci pelanggan rutin di sekitar lokasi."
    );
  } else if (categoryId === "fotokopi") {
    strategies.push(
      "Sediakan layanan kirim file via WhatsApp (cetak tanpa antre) agar pelajar dan pegawai kantor lebih efisien."
    );
    strategies.push(
      education >= 2
        ? "Lengkapi stok ATK ujian, jilid skripsi/makalah ekspres, dan promo paket cetak tugas kelompok."
        : "Perluas layanan ke cetak dokumen administrasi, materai, laminating, dan pembayaran PPOB."
    );
  } else if (categoryId === "kuliner") {
    strategies.push(
      "Optimalkan jam sibuk makan siang (11.30–14.00) dengan paket menu cepat saji dan harga transparan."
    );
    strategies.push(
      "Daftarkan ke GoFood/GrabFood/ShopeeFood serta tawarkan sistem katering harian untuk kantor/sekolah sekitar."
    );
  } else if (categoryId === "laundry") {
    strategies.push(
      "Tawarkan layanan antar-jemput gratis dalam radius 1 km dan paket langganan bulanan khusus anak kos."
    );
    strategies.push(
      "Sediakan opsi Express 6 Jam untuk membedakan dari laundry reguler di sekitar lokasi."
    );
  } else {
    strategies.push(
      "Terapkan sistem booking WhatsApp dan promo potong rambut rutin (misal gratis 1x setelah 6x kunjungan)."
    );
    strategies.push(
      "Maksimalkan pencahayaan fasad toko dan papan nama jelas agar menarik pengendara di koridor utama."
    );
  }

  const targetMarket =
    education > office_public
      ? "Pelajar, Mahasiswa, dan Tenaga Pendidik"
      : office_public > 0
        ? "Pegawai Kantor, Pengunjung Layanan Publik, dan Pekerja Harian"
        : "Warga Sekitar dan Pengunjung Koridor Komersial";

  const headline =
    saw.score >= 72
      ? `Lokasi ${saw.status} (${saw.score}%) untuk ${category.shortName}`
      : saw.score >= 48
        ? `Lokasi ${saw.status} (${saw.score}%) — Butuh Diferensiasi`
        : `Risiko Tinggi (${saw.score}%) — Pertimbangkan Titik Alternatif`;

  const summary = `Di sekitar ${address} (radius ${radius}m), terdeteksi ${education} fasilitas pendidikan, ${office_public} perkantoran/layanan publik, ${crowd_hub} pusat keramaian, dan ${competitor} kompetitor ${category.shortName}. Berdasarkan perhitungan metode SAW, titik ini memperoleh skor kelayakan ${saw.score}% (${saw.status}).`;

  return {
    headline,
    summary,
    strengths: strengths.slice(0, 3),
    risks: risks.slice(0, 3),
    strategies: strategies.slice(0, 3),
    targetMarket,
    provider: "local_engine",
  };
}

export async function generateAIInsight(
  categoryId: BusinessCategoryId,
  address: string,
  radius: number,
  pois: POIItem[],
  saw: SAWResult
): Promise<AIInsightResult> {
  const fallback = buildLocalTacticalInsight(
    categoryId,
    address,
    radius,
    pois,
    saw
  );

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return fallback;
  }

  try {
    const category = CATEGORY_MAP[categoryId];
    const topPois = pois
      .slice(0, 12)
      .map((p) => `- ${p.name} (${p.subcategory}, ${p.distance}m)`)
      .join("\n");

    const prompt = `Kamu adalah konsultan bisnis UMKM & WebGIS di Indonesia. Analisis hasil SPK metode SAW berikut dalam Bahasa Indonesia yang ringkas, taktis, dan mudah dipahami pelaku UMKM.
Kategori Usaha: ${category.name}
Lokasi: ${address} (Radius: ${radius} meter)
Skor SAW: ${saw.score}% (${saw.status})
Jumlah POI: Pendidikan=${saw.counts.education}, Perkantoran/Publik=${saw.counts.office_public}, Keramaian=${saw.counts.crowd_hub}, Kompetitor=${saw.counts.competitor}
Contoh POI terdekat:
${topPois || "- Tidak ada data POI"}

Balas HANYA dalam JSON valid tanpa markdown dengan struktur:
{
  "headline": "judul singkat 1 kalimat",
  "summary": "ringkasan 2 kalimat",
  "strengths": ["poin kekuatan 1", "poin kekuatan 2"],
  "risks": ["poin risiko 1", "poin risiko 2"],
  "strategies": ["strategi taktis 1", "strategi taktis 2", "strategi taktis 3"],
  "targetMarket": "segmen target utama"
}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeout);

    if (!res.ok) return fallback;

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return fallback;

    const parsed = JSON.parse(rawText);
    if (!parsed.summary || !Array.isArray(parsed.strategies)) {
      return fallback;
    }

    return {
      headline: String(parsed.headline || fallback.headline),
      summary: String(parsed.summary),
      strengths: Array.isArray(parsed.strengths)
        ? parsed.strengths.map(String).slice(0, 3)
        : fallback.strengths,
      risks: Array.isArray(parsed.risks)
        ? parsed.risks.map(String).slice(0, 3)
        : fallback.risks,
      strategies: parsed.strategies.map(String).slice(0, 3),
      targetMarket: String(parsed.targetMarket || fallback.targetMarket),
      provider: "gemini",
    };
  } catch {
    return fallback;
  }
}
