# Rencana App HP (Expo) – Deteksi Parkir Mobil & Slot Kosong

Dokumen ini adalah rencana langkah demi langkah untuk membuat app HP dengan **Expo** yang memakai model YOLO hasil training (`best.pt`). Setiap tahap punya **cek "lolos"** – jangan lanjut ke tahap berikutnya sebelum ceknya berhasil. Dengan cara ini, kalau ada error, kamu langsung tahu letaknya di mana.

---

## 1. Gambaran arsitektur

```
┌──────────────┐   foto (HTTP POST)   ┌─────────────────────────┐
│  App Expo    │ ───────────────────► │ Server Python (FastAPI) │
│  (HP)        │                      │  - potong barisan depan │
│  - ambil foto│ ◄─────────────────── │  - YOLO best.pt         │
│  - gambar    │   JSON: jumlah mobil,│  - kembalikan kotak     │
│    kotak     │   kosong, koordinat  └─────────────────────────┘
└──────────────┘
```

**Kenapa model tidak dijalankan langsung di HP?**
- Menjalankan `.onnx` di HP butuh modul native (`onnxruntime-react-native`), jadi **tidak jalan di Expo Go** dan harus pakai development build. Langkah ini paling rawan error.
- Pemotongan barisan depan, resize, dan NMS harus ditulis ulang di JavaScript. Di Python, semuanya sudah ada dan sudah teruji di Colab.
- Model 38 MB dengan input 1280×1280 cukup berat untuk HP.

Dengan server, **app Expo cukup mengirim foto dan menampilkan hasil**, sehingga bisa dites langsung di Expo Go.

---

## 2. Yang perlu disiapkan

| Kebutuhan | Keterangan |
|---|---|
| Laptop | Untuk menjalankan server. Windows, Mac, atau Linux bisa. |
| Python **3.11** | Hindari versi terbaru yang belum didukung PyTorch. 3.10–3.12 aman. |
| Node.js LTS | Untuk Expo |
| HP + aplikasi **Expo Go** | Versi Expo Go harus cocok dengan SDK proyek (dibuat dengan `create-expo-app@latest` agar cocok) |
| File `best.pt` | Unduh dari Drive: `Gambar Projek Comvis/hasil_yolo/best.pt` |
| Jaringan | HP dan laptop **di jaringan yang sama**. Disarankan **hotspot HP** (lihat bagian 7). |

Struktur folder yang disarankan:

```
parkir-app/
├── server/
│   ├── main.py
│   ├── requirements.txt
│   └── best.pt          ← dari Drive
└── app/                 ← proyek Expo
    ├── App.tsx
    └── .env
```

---

## 3. Tahap 1 – Server Python

### 3.1 Buat virtual environment dan instal library

```bash
cd parkir-app/server
python -m venv venv
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

`requirements.txt`:

```
ultralytics==8.4.231
fastapi
uvicorn[standard]
python-multipart
```

> Versi `ultralytics` dikunci ke **8.4.231**, sama persis dengan versi saat training di Colab, supaya `best.pt` pasti bisa dibuka.
> `python-multipart` **wajib**. Tanpa library ini, FastAPI error saat menerima upload foto.

### 3.2 `main.py`

```python
"""Server deteksi parkir barisan depan (kelas 0 = mobil, 1 = kosong)."""
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO

# ================== PENGATURAN ==================
FOLDER = Path(__file__).parent
CONF = 0.10        # ambang confidence (dipilih saat evaluasi di Colab)
IMGSZ = 1280       # ukuran input model, sama dengan saat training
LEBAR_CROP = 2000  # potongan barisan depan di-resize ke lebar ini (sama dengan training)
NAMA = {0: "mobil", 1: "kosong"}

# Kamera TETAP? Isi area barisan depan sebagai pecahan tinggi foto,
# contoh (0.50, 0.70) artinya potong dari 50% sampai 70% tinggi foto.
# Biarkan None untuk deteksi barisan depan otomatis (pakai detektor mobil COCO).
ROI_TETAP = None
# ================================================

model = YOLO(str(FOLDER / "best.pt"))
coco = YOLO("yolo11l.pt") if ROI_TETAP is None else None  # diunduh otomatis saat pertama kali

