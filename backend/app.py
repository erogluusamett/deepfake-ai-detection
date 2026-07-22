from flask import Flask, request, jsonify
from flask_cors import CORS
from tensorflow.keras.models import load_model, Model
from tensorflow.keras.applications.efficientnet import preprocess_input
import numpy as np
import cv2
import base64
import tensorflow as tf

app = Flask(__name__)
CORS(app)

model = load_model("best_model.keras")
IMG_SIZE = 224

# OpenCV Haar Cascade yüz algılama (mediapipe gerektirmez)
face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')

# Grad-CAM için son conv katmanı
try:
    grad_model = Model(
        inputs=model.inputs,
        outputs=[model.get_layer("top_conv").output, model.output]
    )
    GRADCAM_AVAILABLE = True
    print("[OK] Grad-CAM aktif")
except Exception as e:
    print(f"[UYARI] Grad-CAM devre dışı: {e}")
    GRADCAM_AVAILABLE = False


def crop_face(img_bgr):
    """OpenCV Haar Cascade ile yüz algıla ve kırp. Yüz bulunamazsa orijinali döndür."""
    gray  = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(
        gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60)
    )

    if len(faces) == 0:
        return img_bgr, False

    x, y, w, h = faces[0]
    pad_x = int(w * 0.2)
    pad_y = int(h * 0.2)
    H, W  = img_bgr.shape[:2]

    x1 = max(0, x - pad_x)
    y1 = max(0, y - pad_y)
    x2 = min(W, x + w + pad_x)
    y2 = min(H, y + h + pad_y)

    cropped = img_bgr[y1:y2, x1:x2]
    return (cropped if cropped.size > 0 else img_bgr), True


def compute_gradcam(img_preprocessed):
    """Grad-CAM ısı haritası üret, base64 PNG olarak döndür."""
    with tf.GradientTape() as tape:
        conv_out, preds = grad_model(img_preprocessed)
        loss = preds[:, 0]

    grads   = tape.gradient(loss, conv_out)[0]
    weights = tf.reduce_mean(grads, axis=(0, 1)).numpy()
    cam     = np.dot(conv_out[0].numpy(), weights)
    cam     = np.maximum(cam, 0)
    cam     = cv2.resize(cam, (IMG_SIZE, IMG_SIZE))

    if cam.max() > 0:
        cam = cam / cam.max()

    heatmap = cv2.applyColorMap(np.uint8(255 * cam), cv2.COLORMAP_JET)
    _, buf  = cv2.imencode(".png", heatmap)
    return "data:image/png;base64," + base64.b64encode(buf).decode()


def predict_from_array(img_bgr, return_gradcam=False):
    img_cropped, face_found = crop_face(img_bgr)

    img     = cv2.resize(img_cropped, (IMG_SIZE, IMG_SIZE))
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    img_pre = preprocess_input(img_rgb.astype(np.float32))
    img_exp = np.expand_dims(img_pre, axis=0)

    pred       = model.predict(img_exp, verbose=0)[0][0]
    label      = "REAL" if pred > 0.5 else "FAKE"
    confidence = float(pred if pred > 0.5 else 1 - pred)

    result = {
        "label":         label,
        "confidence":    round(confidence * 100, 2),
        "raw":           float(pred),
        "face_detected": face_found,
    }

    if return_gradcam and GRADCAM_AVAILABLE:
        result["gradcam"] = compute_gradcam(img_exp)

    return result


@app.route("/predict/image", methods=["POST"])
def predict_image():
    try:
        file      = request.files["file"]
        gradcam   = request.form.get("gradcam", "false").lower() == "true"
        img_bytes = np.frombuffer(file.read(), np.uint8)
        img       = cv2.imdecode(img_bytes, cv2.IMREAD_COLOR)
        return jsonify(predict_from_array(img, return_gradcam=gradcam))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/predict/frame", methods=["POST"])
def predict_frame():
    try:
        data       = request.json["frame"]
        _, encoded = data.split(",", 1)
        img        = cv2.imdecode(
            np.frombuffer(base64.b64decode(encoded), np.uint8),
            cv2.IMREAD_COLOR
        )
        return jsonify(predict_from_array(img))
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)