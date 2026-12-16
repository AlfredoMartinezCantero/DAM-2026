# Prepara el modelo, sirve la web en localhost y abre el navegador.
# Elige el modelo según la gráfica: grande en el PC y pequeño en el portátil.

$ErrorActionPreference = "Stop"

$ModeloGrande = "alfredo-8b"
$ModeloPequeno = "alfredo-4b"
$MemoriaMinima = 8000    # MB de memoria gráfica para usar el grande
$Ollama = "http://127.0.0.1:11434"


function Buscar-Ollama {
    $comando = Get-Command ollama -ErrorAction SilentlyContinue
    if ($comando) { return $comando.Source }

    # Recién instalado, Windows aún no lo encuentra por su nombre.
    $ruta = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
    if (Test-Path $ruta) { return $ruta }
    return $null
}

function Probar-Ollama {
    try {
        Invoke-RestMethod "$Ollama/api/version" -TimeoutSec 2 | Out-Null
        return $true
    } catch {
        return $false
    }
}

function Obtener-MemoriaGrafica {
    # Devuelve los MB de la gráfica NVIDIA, o 0 si no hay.
    try {
        $valores = & nvidia-smi --query-gpu=memory.total --format=csv,noheader,nounits
        return [int]($valores | Measure-Object -Maximum).Maximum
    } catch {
        return 0
    }
}

function Obtener-Modelos {
    # Nombres de los modelos "alfredo" instalados, sin ":latest".
    $respuesta = Invoke-RestMethod "$Ollama/api/tags"
    return @($respuesta.models | ForEach-Object { $_.name -replace ":latest$", "" } |
        Where-Object { $_ -like "alfredo*" })
}

function Instalar-Modelo($nombre) {
    # Crea el modelo en Ollama a partir del archivo de la carpeta "modelos".
    $carpeta = Join-Path $PSScriptRoot "modelos"
    if (-not (Test-Path (Join-Path $carpeta "$nombre.gguf"))) { return $false }

    Write-Host "Instalando $nombre. Solo ocurre la primera vez y tarda unos minutos..."
    Push-Location $carpeta
    & $programa create $nombre -f "Modelfile-$nombre" | Out-Host
    $correcto = ($LASTEXITCODE -eq 0)
    Pop-Location
    return $correcto
}

function Iniciar-Servidor {
    # Prueba varios puertos por si alguno está ocupado.
    foreach ($puerto in 8765..8775) {
        $servidor = New-Object System.Net.HttpListener
        $servidor.Prefixes.Add("http://localhost:$puerto/")
        try {
            $servidor.Start()
            return $servidor
        } catch {
            $servidor.Close()
        }
    }
    throw "No hay ningún puerto libre entre 8765 y 8775."
}


try {
    # 1. Ollama instalado y en marcha
    $programa = Buscar-Ollama
    if (-not $programa) {
        $respuesta = Read-Host "Ollama no está instalado. ¿Instalarlo ahora? Necesita internet (S/N)"
        if ($respuesta -notmatch "^[sS]") { throw "Sin Ollama no se puede continuar." }
        winget install -e --id Ollama.Ollama | Out-Host
        $programa = Buscar-Ollama
        if (-not $programa) { throw "No se ha podido instalar Ollama. Descárgalo de ollama.com." }
    }

    if (-not (Probar-Ollama)) {
        Write-Host "Arrancando Ollama..."
        Start-Process $programa -ArgumentList "serve" -WindowStyle Hidden
        $intentos = 0
        while (-not (Probar-Ollama)) {
            $intentos++
            if ($intentos -gt 20) { throw "Ollama no responde. Ábrelo desde el menú Inicio y repite." }
            Start-Sleep -Seconds 1
        }
    }

    # 2. Elegir modelo según el equipo
    $memoria = Obtener-MemoriaGrafica
    if ($memoria -ge $MemoriaMinima) {
        $modelo = $ModeloGrande
        Write-Host "Gráfica NVIDIA con $memoria MB: modelo grande."
    } else {
        $modelo = $ModeloPequeno
        Write-Host "Sin gráfica NVIDIA potente: modelo pequeño."
    }

    if ((Obtener-Modelos) -notcontains $modelo) {
        if (-not (Instalar-Modelo $modelo)) {
            $otros = @(Obtener-Modelos)
            if ($otros.Count -eq 0) { throw "No se encuentra $modelo ni en Ollama ni en la carpeta 'modelos'." }
            Write-Host "No se encuentra $modelo. Se usará $($otros[0])."
            $modelo = $otros[0]
        }
    }

    # 3. Servir la página
    $pagina = [System.IO.File]::ReadAllBytes((Join-Path $PSScriptRoot "index.html"))
    $servidor = Iniciar-Servidor
    $direccion = "$($servidor.Prefixes | Select-Object -First 1)?modelo=$modelo"

    Write-Host ""
    Write-Host "Chat abierto en $direccion"
    Write-Host "Para apagarlo, cierra esta ventana."
    if (-not $env:SIN_NAVEGADOR) { Start-Process $direccion }

    while ($servidor.IsListening) {
        $contexto = $servidor.GetContext()
        try {
            if ($contexto.Request.Url.AbsolutePath -eq "/") {
                $contexto.Response.ContentType = "text/html; charset=utf-8"
                $contexto.Response.ContentLength64 = $pagina.Length
                $contexto.Response.OutputStream.Write($pagina, 0, $pagina.Length)
            } else {
                $contexto.Response.StatusCode = 404
            }
            $contexto.Response.Close()
        } catch {
            # El navegador cerró la conexión antes de tiempo: se sigue atendiendo.
        }
    }
} catch {
    Write-Host ""
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
