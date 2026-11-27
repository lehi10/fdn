"""Escribe las partes comunes (cabecera, menú, pie) en todas las páginas de public/.

Cada página marca dónde van con comentarios:
    <!-- @head -->…<!-- /head -->          metas, fuentes y estilos
    <!-- @cabecera -->…<!-- /cabecera -->  barra superior
    <!-- @pie -->…<!-- /pie -->            pie de página y menú de abajo del celular

Además agrega ?v=<hash> a /css/sitio.css y /js/*.js, para que el navegador los guarde
un año y los vuelva a bajar solo cuando cambian.

También crea una página por ciudad (public/lima.html, public/arequipa.html…) desde
data/plantilla-ciudad.html y api/_regiones.json. Para sumar una ciudad, agrégala en
_regiones.json y en F.HUBS (public/js/comun.js), y vuelve a correr este script.

Uso: python3 data/paginas.py
"""
import hashlib
import html
import json
import pathlib
import re

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PUBLIC = RAIZ / "public"
REGIONES = {k: v for k, v in json.loads((RAIZ / "api" / "_regiones.json").read_text()).items() if not k.startswith("_")}
PAGINAS = ["index", "ciudades", "prepararte", "mapas", "noticias", "historia", "acerca"] + list(REGIONES)

LOGO = ('<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="8" fill="#12304d"/>'
        '<path d="M11 13.5c2.2-2.4 4.4-2.4 6.6 0s4.4 2.4 6.6 0 4.4-2.4 5.8-1" fill="none" stroke="#ef7d3c" stroke-width="2.6" stroke-linecap="round"/>'
        '<text x="20" y="34" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="24" font-weight="600" fill="#fff">n</text></svg>')
WA = ('<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1.1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>')
TEL = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
       '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>')

