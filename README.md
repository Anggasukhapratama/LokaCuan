# LokaCuan — WebGIS & SPK Penentuan Lokasi Usaha UMKM

Aplikasi **WebGIS** berbasis **Sistem Pendukung Keputusan (SPK)** metode **Simple Additive Weighting (SAW)** untuk membantu pelaku UMKM dan calon wirausahawan menentukan lokasi buka usaha paling strategis berdasarkan data spasial fasilitas umum, pusat keramaian, dan tingkat kompetisi.

## Fitur Utama

1. **Peta Interaktif & Pemindaian Spasial (Leaflet 1.9.4 + OpenStreetMap)**
   - Draggable marker & klik langsung di peta dengan visualisasi lingkaran radius (`300m`, `500m`, `1km`).
   - Pencarian alamat/jalan/kelurahan di seluruh Indonesia via **Nominatim API**.
   - Pemindaian otomatis POI (Pendidikan, Perkantoran & Layanan Publik, Keramaian Umum, Kompetitor) via **Overpass API**.
   - **Strategi Hybrid Data & Caching**: Dilengkapi data seed lokal Kota Tegal, fitur input manual **+ POI Lokal**, serta caching query server-side untuk menghindari rate-limit saat demo.
   - **Filter Layer Peta**: Toggle kategori ikon secara real-time.

2. **Mesin SPK Metode Simple Additive Weighting (SAW)**
   - Pembobotan dinamis untuk 5 kategori usaha: **Coffee Shop**, **Fotokopi/ATK**, **Kuliner**, **Laundry**, dan **Barbershop**.
   - Transparansi rumus normalisasi (`Benefit` & `Cost`), bobot, dan kontribusi poin per kriteria.

3. **Analisis & Pendukung Keputusan Bisnis**
   - **Rekomendasi Taktis Otomatis (AI Insight)**: Berjalan langsung dengan LokaCuan Smart Engine tanpa API key, dan otomatis menggunakan **Google Gemini API** jika `GEMINI_API_KEY` diisi di `.env.local`.
   - **Compare Mode**: Bandingkan hingga 3 titik lokasi berdampingan untuk melihat rekomendasi terbaik.
   - **Kalkulator BEP Sederhana**: Hitung target pembeli per hari & per bulan agar balik modal.
   - **Ekspor Laporan PDF**: Unduh dokumen ringkas berisi skor SAW, strategi bisnis, estimasi BEP, dan daftar POI terdekat.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Konfigurasi Opsional (`.env.local`)

Salin `.env.example` menjadi `.env.local` jika ingin mengaktifkan narasi AI menggunakan Gemini API:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```
