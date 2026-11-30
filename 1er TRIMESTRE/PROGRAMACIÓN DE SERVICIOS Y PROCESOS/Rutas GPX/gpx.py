"""Lectura y medición de tracks y rutas GPX. Cada segmento se mide por separado."""

from datetime import datetime
from math import asin, cos, isfinite, radians, sin, sqrt
from xml.etree import ElementTree as ET

MAX_FILE = 8 * 1024 * 1024
MAX_MESSAGE = 2 * MAX_FILE
MAX_POINTS = 100_000


class InvalidGPX(ValueError):
    """Error del archivo que no se resolvería repitiendo el trabajo."""


def distance(a, b):
    """Distancia horizontal de círculo máximo, en metros (fórmula de Haversine)."""
    lat1, lat2 = radians(a[0]), radians(b[0])
    h = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin(radians(b[1] - a[1]) / 2) ** 2
    return 12_742_000 * asin(sqrt(min(1, h)))


def number(value, label):
    try:
        result = float(value)
    except (TypeError, ValueError):
        raise InvalidGPX(f"Falta un valor numérico válido en {label}.") from None
    if not isfinite(result):
        raise InvalidGPX(f"Valor fuera de rango en {label}.")
    return result


def timestamp(value):
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
    except ValueError:
        return None


def analyze(raw):
    try:
        xml = raw.decode("utf-8-sig")
        if "<!DOCTYPE" in xml or "<!ENTITY" in xml or "\x00" in xml:
            raise InvalidGPX("El GPX debe ser XML UTF-8 sin DTD ni entidades declaradas.")
        root = ET.fromstring(xml)
    except (UnicodeError, ET.ParseError) as exc:
        raise InvalidGPX("El archivo no es un documento XML GPX válido en UTF-8.") from exc
    if root.tag.split("}")[-1] != "gpx":
        raise InvalidGPX("El documento debe tener gpx como elemento principal.")

    # Al usar el espacio de nombres de la raíz evitamos leer datos de extensiones.
    ns = root.tag[:-3]
    segments = [seg.findall(ns + "trkpt") for seg in root.findall(f"{ns}trk/{ns}trkseg")]
    if not any(segments):
        segments = [route.findall(ns + "rtept") for route in root.findall(ns + "rte")]
    count = sum(map(len, segments))
    if count > MAX_POINTS:
        raise InvalidGPX(f"El máximo por archivo es de {MAX_POINTS} puntos.")
    if not any(len(segment) >= 2 for segment in segments):
        raise InvalidGPX("Se necesitan al menos dos puntos en un mismo tramo de track o ruta.")

    meters = ascent = seconds = 0.0
    complete_time = complete_elevation = True
    geometry = []
    for segment in filter(None, segments):
        line = []
        previous_ele = previous_time = None
        for point in segment:
            lat = number(point.get("lat"), "latitud")
            lon = number(point.get("lon"), "longitud")
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise InvalidGPX("Coordenadas fuera de los límites geográficos.")
            ele_text = point.findtext(ns + "ele")
            ele = number(ele_text, "altitud") if ele_text is not None else None
            moment = timestamp(point.findtext(ns + "time"))
            if line:
                meters += distance(line[-1], (lat, lon))
                if ele is None or previous_ele is None:
                    complete_elevation = False
                else:
                    ascent += max(0, ele - previous_ele)
                if (moment is None or previous_time is None or
                        (moment.tzinfo is None) != (previous_time.tzinfo is None)):
                    complete_time = False
                else:
                    delta = (moment - previous_time).total_seconds()
                    complete_time &= delta >= 0
                    seconds += max(0, delta)
            line.append([lat, lon])
            previous_ele, previous_time = ele, moment
        geometry.append(line)

    return {"distance_m": round(meters, 2), "duration_s": round(seconds) if complete_time else None,
            "ascent_m": round(ascent, 1) if complete_elevation else None,
            "points": count, "segments": len(geometry), "geometry": geometry}