# Pemanasan supaya request pertama tidak lambat
model.predict(np.zeros((345, LEBAR_CROP, 3), np.uint8), imgsz=IMGSZ, verbose=False)

app = FastAPI(title="Deteksi Parkir")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


def roi_auto(img):
    """Cari barisan mobil paling depan (paling bawah di foto) dengan detektor COCO."""
    H = img.shape[0]
    r = coco.predict(img, classes=[2, 5, 7], conf=0.25, verbose=False)[0]  # car, bus, truck
    b = r.boxes.xyxy.cpu().numpy()
    if len(b) == 0:
        return int(0.60 * H), H                      # cadangan: 40% bawah foto
    mh = float(np.median(b[:, 3] - b[:, 1]))         # tinggi mobil rata-rata
    ymax = float(b[:, 3].max())                      # dasar mobil paling depan
    depan = b[b[:, 3] >= ymax - 1.0 * mh]            # mobil di barisan yang sama
    y0 = max(0.0, float(depan[:, 1].min()) - 0.25 * mh)
    y1 = min(float(H), ymax + 0.15 * mh)
    return int(y0), int(y1)


@app.get("/cek")
def cek():
    return {"status": "ok", "kelas": NAMA, "roi_tetap": ROI_TETAP}


@app.post("/deteksi")
async def deteksi(
    foto: UploadFile = File(...),
    roi_y0: float | None = Form(None),   # opsional: atur area potong dari app
    roi_y1: float | None = Form(None),
):
    data = np.frombuffer(await foto.read(), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="File yang dikirim bukan gambar")
    H, W = img.shape[:2]

    # 1) Tentukan area barisan depan
    if roi_y0 is not None and roi_y1 is not None:
        y0, y1 = int(roi_y0 * H), int(roi_y1 * H)
    elif ROI_TETAP is not None:
        y0, y1 = int(ROI_TETAP[0] * H), int(ROI_TETAP[1] * H)
    else:
        y0, y1 = roi_auto(img)
    if y1 - y0 < 10:
        raise HTTPException(status_code=422, detail="Area barisan depan terlalu kecil")

    # 2) Potong lalu resize ke lebar 2000 px (sama seperti data training)
    s = LEBAR_CROP / W
    crop = cv2.resize(img[y0:y1], (LEBAR_CROP, max(1, round((y1 - y0) * s))))

    # 3) Prediksi
    r = model.predict(crop, imgsz=IMGSZ, conf=CONF, verbose=False)[0]

    # 4) Kembalikan koordinat ke ukuran foto asli
    kotak = []
    for (x1, ya, x2, yb), c, p in zip(
        r.boxes.xyxy.tolist(), r.boxes.cls.tolist(), r.boxes.conf.tolist()
    ):
        kotak.append({
            "kelas": NAMA[int(c)],
            "conf": round(float(p), 3),
            "x1": x1 / s, "y1": ya / s + y0,
            "x2": x2 / s, "y2": yb / s + y0,
        })

    return {
        "lebar": W, "tinggi": H,
        "roi": [y0, y1],
        "mobil": sum(k["kelas"] == "mobil" for k in kotak),
        "kosong": sum(k["kelas"] == "kosong" for k in kotak),
        "kotak": kotak,
    }
```

### 3.3 Jalankan server

```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

> `--host 0.0.0.0` **wajib** supaya HP bisa mengakses laptop. Tanpa opsi ini, server hanya bisa diakses dari laptop itu sendiri.

### ✅ Cek lolos tahap 1
1. Buka `http://localhost:8000/cek` di browser laptop. Harus muncul `{"status":"ok", ...}`.
2. Buka `http://localhost:8000/docs`, pilih **POST /deteksi** → *Try it out*, lalu upload salah satu foto test (misalnya `WhatsApp Image 2026-12-09 at 07.26.07.jpeg`).
3. Jumlah `mobil` dan `kosong` di hasilnya harus **mirip dengan hasil sel 7 di Colab** untuk foto yang sama (contoh: foto 9 Des 07.26 → sekitar 13 mobil).

