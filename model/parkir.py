"""Deteksi slot parkir (SIFT + HOG/warna + SVM). Pakai: deteksi(gambar_bgr)"""
import os, cv2, numpy as np, joblib
from skimage.feature import hog

LEBAR = 2000
_M = joblib.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'model_parkir.joblib'))
sift = cv2.SIFT_create(12000, contrastThreshold=0.02)


def features(c,row):
    g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY)
    g=cv2.createCLAHE(2.0,(4,4)).apply(g)
    f1=hog(g,orientations=9,pixels_per_cell=(8,8),cells_per_block=(2,2),block_norm='L2-Hys')
    lab=cv2.cvtColor(c,cv2.COLOR_BGR2LAB).astype(np.float32)/255
    hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV)
    e=cv2.Canny(g,60,150).astype(np.float32)/255
    st=[]
    for ys in range(3):
        for xs in range(2):
            a=slice(ys*32,(ys+1)*32);b=slice(xs*32,(xs+1)*32)
            st+=list(lab[a,b].std((0,1)))+list(lab[a,b].mean((0,1))-lab.mean((0,1)))
            st+=[e[a,b].mean(),(hsv[a,b,1]>90).mean()]
    h=cv2.calcHist([hsv],[0,1],None,[8,4],[0,180,0,256]).flatten();h/=h.sum()
    r=np.array([row==k for k in 'FMBC'],float)
    return np.concatenate([f1*0.5,np.array(st)*3,h*3,r])

def ubah_lebar(im):
    h, w = im.shape[:2]
    return cv2.resize(im, (LEBAR, round(h*LEBAR/w)), interpolation=cv2.INTER_AREA if w > LEBAR else cv2.INTER_CUBIC)

def fitur_sift(im, area=None):
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    mask = None
    if area is not None:
        mask = np.zeros(g.shape, np.uint8); cv2.fillPoly(mask, [np.int32(area)], 255)
    return sift.detectAndCompute(g, mask)

def perluas(p, atas):
    tl, tr, br, bl = np.float32(p)
    return np.float32([tl+atas*(tl-bl), tr+atas*(tr-br), br, bl])

def potong(foto, H, p):
    q = cv2.perspectiveTransform(perluas(p, 0.35)[None], H)[0].astype(np.float32)
    h, w = foto.shape[:2]
    cx, cy = q.mean(0)
    terlihat = ((q[:,0]>=0)&(q[:,0]<w)&(q[:,1]>=0)&(q[:,1]<h)).mean()
    if not (0<=cx<w and 0<=cy<h) or terlihat < 0.75: return None
    M = cv2.getPerspectiveTransform(q, np.float32([[0,0],[64,0],[64,96],[0,96]]))
    return cv2.warpPerspective(foto, M, (64,96), borderMode=cv2.BORDER_REPLICATE)

def kotak(H, p):
    q = cv2.perspectiveTransform(perluas(p, 0.2)[None], H)[0]
    tl, tr, br, bl = q
    bx = (bl[0]+br[0])/2; cx = bx + 0.25*((tl[0]+tr[0])/2 - bx)   # ikuti posisi badan mobil
    w = (np.linalg.norm(tr-tl)+np.linalg.norm(br-bl))/2
    return int(cx-w/2), int(q[:,1].min()), int(cx+w/2), int(q[:,1].max())

def cocokkan(foto):
    k2, d2 = fitur_sift(foto)
    terbaik = (None, None, 0)
    if d2 is None: return terbaik
    for v, ref in _M['acuan'].items():
        pas = [p[0] for p in cv2.BFMatcher().knnMatch(ref['deskriptor'], d2, k=2) if len(p)==2 and p[0].distance < 0.8*p[1].distance]
        if len(pas) < 12: continue
        a = np.float32([ref['titik'][m.queryIdx] for m in pas]); b = np.float32([k2[m.trainIdx].pt for m in pas])
        H, inl = cv2.findHomography(a, b, cv2.USAC_MAGSAC, 6.0, maxIters=20000)
        if H is not None and inl.sum() > terbaik[2]:
            terbaik = (v, H, int(inl.sum()))
    return terbaik

def deteksi(img_bgr, min_cocok=18):
    """hasil: dict JSON. Koordinat box mengikuti ukuran foto asli."""
    skala = img_bgr.shape[1] / LEBAR
    foto = ubah_lebar(img_bgr)
    v, H, n = cocokkan(foto)
    if n < min_cocok:
        raise ValueError(f'Sudut foto tidak dikenali (titik cocok: {n})')
    slot = []
    for nama, p in _M['acuan'][v]['slot'].items():
        c = potong(foto, H, p)
        if c is None: continue
        isi = int(_M['svm'].predict([features(c, nama[0])])[0])
        box = [int(round(t*skala)) for t in kotak(H, p)]
        slot.append({'slot': nama, 'label': 'mobil' if isi else 'kosong', 'box': box})
    kosong = sum(s['label']=='kosong' for s in slot)
    return {'lebar': img_bgr.shape[1], 'tinggi': img_bgr.shape[0], 'mobil': len(slot)-kosong,
            'kosong': kosong, 'slot': slot}
