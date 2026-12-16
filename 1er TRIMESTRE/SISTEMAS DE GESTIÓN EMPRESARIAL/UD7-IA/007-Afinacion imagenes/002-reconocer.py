import torch
import sys
from torch import nn
from torchvision import models, transforms
from PIL import Image

dispositivo = torch.device(
    "cuda" if torch.cuda.is_available() else "cpu"
)

# Cargamos el entrenamiento
datos = torch.load(
    "modelo.pth",
    map_location=dispositivo,
    weights_only=True
)

categorias = datos["categorias"]

# Reconstruimos el modelo
modelo = models.resnet18(weights=None)

modelo.fc = nn.Linear(
    modelo.fc.in_features,
    len(categorias)
)

modelo.load_state_dict(datos["modelo"])

modelo.to(dispositivo)
modelo.eval()

# Preparamos la imagen
transformacion = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

imagen = Image.open(sys.argv[1]).convert("RGB")

entrada = transformacion(imagen)
entrada = entrada.unsqueeze(0).to(dispositivo)

# Realizamos la predicción
with torch.no_grad():

    resultado = modelo(entrada)

    probabilidades = torch.softmax(
        resultado,
        dim=1
    )

    confianza, indice = probabilidades.max(dim=1)

    print("Categoría:", categorias[indice.item()])
    print(f"Confianza: {confianza.item() * 100:.2f}%")