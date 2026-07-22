from tensorflow.keras.models import load_model
m = load_model("best_model.keras")
# Son birkaç katmanı listele:
for l in m.layers[-10:]:
    print(l.name, l.__class__.__name__)