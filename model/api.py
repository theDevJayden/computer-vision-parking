"""Server deteksi parkir barisan depan (kelas 0 = mobil, 1 = kosong). Jalankan: python api.py

Mengikuti Rencana_App_Expo_Deteksi_Parkir.md bagian 3.
GET /cek, POST /deteksi (field 'foto'), dokumentasi coba-coba di /docs.
"""
import threading
from pathlib import Path

import cv2
import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from ultralytics import YOLO

# ================== PENGATURAN ==================
FOLDER = Path(__file__).resolve().parent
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
# yolo11l.pt diunduh otomatis saat pertama kali (sekitar 50 MB)
coco = YOLO(str(FOLDER / "yolo11l.pt")) if ROI_TETAP is None else None
kunci = threading.Lock()  # model YOLO tidak aman dipanggil dua request sekaligus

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


# 'def' biasa (bukan async) supaya prediksi yang lama tidak memblokir /cek.
@app.post("/deteksi")
def deteksi(
    foto: UploadFile = File(...),
    roi_y0: float | None = Form(None),   # opsional: atur area potong dari app
    roi_y1: float | None = Form(None),
):
    data = np.frombuffer(foto.file.read(), np.uint8)
    img = cv2.imdecode(data, cv2.IMREAD_COLOR) if data.size else None
    if img is None:
        raise HTTPException(status_code=400, detail="File yang dikirim bukan gambar")
    H, W = img.shape[:2]

    with kunci:
        # 1) Tentukan area barisan depan
        if roi_y0 is not None and roi_y1 is not None:
            y0, y1 = int(max(0.0, roi_y0) * H), int(min(1.0, roi_y1) * H)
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
