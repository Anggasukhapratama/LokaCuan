"use client";

import { useState } from "react";
import { Database, PlusCircle, X } from "lucide-react";
import { BusinessCategoryId, POICategory, POIItem } from "@/types/lokacuan";

interface AddLocalPoiModalProps {
  isOpen: boolean;
  defaultLat: number;
  defaultLng: number;
  activeCategoryId: BusinessCategoryId;
  onClose: () => void;
  onAdd: (poi: POIItem) => void;
}

export default function AddLocalPoiModal({
  isOpen,
  defaultLat,
  defaultLng,
  activeCategoryId,
  onClose,
  onAdd,
}: AddLocalPoiModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<POICategory>("education");
  const [subcategory, setSubcategory] = useState("Sekolah / Kampus");
  const [address, setAddress] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newPoi: POIItem = {
      id: `custom-${Date.now()}`,
      name: name.trim(),
      category,
      subcategory: subcategory.trim() || "Data Lokal",
      lat: defaultLat,
      lng: defaultLng,
      distance: 0,
      source: "user_custom",
      address: address.trim() || "Input Manual Pengguna",
      competitorFor: category === "competitor" ? [activeCategoryId] : undefined,
    };

    onAdd(newPoi);
    setName("");
    setAddress("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Tambah Data POI Lokal (Hybrid Data)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-200/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <p className="text-xs text-slate-500 leading-relaxed">
            Perkaya akurasi peta lokal dengan menambahkan sekolah, kantor, atau UMKM kompetitor yang belum tercatat di OpenStreetMap pada titik pin saat ini.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lokasi / Fasilitas *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: SMK Harapan Bangsa / Kopi Lokal Jaya"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori Layer
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const val = e.target.value as POICategory;
                  setCategory(val);
                  if (val === "education") setSubcategory("Sekolah / Kampus");
                  else if (val === "office_public") setSubcategory("Perkantoran");
                  else if (val === "crowd_hub") setSubcategory("Pusat Keramaian");
                  else setSubcategory("Kompetitor Lokal");
                }}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="education">Pendidikan</option>
                <option value="office_public">Perkantoran & Publik</option>
                <option value="crowd_hub">Keramaian Umum</option>
                <option value="competitor">Kompetitor Sejenis</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Sub-kategori
              </label>
              <input
                type="text"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alamat Singkat (Opsional)
            </label>
            <input
              type="text"
              placeholder="Jl. Mataram No. 12, Tegal"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-600">
            Koordinat Pin:{" "}
            <strong className="font-mono text-slate-800">
              {defaultLat.toFixed(5)}, {defaultLng.toFixed(5)}
            </strong>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <PlusCircle className="w-4 h-4" />
              Simpan & Hitung Ulang
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
