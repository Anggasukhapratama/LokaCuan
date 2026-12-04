import { BusinessCategoryConfig, BusinessCategoryId } from "@/types/lokacuan";

export const BUSINESS_CATEGORIES: BusinessCategoryConfig[] = [
  {
    id: "coffee_shop",
    name: "Coffee Shop & Kafe",
    shortName: "Coffee Shop",
    description:
      "Cocok dekat perkantoran, kampus, dan pusat keramaian dengan daya beli menengah.",
    icon: "coffee",
    accentColor: "#b45309",
    weights: [
      {
        key: "office_public",
        label: "Perkantoran & Bank",
        type: "benefit",
        weight: 0.35,
        benchmark: 6,
      },
      {
        key: "education",
        label: "Sekolah & Kampus",
        type: "benefit",
        weight: 0.3,
        benchmark: 5,
      },
      {
        key: "crowd_hub",
        label: "Keramaian & Akses",
        type: "benefit",
        weight: 0.2,
        benchmark: 5,
      },
      {
        key: "competitor",
        label: "Kompetitor Sejenis",
        type: "cost",
        weight: 0.15,
        benchmark: 4,
      },
    ],
    defaultBEP: {
      monthlyRent: 3500000,
      monthlyOperational: 4500000,
      marginPerOrder: 12000,
      avgOrderValue: 22000,
    },
    competitorKeywords: ["coffee", "kopi", "cafe", "kafe", "kedai", "roastery", "espresso"],
  },
  {
    id: "fotokopi",
    name: "Fotokopi & ATK",
    shortName: "Fotokopi/ATK",
    description:
      "Sangat bergantung pada kedekatan dengan sekolah, kampus, dan instansi pemerintahan.",
    icon: "printer",
    accentColor: "#2563eb",
    weights: [
      {
        key: "education",
        label: "Sekolah & Kampus",
        type: "benefit",
        weight: 0.5,
        benchmark: 5,
      },
      {
        key: "office_public",
        label: "Perkantoran & Layanan Publik",
        type: "benefit",
        weight: 0.25,
        benchmark: 5,
      },
      {
        key: "crowd_hub",
        label: "Akses Jalan & Keramaian",
        type: "benefit",
        weight: 0.15,
        benchmark: 4,
      },
      {
        key: "competitor",
        label: "Kompetitor Sejenis",
        type: "cost",
        weight: 0.1,
        benchmark: 3,
      },
    ],
    defaultBEP: {
      monthlyRent: 2000000,
      monthlyOperational: 2500000,
      marginPerOrder: 6000,
      avgOrderValue: 12000,
    },
    competitorKeywords: ["fotokopi", "fotocopy", "copy", "atk", "print", "percetakan", "stationery"],
  },
  {
    id: "kuliner",
    name: "Kuliner / Warung Makan",
    shortName: "Kuliner",
    description:
      "Membutuhkan trafik harian tinggi dari pekerja kantor, pelajar, dan pusat aktivitas.",
    icon: "utensils",
    accentColor: "#ea580c",
    weights: [
      {
        key: "office_public",
        label: "Perkantoran & Layanan Publik",
        type: "benefit",
        weight: 0.35,
        benchmark: 6,
      },
      {
        key: "education",
        label: "Sekolah & Kampus",
        type: "benefit",
        weight: 0.25,
        benchmark: 5,
      },
      {
        key: "crowd_hub",
        label: "Keramaian Umum & Pasar",
        type: "benefit",
        weight: 0.25,
        benchmark: 5,
      },
      {
        key: "competitor",
        label: "Kompetitor Sejenis",
        type: "cost",
        weight: 0.15,
        benchmark: 6,
      },
    ],
    defaultBEP: {
      monthlyRent: 2500000,
      monthlyOperational: 3500000,
      marginPerOrder: 8000,
      avgOrderValue: 18000,
    },
    competitorKeywords: ["warung", "makan", "kuliner", "resto", "restaurant", "ayam", "bakso", "mie", "soto", "warteg", "nasi"],
  },
  {
    id: "laundry",
    name: "Laundry Kiloan",
    shortName: "Laundry",
    description:
      "Ideal di sekitar kampus, area kos mahasiswa/pekerja, dan perumahan padat.",
    icon: "shirt",
    accentColor: "#0891b2",
    weights: [
      {
        key: "education",
        label: "Kampus & Area Pelajar",
        type: "benefit",
        weight: 0.45,
        benchmark: 4,
      },
      {
        key: "office_public",
        label: "Perkantoran & RS",
        type: "benefit",
        weight: 0.2,
        benchmark: 5,
      },
      {
        key: "crowd_hub",
        label: "Keramaian & Akses",
        type: "benefit",
        weight: 0.2,
        benchmark: 4,
      },
      {
        key: "competitor",
        label: "Kompetitor Sejenis",
        type: "cost",
        weight: 0.15,
        benchmark: 3,
      },
    ],
    defaultBEP: {
      monthlyRent: 1800000,
      monthlyOperational: 2700000,
      marginPerOrder: 10000,
      avgOrderValue: 20000,
    },
    competitorKeywords: ["laundry", "binatu", "cuci", "dry cleaning"],
  },
  {
    id: "barbershop",
    name: "Barbershop",
    shortName: "Barbershop",
    description:
      "Efektif di koridor komersial strategis yang mudah diakses pekerja dan anak muda.",
    icon: "scissors",
    accentColor: "#7c3aed",
    weights: [
      {
        key: "crowd_hub",
        label: "Keramaian & Akses Jalan",
        type: "benefit",
        weight: 0.35,
        benchmark: 5,
      },
      {
        key: "office_public",
        label: "Perkantoran & Bank",
        type: "benefit",
        weight: 0.3,
        benchmark: 5,
      },
      {
        key: "education",
        label: "Sekolah & Kampus",
        type: "benefit",
        weight: 0.2,
        benchmark: 4,
      },
      {
        key: "competitor",
        label: "Kompetitor Sejenis",
        type: "cost",
        weight: 0.15,
        benchmark: 3,
      },
    ],
    defaultBEP: {
      monthlyRent: 2200000,
      monthlyOperational: 3000000,
      marginPerOrder: 18000,
      avgOrderValue: 30000,
    },
    competitorKeywords: ["barber", "pangkas", "salon", "haircut", "cukur"],
  },
];

export const CATEGORY_MAP: Record<BusinessCategoryId, BusinessCategoryConfig> =
  BUSINESS_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<BusinessCategoryId, BusinessCategoryConfig>
  );

export const RADIUS_OPTIONS = [
  { value: 300, label: "300 m", note: "Jangkauan jalan kaki cepat" },
  { value: 500, label: "500 m", note: "Radius standar UMKM" },
  { value: 1000, label: "1 km", note: "Cakupan area kelurahan" },
];
