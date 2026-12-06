"""Server untuk dipanggil dari React Native. Jalankan: python api.py"""
import cv2, numpy as np
from flask import Flask, request, jsonify
from parkir import deteksi

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 20 * 1024 * 1024

@app.after_request
def cors(resp):
    """Biar versi web (browser, port lain) boleh membaca balasan. HP/native tidak butuh ini."""
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Headers'] = '*'
    return resp

@app.post('/deteksi')
def endpoint():
    f = request.files.get('foto')
    if f is None:
        return jsonify(error="Kirim file dengan nama field 'foto'"), 400
    img = cv2.imdecode(np.frombuffer(f.read(), np.uint8), cv2.IMREAD_COLOR)
    if img is None:
        return jsonify(error='File bukan gambar JPG/PNG yang valid'), 400
    try:
        return jsonify(deteksi(img))
    except ValueError as e:
        return jsonify(error=str(e)), 422

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000)