Kalau hasilnya jauh berbeda dari Colab, **jangan lanjut ke Expo**. Masalahnya ada di server, lihat bagian 8.

---

## 4. Tahap 2 – Server bisa diakses dari HP

1. Cari IP laptop:
   - Windows: `ipconfig` → baris *IPv4 Address* (contoh `192.168.43.120`)
   - Mac/Linux: `ifconfig` atau `ip a`
2. Di **browser HP**, buka `http://IP-LAPTOP:8000/cek`.

### ✅ Cek lolos tahap 2
Muncul `{"status":"ok"...}` di browser HP.

Kalau tidak bisa dibuka:
- Pastikan HP dan laptop di jaringan yang sama.
- **Windows Firewall**: izinkan Python di jaringan *Private*, atau saat muncul pop-up firewall pertama kali, klik *Allow*.
- **Wi-Fi kampus** sering memblokir koneksi antar perangkat (*client isolation*). Solusinya: nyalakan **hotspot HP** dan sambungkan laptop ke hotspot itu.

---

## 5. Tahap 3 – App Expo

### 5.1 Buat proyek

```bash
cd parkir-app
npx create-expo-app@latest app --template blank-typescript
cd app
npx expo install expo-image-picker
```

> Pakai **`npx expo install`**, bukan `npm install`, supaya versi library otomatis cocok dengan SDK Expo. Ini mencegah banyak error.
> Template `blank-typescript` dipakai supaya cukup satu file `App.tsx`, tanpa expo-router.

### 5.2 `.env` (di folder `app/`)

```
EXPO_PUBLIC_API_URL=http://192.168.43.120:8000
```

Ganti dengan IP laptopmu dari tahap 2. Setiap kali `.env` diubah, **restart** Expo (`Ctrl+C` lalu `npx expo start -c`).

### 5.3 `app.json` – tambahkan teks izin kamera dan galeri

Di dalam `"expo": { ... }`, tambahkan:

```json
"plugins": [
  [
    "expo-image-picker",
    {
      "photosPermission": "App memerlukan akses galeri untuk memilih foto parkiran.",
      "cameraPermission": "App memerlukan kamera untuk memotret parkiran."
    }
  ]
]
```

### 5.4 `App.tsx`

