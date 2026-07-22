import tensorflow as tf
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.applications.efficientnet import preprocess_input
from tensorflow.keras.models import Model
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout, BatchNormalization
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau, ModelCheckpoint
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.optimizers import Adam

IMG_SIZE = 224
BATCH_SIZE = 32

# ÖNEMLİ: rescale=1/255 YOK, preprocessing_function kullan
train_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input,  # EfficientNet'e uygun
    rotation_range=15,
    zoom_range=0.15,
    horizontal_flip=True,
    brightness_range=[0.85, 1.15],
    width_shift_range=0.1,
    height_shift_range=0.1,
)
val_datagen = ImageDataGenerator(
    preprocessing_function=preprocess_input   # Validation'da da aynı
)

train = train_datagen.flow_from_directory(
    "dataset_v2/train",
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='binary',
    shuffle=True
)
val = val_datagen.flow_from_directory(
    "dataset_v2/val",
    target_size=(IMG_SIZE, IMG_SIZE),
    batch_size=BATCH_SIZE,
    class_mode='binary',
    shuffle=False
)

print("Sınıf eşlemeleri:", train.class_indices)  # Kontrol et!

# --- MODEL ---
base_model = EfficientNetB0(
    weights='imagenet',
    include_top=False,
    input_shape=(IMG_SIZE, IMG_SIZE, 3)
)
base_model.trainable = False

x = base_model.output
x = GlobalAveragePooling2D()(x)
x = BatchNormalization()(x)
x = Dense(256, activation='relu')(x)
x = Dropout(0.5)(x)
x = Dense(64, activation='relu')(x)
x = Dropout(0.3)(x)
output = Dense(1, activation='sigmoid')(x)

model = Model(inputs=base_model.input, outputs=output)

callbacks = [
    EarlyStopping(monitor='val_accuracy', patience=5, restore_best_weights=True),
    ReduceLROnPlateau(monitor='val_loss', factor=0.5, patience=3, min_lr=1e-7, verbose=1),
    ModelCheckpoint("best_model.keras", monitor='val_accuracy', save_best_only=True, verbose=1)
]

# --- AŞAMA 1: Sadece head (10 epoch) ---
model.compile(
    optimizer=Adam(1e-3),
    loss='binary_crossentropy',
    metrics=['accuracy']
)

print("\n=== AŞAMA 1: Head eğitimi ===")
history1 = model.fit(
    train,
    validation_data=val,
    epochs=10,
    callbacks=callbacks
)

# --- AŞAMA 2: Fine-tuning ---
base_model.trainable = True
for layer in base_model.layers[:-40]:
    layer.trainable = False

model.compile(
    optimizer=Adam(2e-5),
    loss='binary_crossentropy',
    metrics=['accuracy']
)

print("\n=== AŞAMA 2: Fine-tuning ===")
history2 = model.fit(
    train,
    validation_data=val,
    epochs=25,
    callbacks=callbacks
)

# Final sonuç
loss, acc = model.evaluate(val)
print(f"\nFinal Val Accuracy: {acc:.4f}")