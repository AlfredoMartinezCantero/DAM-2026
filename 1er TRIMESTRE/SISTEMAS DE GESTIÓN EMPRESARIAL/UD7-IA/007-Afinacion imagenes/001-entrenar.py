import torch
from torch import nn, optim
from torchvision import datasets, transforms, models
from torch.utils.data import DataLoader

EPOCAS = 20
BATCH = 16
APRENDIZAJE = 0.0001

# Detectamos si existe una GPU compatible
dispositivo = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

print("Dispositivo:", dispositivo)

# Preparamos las imágenes
transformacion = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomRotation(10),
    transforms.ColorJitter(
        brightness=0.2,
        contrast=0.2
    ),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# Cargamos las imágenes
dataset = datasets.ImageFolder(
    "dataset",
    transform=transformacion
)

cargador = DataLoader(
    dataset,
    batch_size=BATCH,
    shuffle=True
)

print("Categorías:", dataset.classes)
print("Imágenes:", len(dataset))

# Cargamos un modelo preentrenado
modelo = models.resnet18(
    weights=models.ResNet18_Weights.DEFAULT
)

# Sustituimos la última capa
modelo.fc = nn.Linear(
    modelo.fc.in_features,
    len(dataset.classes)
)

modelo = modelo.to(dispositivo)

# Configuramos el entrenamiento
criterio = nn.CrossEntropyLoss()

optimizador = optim.Adam(
    modelo.parameters(),
    lr=APRENDIZAJE
)

# Entrenamos el modelo
for epoca in range(EPOCAS):

    modelo.train()

    perdida_total = 0
    aciertos = 0
    total = 0

    for imagenes, etiquetas in cargador:

        imagenes = imagenes.to(dispositivo)
        etiquetas = etiquetas.to(dispositivo)

        optimizador.zero_grad()

        resultados = modelo(imagenes)

        perdida = criterio(resultados, etiquetas)

        perdida.backward()

        optimizador.step()

        perdida_total += perdida.item() * etiquetas.size(0)

        predicciones = resultados.argmax(dim=1)

        aciertos += (
            predicciones == etiquetas
        ).sum().item()

        total += etiquetas.size(0)

    precision = aciertos / total * 100

    print(
        f"Época {epoca + 1}/{EPOCAS} | "
        f"Pérdida: {perdida_total / total:.4f} | "
        f"Precisión: {precision:.2f}%"
    )

# Guardamos el modelo entrenado
torch.save({
    "modelo": modelo.state_dict(),
    "categorias": dataset.classes
}, "modelo.pth")

print("Modelo guardado correctamente")