```tsx
import { useState } from 'react';
import {
  ActivityIndicator, Button, Image, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const API = process.env.EXPO_PUBLIC_API_URL ?? '';

type Kotak = { kelas: 'mobil' | 'kosong'; conf: number; x1: number; y1: number; x2: number; y2: number };
type Hasil = { lebar: number; tinggi: number; roi: [number, number]; mobil: number; kosong: number; kotak: Kotak[] };

const WARNA = { mobil: '#ff3c3c', kosong: '#28dc28' };

export default function App() {
  const { width } = useWindowDimensions();
  const [foto, setFoto] = useState<{ uri: string; w: number; h: number } | null>(null);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pilihFoto(pakaiKamera: boolean) {
    setError(null);
    const izin = pakaiKamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) {
      setError('Izin kamera/galeri ditolak. Aktifkan di pengaturan HP.');
      return;
    }
    const opsi: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const r = pakaiKamera
      ? await ImagePicker.launchCameraAsync(opsi)
      : await ImagePicker.launchImageLibraryAsync(opsi);
    if (r.canceled || !r.assets?.length) return;

    const a = r.assets[0];
    setFoto({ uri: a.uri, w: a.width, h: a.height });
    setHasil(null);
    await kirim(a.uri);
  }

  async function kirim(uri: string) {
    if (!API) {
      setError('EXPO_PUBLIC_API_URL belum diisi di file .env');
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60000); // batas 60 detik
    try {
      const form = new FormData();
      // Jangan set header Content-Type manual; fetch mengisinya otomatis.
      form.append('foto', { uri, name: 'foto.jpg', type: 'image/jpeg' } as any);
      const res = await fetch(`${API}/deteksi`, { method: 'POST', body: form, signal: ctrl.signal });
      if (!res.ok) throw new Error(`Server membalas ${res.status}: ${await res.text()}`);
      setHasil((await res.json()) as Hasil);
    } catch (e: any) {
      setError(
        e?.name === 'AbortError'
          ? 'Server terlalu lama merespons. Cek apakah server masih jalan.'
          : `Gagal menghubungi server (${API}): ${e?.message ?? e}`,
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  // Ukuran tampilan foto & skala koordinat kotak
  const lebarTampil = width - 32;
  const asliW = hasil?.lebar ?? foto?.w ?? 1;
  const asliH = hasil?.tinggi ?? foto?.h ?? 1;
  const skala = lebarTampil / asliW;

  return (
    <ScrollView contentContainerStyle={s.wadah}>
      <Text style={s.judul}>Deteksi Parkir</Text>

      <View style={s.tombol}>
        <Button title="Ambil Foto" onPress={() => pilihFoto(true)} disabled={loading} />
        <Button title="Pilih dari Galeri" onPress={() => pilihFoto(false)} disabled={loading} />
      </View>

      {loading && <ActivityIndicator size="large" style={{ marginVertical: 16 }} />}
      {error && <Text style={s.error}>{error}</Text>}

      {hasil && (
        <View style={s.ringkasan}>
          <Text style={[s.angka, { color: WARNA.mobil }]}>Mobil: {hasil.mobil}</Text>
          <Text style={[s.angka, { color: WARNA.kosong }]}>Kosong: {hasil.kosong}</Text>
        </View>
      )}

      {foto && (
        <View style={{ width: lebarTampil, height: asliH * skala }}>
          <Image source={{ uri: foto.uri }} style={{ width: lebarTampil, height: asliH * skala }} />
          {hasil?.kotak.map((k, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: k.x1 * skala,
                top: k.y1 * skala,
                width: (k.x2 - k.x1) * skala,
                height: (k.y2 - k.y1) * skala,
                borderWidth: 2,
                borderColor: WARNA[k.kelas],
              }}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wadah: { padding: 16, paddingTop: 56, alignItems: 'center' },
  judul: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  tombol: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  error: { color: '#d00', marginVertical: 8, textAlign: 'center' },
  ringkasan: { flexDirection: 'row', gap: 24, marginVertical: 8 },
  angka: { fontSize: 18, fontWeight: 'bold' },
});
```

### 5.5 Jalankan

```bash
npx expo start -c
```

Scan QR code dengan Expo Go.

### ✅ Cek lolos tahap 3
1. Pilih foto test dari galeri. Angka mobil dan kosong harus **sama dengan hasil di `/docs`** (tahap 1) untuk foto yang sama.
2. Kotak merah (mobil) dan hijau (kosong) harus **pas di atas mobil dan slot**, tidak bergeser.
3. Coba juga tombol **Ambil Foto** dengan kamera langsung.

---

## 6. Tahap 4 – Uji menyeluruh sebelum presentasi

Centang semua sebelum hari H:

- [ ] Server berjalan dan `/cek` bisa dibuka dari HP
- [ ] Minimal **5 foto berbeda** diuji lewat app, hasilnya cocok dengan Colab
- [ ] Foto dari kamera langsung (bukan galeri) berhasil
- [ ] Foto **portrait** dan **landscape**: kotak tetap pas
- [ ] Coba matikan server, lalu kirim foto: app harus menampilkan pesan error, **bukan crash**
- [ ] Coba tolak izin kamera: app menampilkan pesan, bukan crash
- [ ] Waktu dari kirim foto sampai hasil muncul dicatat (normalnya beberapa detik di CPU laptop)
- [ ] Kalau kamera parkiran posisinya tetap: isi `ROI_TETAP` di `main.py` supaya lebih cepat dan stabil (lihat bagian 9)

---

## 7. Persiapan hari presentasi

1. **Pakai hotspot HP**, bukan Wi-Fi kampus. Sambungkan laptop ke hotspot, cek ulang IP laptop, lalu perbarui `.env` jika IP berubah.
2. Nyalakan server **sebelum** masuk ruangan, lalu tes `/cek` dari HP.
3. Siapkan 3–5 foto parkiran di galeri HP yang sudah pasti berhasil.
4. Laptop dicolok charger dan mode sleep dimatikan.
5. **Cadangan kalau semuanya gagal:**
   - Rekaman layar (video) app yang sedang berjalan, dibuat sehari sebelumnya.
   - Notebook Colab bagian **7. UJI DENGAN FOTO SENDIRI**, yang menampilkan hasil yang sama.

