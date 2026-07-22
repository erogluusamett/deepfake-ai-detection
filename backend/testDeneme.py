import numpy as np
import matplotlib.pyplot as plt
import matplotlib.gridspec as gridspec
from tensorflow.keras.models import load_model
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.preprocessing import image
import os, random

# Model yükle
model = load_model("best_model.keras")

IMG_SIZE = 224
VAL_DIR = "dataset_v2/val"  # veya test klasörün varsa onu kullan

def predict_image(img_path):
    img = image.load_img(img_path, target_size=(IMG_SIZE, IMG_SIZE))
    img_array = image.img_to_array(img)
    img_array = preprocess_input(img_array)
    img_array = np.expand_dims(img_array, axis=0)
    pred = model.predict(img_array, verbose=0)[0][0]
    label = "REAL" if pred > 0.5 else "FAKE"
    confidence = pred if pred > 0.5 else 1 - pred
    return label, confidence, pred

def show_predictions(val_dir, num_samples=16):
    samples = []
    for true_label in ["real", "fake"]:
        folder = os.path.join(val_dir, true_label)
        imgs = random.sample(os.listdir(folder), num_samples // 2)
        for img_name in imgs:
            samples.append((os.path.join(folder, img_name), true_label.upper()))

    random.shuffle(samples)

    cols = 4
    rows = num_samples // cols
    fig = plt.figure(figsize=(16, rows * 4))
    gs = gridspec.GridSpec(rows, cols, figure=fig, hspace=0.5, wspace=0.3)

    correct = 0
    for i, (img_path, true_label) in enumerate(samples):
        pred_label, confidence, raw = predict_image(img_path)
        is_correct = pred_label == true_label
        if is_correct:
            correct += 1

        ax = fig.add_subplot(gs[i // cols, i % cols])
        img = image.load_img(img_path, target_size=(IMG_SIZE, IMG_SIZE))
        ax.imshow(img)
        ax.axis('off')

        border_color = "#2ecc71" if is_correct else "#e74c3c"
        for spine in ax.spines.values():
            spine.set_edgecolor(border_color)
            spine.set_linewidth(4)
            spine.set_visible(True)

        status = "✓" if is_correct else "✗"
        ax.set_title(
            f"{status} Gerçek: {true_label}\nTahmin: {pred_label} ({confidence:.0%})",
            fontsize=9,
            color=border_color,
            fontweight='bold',
            pad=4
        )

    acc = correct / num_samples * 100
    fig.suptitle(
        f"Tahmin Sonuçları — {correct}/{num_samples} Doğru ({acc:.0f}%)\n🟢 Doğru  🔴 Yanlış",
        fontsize=14, fontweight='bold', y=1.01
    )
    plt.savefig("tahmin_sonuclari.png", dpi=150, bbox_inches='tight')
    plt.show()
    print(f"\nDoğru tahmin: {correct}/{num_samples} ({acc:.1f}%)")

# Çalıştır
show_predictions(VAL_DIR, num_samples=16)