# (dirección, texto en la barra de arriba, texto en el menú de abajo, icono del menú de abajo o None)
# "MI" es "Mi ciudad": comun.js cambia la dirección y el nombre según la ciudad elegida
SECCIONES = [
    ("/", "Inicio", "Inicio", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"),
    ("MI", "Mi ciudad", "Mi ciudad", "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2"),
    ("/prepararte", "Prepárate", "Prepárate", "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5"),
    ("/mapas", "Mapas", None, None),
    ("/noticias", "Noticias", None, None),
    ("/historia", "Historia", None, None),
]

# el botón "Más" del menú de abajo abre este panel: (dirección, título, descripción, icono)
MAS = [
    ("/mapas", "Mapa del calor y la lluvia", "El mar y la lluvia, por satélite", "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"),
    ("/mapas#satelite", "Satélite", "Las nubes de las últimas 24 horas", "M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4-1.4A4.8 4.8 0 0 0 7 18z"),
    ("/noticias", "Noticias", "Medios y comunicados del ENFEN", "M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4"),
    ("/historia", "Historia", "Los Niños de 1983, 1998, 2017 y 2023", "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"),
    ("/ciudades", "Otras ciudades", "La lluvia en 19 ciudades", "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2"),
    ("/acerca", "Quiénes somos", "Fuentes y cómo calculamos", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.5"),
]
MAS_ICONO = "M5 12h.01M12 12h.01M19 12h.01"


def enlace(h, texto, nombre=True):
    """<a> de una sección; "Mi ciudad" lleva data-mi y el nombre de la ciudad en data-mi-n."""
    if h != "MI":
        return f'<a href="{h}">{texto}</a>'
    return f'<a href="/ciudades" data-mi>{"<span data-mi-n>" + texto + "</span>" if nombre else texto}</a>'


def version(ruta):
    return hashlib.md5((PUBLIC / ruta.lstrip("/")).read_bytes()).hexdigest()[:8]


def head():
    return f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b1f33">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/sitio.css?v={version('/css/sitio.css')}">"""


def cabecera():
    nav = "\n".join("      " + enlace(h, t) for h, t, _, _ in SECCIONES)
    return f"""<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="masthead">
  <div class="wrap">
    <a class="logo" href="/" aria-label="Fenómeno del Niño, inicio">
      {LOGO}
      <span><span class="name">Fenómeno del Niño</span><span class="tag">El Niño en el Perú, al día</span></span>
    </a>
    <nav class="main" aria-label="Secciones">
{nav}
    </nav>
    <div class="hact">
      <a class="sos" href="tel:115" aria-label="Emergencias: llamar al 115, Defensa Civil">{TEL}115</a>
      <button class="wa" type="button" data-share="page" aria-label="Compartir por WhatsApp">{WA}<span>Compartir</span></button>
    </div>
  </div>
</header>
<div class="estadobar" id="estadobar" hidden><div class="wrap"><span class="ebt">Estado oficial</span><a id="estadotxt" target="_blank" rel="noopener"></a></div></div>"""


def pie():
    menu = "\n".join(
        "  " + enlace(h, f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{ico}"/></svg><span{" data-mi-n" if h == "MI" else ""}>{t}</span>', False)
        for h, _, t, ico in SECCIONES if t)
    mas = "\n".join(
        f'    <a href="{h}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{ico}"/></svg><b>{t}</b><span>{d}</span></a>'
        for h, t, d, ico in MAS)
    secciones = "".join(f'<li>{enlace(h, t, False)}</li>' for h, t, _, _ in SECCIONES if h != "MI")
    secciones += "".join(f'<li><a href="/{k}">{r["nombre"]}</a></li>' for k, r in REGIONES.items())
    return f"""<footer>
  <div class="wrap">
    <div>
      <a class="logo" href="/" style="margin-bottom:12px">{LOGO.replace('width="40" height="40" viewBox', 'width="32" height="32" viewBox')}<span class="name" style="font-size:19px">Fenómeno del Niño</span></a>
      <p style="margin:0">Un proyecto independiente para entender El Niño sin tecnicismos. No somos una entidad del Estado: juntamos y explicamos lo que publican las fuentes oficiales.</p>
    </div>
    <div>
      <h4>Secciones</h4>
      <ul>{secciones}<li><a href="/acerca">Quiénes somos</a></li></ul>
    </div>
    <div class="fsrc">
      <h4>Fuentes</h4>
      <ul>
        <li><a href="https://enfen.imarpe.gob.pe/" target="_blank" rel="noopener">ENFEN</a></li>
        <li><a href="https://www.gob.pe/senamhi" target="_blank" rel="noopener">SENAMHI</a></li>
        <li><a href="https://www.gob.pe/indeci" target="_blank" rel="noopener">INDECI</a></li>
        <li><a href="https://www.gob.pe/minsa" target="_blank" rel="noopener">Ministerio de Salud</a></li>
        <li><a href="https://www.cpc.ncep.noaa.gov/" target="_blank" rel="noopener">NOAA</a> y <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api" target="_blank" rel="noopener">NASA GIBS</a></li>
        <li><a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a></li>
        <li><a href="/acerca">Todas las fuentes</a></li>
      </ul>
    </div>
    <div>
      <h4>En una emergencia</h4>
      <a class="emerg" href="tel:115">115</a>
      <p style="margin:6px 0 0">Defensa Civil. Sigue a <a href="https://www.senamhi.gob.pe/" target="_blank" rel="noopener">SENAMHI</a> e <a href="https://www.gob.pe/indeci" target="_blank" rel="noopener">INDECI</a>.</p>
    </div>
    <div class="legal">Los pronósticos son modelos y pueden cambiar. Fotos con licencia libre de Wikimedia Commons (cada una lleva su autor y licencia); imágenes satelitales de NOAA y NASA (dominio público).</div>
  </div>
</footer>
<nav class="tabbar" aria-label="Menú">
{menu}
  <button type="button" class="tbmas" data-mas aria-haspopup="dialog" aria-controls="mas"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{MAS_ICONO}"/></svg><span>Más</span></button>
</nav>
<dialog class="sheet" id="mas" aria-label="Más secciones">
  <div class="sheetin">
    <div class="sheeth"><b>Más secciones</b><button type="button" data-cerrar aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="sheetg">
{mas}
    </div>
  </div>
</dialog>"""


ICONO = {
    "agua": "M12 3s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11z",
    "luz": "M13 2L4 14h7l-1 8 9-12h-7z",
}
e = html.escape


def servicio_html(i, s):
    """Bloque de una empresa: lo fijo (nota, enlaces, teléfonos) va aquí; los cortes los pone ciudad.js en #srv<i>."""
    enl = "".join(
        f'<a href="{e(x["u"])}"{"" if x["u"].startswith("/") else " target=\"_blank\" rel=\"noopener\""}>{e(x["t"])}</a>'
        for x in s["enlaces"])
    nota = f'\n      <p class="srvnota">{e(s["nota"])}</p>' if s.get("nota") else ""
    return f"""    <section class="srv" aria-labelledby="srvt{i}">
      <h2 class="bh" id="srvt{i}"><span><svg class="srvico {s["servicio"]}" viewBox="0 0 24 24" aria-hidden="true"><path d="{ICONO[s["servicio"]]}"/></svg>{e(s["empresa"])}</span><small>{e(s["cubre"])}</small></h2>{nota}
      <div class="srvlive" id="srv{i}"><div class="skel" style="height:120px"></div></div>
      <div class="srvlinks">{enl}</div>
    </section>"""


def telefono_html(t, empresa):
    href = f'https://wa.me/{t["wa"]}' if t.get("wa") else f'tel:{t["tel"]}'
    extra = ' target="_blank" rel="noopener"' if t.get("wa") else ""
    return f'      <a href="{href}"{extra}><b class="largo">{e(t["n"])}</b><span>{e(t["t"])}</span></a>'


def pagina_ciudad(id_, R):
    """public/<id>.html desde la plantilla."""
    t = (RAIZ / "data" / "plantilla-ciudad.html").read_text()
    otras = "".join(f'<a href="/{k}"{" aria-current=\"page\"" if k == id_ else ""}>{e(r["nombre"])}</a>' for k, r in REGIONES.items())
    otras += '<a href="/ciudades">Otra ciudad</a>'
    por = {"agua": [], "luz": []}
    for i, s in enumerate(R["servicios"]):
        por[s["servicio"]].append(servicio_html(i, s))
    vacio = '    <p class="loading">Aún no tenemos fuentes para esta ciudad.</p>'
    nombres = {"munilima": "la Municipalidad de Lima", "regionarequipa": "el Gobierno Regional de Arequipa", "muniarequipa": "la Municipalidad de Arequipa",
               "regionpiura": "el Gobierno Regional de Piura", "munipiura": "la Municipalidad de Piura"}
    valores = {
        "id": id_, "nombre": e(R["nombre"]), "cubre": e(R["cubre"]),
        "empresas": e(", ".join(s["empresa"] for s in R["servicios"])),
        "otras": otras,
        "agua": "\n".join(por["agua"]) or vacio, "luz": "\n".join(por["luz"]) or vacio,
        "oficiales": e(", ".join(nombres.get(x, x) for x in R["oficiales"])),
        "telefonos": "\n".join(telefono_html(t, s["empresa"]) for s in R["servicios"] for t in s["telefonos"]),
    }
    return re.sub(r"\{\{(\w+)\}\}", lambda m: valores[m[1]], t)


def poner(html, marca, contenido):
    patron = re.compile(rf"<!-- @{marca} -->.*?<!-- /{marca} -->", re.S)
    if not patron.search(html):
        raise SystemExit(f"falta <!-- @{marca} --> … <!-- /{marca} -->")
    return patron.sub(lambda _: f"<!-- @{marca} -->\n{contenido}\n<!-- /{marca} -->", html)


def main():
    partes = {"head": head(), "cabecera": cabecera(), "pie": pie()}
    for nombre in PAGINAS:
        ruta = PUBLIC / f"{nombre}.html"
        html = pagina_ciudad(nombre, REGIONES[nombre]) if nombre in REGIONES else ruta.read_text()
        for marca, contenido in partes.items():
            html = poner(html, marca, contenido)
        # destino del enlace "Saltar al contenido"
        html = re.sub(r"<main(?![^>]*\bid=)", '<main id="contenido"', html, count=1)
        # versiones de los scripts propios
        html = re.sub(r'src="(/js/[\w-]+\.js)(\?v=\w+)?"', lambda m: f'src="{m[1]}?v={version(m[1])}"', html)
        ruta.write_text(html)
        print("ok", ruta.name)


if __name__ == "__main__":
    main()