---

## 8. Daftar masalah umum & solusinya

| Gejala | Penyebab | Solusi |
|---|---|---|
| `Network request failed` di app | HP tidak bisa menjangkau laptop | Ulangi tahap 2: IP benar? Jaringan sama? Firewall? Server memakai `--host 0.0.0.0`? |
| `.env` sudah diubah tapi URL lama masih dipakai | Expo menyimpan cache variabel | `npx expo start -c` |
| Server error `Form data requires "python-multipart"` | Library belum terinstal | `pip install python-multipart` |
| Error saat membuka `best.pt` | Versi ultralytics berbeda | Pastikan `ultralytics==8.4.231` |
| `pip install` gagal di torch | Versi Python terlalu baru | Pakai Python 3.11 |
| Request pertama sangat lama | Model COCO `yolo11l.pt` sedang diunduh | Normal, hanya sekali. Jalankan 1 foto sebelum presentasi. |
| Kotak bergeser atau terputar | Orientasi foto (EXIF) berbeda antara app dan server | Instal `expo-image-manipulator` dan simpan ulang foto sebelum dikirim, atau pastikan `quality < 1` di image picker |
| Atap atau area lain terdeteksi sebagai "kosong" | Area barisan depan salah dipotong | Isi `ROI_TETAP` atau kirim `roi_y0`/`roi_y1` (bagian 9) |
| Expo Go bilang "SDK tidak didukung" | Versi Expo Go dan SDK proyek berbeda | Update Expo Go dari Play Store/App Store, atau buat proyek ulang dengan `create-expo-app@latest` |
| Di build APK (bukan Expo Go) HTTP tidak bisa | Android memblokir HTTP biasa di build produksi | Pakai alamat **https** (misalnya lewat ngrok atau server online) |

---

## 9. Mengatur area barisan depan (ROI)

Model **hanya dilatih pada potongan barisan depan**. Jadi hasilnya sangat bergantung pada area yang dipotong.

- **Otomatis (default)** cocok untuk foto dari mana saja. Kelemahannya, bisa salah kalau ada mobil sendirian di luar barisan, seperti pada foto 9 Des 07.56.
- **Tetap (disarankan untuk kamera CCTV yang posisinya tidak berubah)** lebih cepat dan stabil:
  1. Di Colab sel 7, coba beberapa nilai `roi_y` untuk satu foto dari kamera itu, misalnya `(0.50, 0.70)`, sampai potongannya hanya berisi barisan depan.
  2. Isi nilainya di `main.py`: `ROI_TETAP = (0.50, 0.70)`.
  3. Restart server. Detektor COCO tidak dipakai lagi, sehingga server jadi lebih ringan.

---

## 10. Batasan yang perlu diketahui (jujur ke dosen)

- Tidak ada sistem yang bisa dijamin 100% bebas error. Rencana ini memperkecil risikonya dengan **cek di setiap tahap** dan **pesan error yang jelas** di app, supaya app tidak crash.
- Akurasi pada foto test asli: **F1 total 0,927** (mobil 0,936; kosong 0,667). Slot kosong di data test asli hanya sedikit, jadi angka kosong belum kuat. Hasil di app sebaiknya ditampilkan sebagai **perkiraan**.
- Server harus menyala agar app berfungsi. Untuk versi offline tanpa server, gunakan `best.onnx` dengan `onnxruntime-react-native` dan *development build*. Itu tahap lanjutan setelah versi server berjalan lancar.

---

## Ringkasan urutan kerja

1. Server Python jalan dan hasil di `/docs` cocok dengan Colab
2. `/cek` bisa dibuka dari browser HP
3. App Expo bisa mengirim foto dan menampilkan kotak
4. Uji menyeluruh (checklist bagian 6)
5. Persiapan hari H (bagian 7)

**Jangan lompat tahap.** Kalau satu tahap gagal, perbaiki dulu dengan tabel di bagian 8.
