# Önce bunu çalıştır, sınıf eşlemesini görelim
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications.efficientnet import preprocess_input

model = load_model("best_model.keras")

val_datagen = ImageDataGenerator(preprocessing_function=preprocess_input)
val = val_datagen.flow_from_directory(
    "dataset_v2/val",
    target_size=(224, 224),
    batch_size=32,
    class_mode='binary',
    shuffle=False
)

print("Sınıf eşlemeleri:", val.class_indices)
# Muhtemelen: {'fake': 0, 'real': 1} veya tersi çıkacak