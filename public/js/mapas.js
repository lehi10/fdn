// Mapas: mapa interactivo de NASA GIBS, animación del satélite GOES-19 y el Pacífico de NOAA.
// Cada pestaña se carga recién cuando se abre, para no gastar datos en lo que no se mira.
(function () {
  "use strict";
  var F = window.FDN, $ = F.$, CIUDADES = F.CIUDADES, etiqueta = F.etiqueta, lima = F.lima;
  var small = window.innerWidth < 700;

  /* ===== Mapa interactivo: capas de NASA GIBS sobre Leaflet ===== */
  // Las teselas vienen directo de GIBS. Para mostrar el valor de un punto leemos el color
  // del píxel y lo buscamos en la escala oficial de cada capa (capas.json, sacado de GIBS).
  var mapa = (function () {
    var LF = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
    var WMTS = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/";
    var n1 = function (v) { return v.toFixed(1).replace(".", ","); };
    var INFO = {
      mar: {
        fuente: '<a href="https://podaac.jpl.nasa.gov/MEaSUREs-MUR" target="_blank" rel="noopener">NASA JPL, GHRSST MUR</a>',
        titulo: "Temperatura del mar (°C)", desde: 12, hasta: 32,
        marcas: [12, 16, 20, 24, 28, 32], tick: function (m) { return String(m); },
        texto: function (v) { return n1(v) + " °C en la superficie del mar"; },
        corto: function (v) { return Math.round(v) + "°"; },
        vacio: "Sin dato", mar: true,
        nota: "Temperatura del agua en la superficie, medida por satélites. La corriente de Humboldt suele mantener frío el mar peruano; con El Niño, el agua caliente del Pacífico ecuatorial llega a la costa. Un mar más caliente evapora más agua, y esa humedad alimenta las lluvias en la costa norte."
      },
      lluvia: {
        fuente: '<a href="https://gpm.nasa.gov/data/imerg" target="_blank" rel="noopener">NASA GPM IMERG</a>',
        titulo: "Lluvia (milímetros por hora)", marcas: [0.1, 0.5, 2, 10, 50], tick: function (m) { return String(m).replace(".", ","); },
        texto: function (v) { return n1(v) + " mm por hora: " + (v < 2.5 ? "lluvia ligera" : v < 7.6 ? "lluvia moderada" : "lluvia fuerte"); },
        corto: function (v) { return n1(v) + " mm/h"; },
        vacio: "Sin lluvia",
        nota: "Lluvia medida desde el espacio, en promedio de media hora. La NASA la publica con unas 4 a 6 horas de retraso, así que muestra lo que llovió hace unas horas, no lo que llueve ahora. Para saber si va a llover, mira el pronóstico en Inicio."
      },
      calor: {
        fuente: '<a href="https://modis.gsfc.nasa.gov/data/dataprod/mod11.php" target="_blank" rel="noopener">NASA MODIS, satélite Terra</a>',
        titulo: "Temperatura del suelo de día (°C)", desde: -10, hasta: 60,
        marcas: [-10, 0, 15, 30, 45, 60], tick: function (m) { return (m < 0 ? "−" : "") + Math.abs(m); },
        texto: function (v) { return Math.round(v) + " °C en el suelo"; },
        corto: function (v) { return Math.round(v) + "°"; },
        vacio: "Sin dato (nubes)",
        nota: "Temperatura de la superficie del suelo durante el día, en promedio de 8 días. El suelo se calienta más que el aire: en los desiertos de la costa puede marcar 15 o 20 °C más que el termómetro. Las zonas sin color estuvieron cubiertas de nubes."
      }
    };
    var mp = { map: null, capas: null, cm: null, k: F.store("mapa-capa") || "mar", capa: null, chips: null, tiles: {}, seq: 0, iniciado: false };
    if (!INFO[mp.k]) mp.k = "mar";

    function cargarLeaflet() {
      return new Promise(function (ok, no) {
        if (window.L) return ok();
        var css = document.createElement("link"); css.rel = "stylesheet"; css.href = LF + "leaflet.min.css";
        document.head.appendChild(css);
        var js = document.createElement("script"); js.src = LF + "leaflet.min.js"; js.onload = ok; js.onerror = no;
        document.head.appendChild(js);
      });
    }
    function color(nombre) { return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim(); }
    function medio(e) { return e[3] == null ? e[4] : e[4] == null ? e[3] : (e[3] + e[4]) / 2; }
    function dia(iso) { return new Date(iso.slice(0, 10) + "T12:00:00Z").toLocaleDateString("es-PE", { day: "numeric", month: "long", timeZone: "UTC" }); }
    function url(c, z, x, y) { return WMTS + c.capa + "/default/" + c.fecha + "/" + c.matriz + "/" + z + "/" + y + "/" + x + ".png"; }

    // valor de la capa en un punto: color del píxel → escala oficial
    function tesela(u) {
      if (!mp.tiles[u]) mp.tiles[u] = new Promise(function (ok, no) {
        var im = new Image(); im.crossOrigin = "anonymous";
        im.onload = function () {
          var cv = document.createElement("canvas"); cv.width = cv.height = 256;
          var cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0); ok(cx);
        };
        im.onerror = function () { delete mp.tiles[u]; no(); };
        im.src = u;
      });
      return mp.tiles[u];
    }
    function valor(k, lat, lon) {
      var c = mp.capas[k], z = c.zoom, n = Math.pow(2, z), r = lat * Math.PI / 180;
      var x = (lon + 180) / 360 * n, y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
      return tesela(url(c, z, Math.floor(x), Math.floor(y))).then(function (cx) {
        var d = cx.getImageData(Math.floor((x % 1) * 256), Math.floor((y % 1) * 256), 1, 1).data;
        if (d[3] < 128) return null;
        var best = null, bd = 1e9;
        mp.cm[k].forEach(function (e) {
          var dd = (e[0] - d[0]) * (e[0] - d[0]) + (e[1] - d[1]) * (e[1] - d[1]) + (e[2] - d[2]) * (e[2] - d[2]);
          if (dd < bd) { bd = dd; best = e; }
        });
        return bd < 400 ? { v: medio(best), rgb: "rgb(" + best.slice(0, 3) + ")" } : null;
      }).catch(function () { return null; });
    }

    function leyenda() {
      var I = INFO[mp.k];
      var es = mp.cm[mp.k].filter(function (e) { var v = medio(e); return (I.desde == null || v >= I.desde - 0.01) && (I.hasta == null || v <= I.hasta + 0.01); });
      var n = es.length;
      var pos = function (m) { var i = 0, bd = 1e9; es.forEach(function (e, j) { var d = Math.abs(medio(e) - m); if (d < bd) { bd = d; i = j; } }); return i / (n - 1) * 100; };
      var grad = es.map(function (e, i) { return "rgb(" + e.slice(0, 3) + ") " + (i / (n - 1) * 100).toFixed(1) + "%"; }).join(",");
      $("maplegend").innerHTML = "<b>" + I.titulo + "</b><div class='bar' style='background:linear-gradient(90deg," + grad + ")'></div>" +
        "<div class='ticks2'>" + I.marcas.map(function (m) { return "<span style='left:" + pos(m).toFixed(1) + "%'>" + I.tick(m) + "</span>"; }).join("") + "</div>";
      $("maplegend").hidden = false;
    }
    function fecha() {
      var c = mp.capas[mp.k];
      if (mp.k === "lluvia") return "Lluvia de " + etiqueta(c.fecha).toLowerCase();
      if (mp.k === "calor") {
        var fin = new Date(Date.parse(c.fecha.slice(0, 10)) + 7 * 864e5).toISOString();
        return "Promedio del " + dia(c.fecha).replace(/ de \w+$/, "") + " al " + dia(fin);
      }
      return "Mar del " + dia(c.fecha);
    }
    function cerca(lat, lon) {
      var best = null, bd = 1e9;
      CIUDADES.forEach(function (c) { var d = Math.pow(c.lat - lat, 2) + Math.pow(c.lon - lon, 2); if (d < bd) { bd = d; best = c; } });
      return bd < 1.2 ? "Cerca de " + best.n : Math.abs(lat).toFixed(1).replace(".", ",") + "° S, " + Math.abs(lon).toFixed(1).replace(".", ",") + "° O";
    }

    // nombres de ciudades con su valor al lado
    function chips() {
      if (mp.chips) mp.map.removeLayer(mp.chips);
      mp.chips = L.layerGroup().addTo(mp.map);
      var k = mp.k, I = INFO[k];
      CIUDADES.forEach(function (c) {
        if (I.mar && !c.sea) return;
        var p = I.mar ? c.sea : [c.lat, c.lon];
        var izq = c.lon > -71;
        var icon = L.divIcon({ className: "", iconSize: null, html: "<div class='chip" + (izq ? " left" : "") + "'>" + c.n + "</div>" });
        var mk = L.marker([c.lat, c.lon], { icon: icon, keyboard: false, interactive: false }).addTo(mp.chips);
        valor(k, p[0], p[1]).then(function (r) {
          if (k !== mp.k || !mk.getElement()) return;
          var el = mk.getElement().firstChild;
          el.innerHTML = r ? "<i style='background:" + r.rgb + "'></i>" + c.n + "<span>" + I.corto(r.v) + "</span>" : c.n;
          ordenar();
        });
      });
      ordenar();
    }
    // la ciudad elegida primero, luego Lima y el resto; si un nombre choca con uno ya puesto, se oculta
    function ordenar() {
      if (!mp.chips) return;
      var puestos = [], els = [], mia = CIUDADES[F.ciudad()].n;
      function peso(el) { var t = el.textContent; return t.indexOf(mia) === 0 ? 2 : t.indexOf("Lima") === 0 ? 1 : 0; }
      mp.chips.eachLayer(function (m) { var el = m.getElement(); if (el) els.push(el.firstChild); });
      els.sort(function (a, b) { return peso(b) - peso(a); });
      els.forEach(function (el) {
        el.style.visibility = "";
        var r = el.getBoundingClientRect();
        var choca = puestos.some(function (q) { return r.left < q.right + 2 && r.right > q.left - 2 && r.top < q.bottom + 1 && r.bottom > q.top - 1; });
        if (choca) el.style.visibility = "hidden"; else puestos.push(r);
      });
    }

    function mostrar(k) {
      mp.k = k; F.store("mapa-capa", k);
      [].forEach.call(document.querySelectorAll("[data-capa]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-capa") === k); });
      $("mapnote").textContent = INFO[k].nota;
      $("mapsrc").innerHTML = "Fuente: " + INFO[k].fuente + ".";
      var c = mp.capas && mp.capas[k];
      if (!mp.map || !c) return;
      if (mp.capa) mp.map.removeLayer(mp.capa);
      mp.capa = L.tileLayer(url(c, "{z}", "{x}", "{y}"), { maxNativeZoom: c.zoom, maxZoom: 9, opacity: 0.9, crossOrigin: true }).addTo(mp.map);
      if (k === "calor") mp.mascara.addTo(mp.map); else mp.map.removeLayer(mp.mascara);
      $("mapdate").textContent = fecha();
      $("mapread").hidden = true;
      leyenda(); chips();
    }

    function leer(e) {
      var id = ++mp.seq, k = mp.k, ll = e.latlng, pt = e.containerPoint;
      valor(k, ll.lat, ll.lng).then(function (r) {
        if (id !== mp.seq) return;
        var el = $("mapread");
        el.innerHTML = (r ? "<i style='background:" + r.rgb + "'></i><b>" + INFO[k].texto(r.v) + "</b>" : "<b>" + INFO[k].vacio + "</b>") + "<small>" + cerca(ll.lat, ll.lng) + "</small>";
        el.hidden = false;
        // a la derecha del dedo si cabe; si no, a la izquierda, sin salirse del mapa
        var w = $("mapcanvas").offsetWidth, ew = el.offsetWidth;
        var x = pt.x + 14 + ew > w - 4 ? pt.x - 14 - ew : pt.x + 14;
        el.style.transform = "translateY(-50%)";
        el.style.left = Math.max(4, x) + "px";
        el.style.top = Math.max(30, pt.y) + "px";
      });
    }

    function iniciar() {
      if (mp.iniciado) { if (mp.map) mp.map.invalidateSize(); return; }
      mp.iniciado = true;
      Promise.all([cargarLeaflet(), F.getJSON("/api/capas", 30), F.getJSON("/capas.json"), F.getJSON("/sudamerica.json")]).then(function (r) {
        mp.capas = r[1]; mp.cm = r[2];
        var map = mp.map = L.map("mapcanvas", { minZoom: 4, maxZoom: 9, zoomSnap: 1, scrollWheelZoom: false, maxBounds: [[-35, -100], [15, -45]], maxBoundsViscosity: 0.7 });
        map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
        map.attributionControl.addAttribution('<a href="https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api" target="_blank" rel="noopener">NASA GIBS</a>');
        map.setView(small ? [-9.8, -75.8] : [-9.3, -75], 5);
        // la rueda del ratón solo hace zoom después de tocar el mapa, para no atrapar el scroll de la página
        map.on("click focus", function () { map.scrollWheelZoom.enable(); });
        map.on("mouseout", function () { map.scrollWheelZoom.disable(); $("mapread").hidden = true; mp.seq++; });
        // tierra debajo de los datos; fronteras encima
        map.createPane("tierra").style.zIndex = 150;
        map.createPane("bordes").style.zIndex = 420;
        map.getPane("bordes").style.pointerEvents = "none";
        var land = color("--land-other"), peru = color("--land"), borde = color("--border"), texto = color("--text");
        Object.keys(r[3]).forEach(function (id) {
          var ll = r[3][id].map(function (poly) { return poly.map(function (ring) { return ring.map(function (p) { return [p[1], p[0]]; }); }); });
          var esPeru = id === "peru";
          L.polygon(ll, { pane: "tierra", stroke: false, fillColor: esPeru ? peru : land, fillOpacity: 1, interactive: false }).addTo(map);
          L.polygon(ll, { pane: "bordes", fill: false, color: esPeru ? texto : borde, weight: esPeru ? 1.3 : 0.8, opacity: esPeru ? 0.8 : 1, interactive: false }).addTo(map);
        });
        // mar encima de la capa de calor: un rectángulo con agujeros donde hay tierra
        map.createPane("mascara").style.zIndex = 300;
        var huecos = [];
        Object.keys(r[3]).forEach(function (id) { r[3][id].forEach(function (poly) { huecos.push(poly[0].map(function (p) { return [p[1], p[0]]; })); }); });
        mp.mascara = L.polygon([[[-60, -140], [-60, -20], [40, -20], [40, -140]]].concat(huecos), { pane: "mascara", stroke: false, fillColor: color("--sea"), fillOpacity: 1, interactive: false });
        map.on("zoomend", ordenar);
        var t;
        map.on("mousemove", function (e) { clearTimeout(t); t = setTimeout(function () { leer(e); }, 40); });
        map.on("click", leer);
        map.on("movestart", function () { $("mapread").hidden = true; });
        mostrar(mp.k);
      }).catch(function () {
        $("mapcanvas").innerHTML = "<p style='padding:24px;color:var(--muted)'>El mapa no está disponible en este momento.</p>";
      });
    }
    [].forEach.call(document.querySelectorAll("[data-capa]"), function (b) {
      b.onclick = function () { mostrar(b.getAttribute("data-capa")); };
    });
    mostrar(mp.k);
    return { iniciar: iniciar };
  })();

  /* ===== Satélite: las últimas 24 horas ===== */
  // NASA GIBS publica la imagen GeoColor del GOES-19 en latitud/longitud: pedimos el recorte que queramos.
  // /api/satelite da la lista de horas disponibles; las imágenes pasan por /api/foto (con caché).
  // Primero se ve solo la foto más reciente; la animación se descarga al tocar ▶.
  // los recortes (s, n, w, e) deben coincidir con VISTAS en api/foto.js
  var VISTAS = {
    lima: { s: -16, n: -8, w: -83, e: -71, cls: "", pins: [["Lima", -12.05, -77.04, 1], ["Huacho", -11.11, -77.61], ["Ica", -14.07, -75.73], ["Huancayo", -12.07, -75.21], ["Huaraz", -9.53, -77.53], ["Ayacucho", -13.16, -74.22]] },
    piura: { s: -9, n: -1, w: -86, e: -74, cls: "", pins: [["Piura", -5.19, -80.63, 1], ["Tumbes", -3.57, -80.45], ["Chiclayo", -6.77, -79.84], ["Trujillo", -8.11, -79.03], ["Cajamarca", -7.16, -78.51], ["Chachapoyas", -6.23, -77.87], ["Jaén", -5.71, -78.81]] },
    arequipa: { s: -20.5, n: -12.5, w: -78, e: -66, cls: "", pins: [["Arequipa", -16.41, -71.54, 1], ["Camaná", -16.62, -72.71], ["Moquegua", -17.19, -70.94], ["Tacna", -18.01, -70.25], ["Puno", -15.84, -70.02], ["Cusco", -13.53, -71.97], ["Nasca", -14.83, -74.94]] },
    peru: { s: -19, n: 0.5, w: -82.5, e: -67.5, cls: "peru", pins: [["Lima", -12.05, -77.04, 1], ["Tumbes", -3.57, -80.45], ["Piura", -5.19, -80.63], ["Chiclayo", -6.77, -79.84], ["Trujillo", -8.11, -79.03], ["Iquitos", -3.75, -73.25], ["Pucallpa", -8.38, -74.55], ["Cusco", -13.53, -71.97], ["Arequipa", -16.41, -71.54], ["Puno", -15.84, -70.02]] }
  };
  // la vista que corresponde a la ciudad elegida en Inicio
  var VISTA_DE = { Tumbes: "piura", Piura: "piura", Chiclayo: "piura", Trujillo: "piura", Cajamarca: "piura", Tarapoto: "piura",
    Arequipa: "arequipa", Tacna: "arequipa", Cusco: "arequipa", Puno: "arequipa", Iquitos: "peru", Pucallpa: "peru", "Puerto Maldonado": "peru" };
  var sat = { all: [], frames: [], imgs: [], i: 0, mode: "24", timer: null, started: false, loaded: false, geo: null, gen: 0, iniciado: false,
    view: F.store("sat-vista") || VISTA_DE[CIUDADES[F.ciudad()].n] || "lima" };
  if (!VISTAS[sat.view]) sat.view = "lima";

  // las fotos pasan por /api/foto, que las guarda en caché (NASA GIBS no deja guardarlas)
  function satFoto(vista, t, w) { return "/api/foto?v=" + vista + "&t=" + encodeURIComponent(t) + "&w=" + w; }
  function url(t, hd) { return satFoto(sat.view, t, hd ? 1800 : small ? 600 : 1050); }
  function pick() {
    var a = sat.all;
    if (sat.mode === "3") {
      var desde = Date.now() - 3 * 3600e3;
      var r = a.filter(function (t) { return Date.parse(t) >= desde; });
      return r.length >= 4 ? r : a.slice(-18);
    }
    // una foto por hora (la primera de cada hora) y siempre la más reciente
    var out = [], seen = {};
    a.forEach(function (t) { var hkey = t.slice(0, 13); if (!seen[hkey]) { seen[hkey] = 1; out.push(t); } });
    if (a.length && out[out.length - 1] !== a[a.length - 1]) out.push(a[a.length - 1]);
    return out;
  }
  // fronteras (de nuestro peru.json) y nombres de ciudades encima de la imagen
  function overlay() {
    var v = VISTAS[sat.view], dw = v.e - v.w, dh = v.n - v.s;
    $("stage").className = "stage " + v.cls;
    $("satimg").alt = "Imagen satelital en color natural de las nubes sobre " + (sat.view === "peru" ? "todo el Perú" : v.pins[0][0] + " y alrededores");
    var svg = $("borders");
    svg.setAttribute("viewBox", v.w + " " + (-v.n) + " " + dw + " " + dh);
    svg.setAttribute("preserveAspectRatio", "none");
    if (sat.geo) {
      var d = "";
      ["peru", "ec", "co", "br", "bo", "cl"].forEach(function (k) {
        (sat.geo[k] || []).forEach(function (poly) { poly.forEach(function (ring) {
          d += ring.map(function (p, i) { return (i ? "L" : "M") + p[0] + " " + (-p[1]); }).join("") + "Z";
        }); });
      });
      svg.innerHTML = "<path d='" + d + "' fill='none' stroke='rgba(255,255,255,.75)' stroke-width='1' vector-effect='non-scaling-stroke'/>";
    }
    $("pins").innerHTML = v.pins.map(function (p) {
      var x = (p[2] - v.w) / dw * 100, y = (v.n - p[1]) / dh * 100;
      var left = x > 80;
      return "<div class='pin" + (p[3] ? " main" : "") + (left ? " left" : "") + "' style='left:" + x.toFixed(2) + "%;top:" + y.toFixed(2) + "%'><i></i>" + p[0] + "</div>";
    }).join("");
  }
  function show(i) {
    sat.i = i;
    var t = sat.frames[i]; if (!t) return;
    var im = sat.imgs[i];
    $("satimg").src = im ? im.src : url(t);
    $("sathd").href = url(t, true);
    $("stamp").textContent = etiqueta(t);
    $("scrub").value = i;
    $("scrub").setAttribute("aria-valuetext", etiqueta(t));
  }
  // horas de Lima (UTC-5, sin horario de verano) marcadas bajo la línea de tiempo
  function hora12(h) { return (h % 12 || 12) + (h < 12 ? " am" : " pm"); }
  function ticks() {
    var f = sat.frames, n = f.length, el = $("ticks");
    if (n < 2) { el.innerHTML = ""; return; }
    var ancho = el.offsetWidth || 300;
    // en 24 h: cada 3, 6 o 12 horas según el espacio; en 3 h: cada hora en punto
    var cada = sat.mode === "3" ? 1 : ancho > 560 ? 3 : ancho > 260 ? 6 : 12;
    var html = "", ultimaX = -1;
    f.forEach(function (t, i) {
      var d = new Date(t), h = (d.getUTCHours() + 19) % 24, m = d.getUTCMinutes();
      var prev = i ? new Date(f[i - 1]) : null;
      var nuevaHora = !prev || (prev.getUTCHours() !== d.getUTCHours());
      if (!nuevaHora || h % cada || (sat.mode === "3" && m > 10)) return;
      var x = i / (n - 1) * 100;
      if (ultimaX >= 0 && (x - ultimaX) * ancho / 100 < 44) return; // evitar que se monten
      ultimaX = x;
      var dia = h === 0;
      var txt = dia ? lima(t, { weekday: "short" }).replace(".", "").replace(/^./, function (c) { return c.toUpperCase(); }) : hora12(h);
      var cls = (dia ? "dia" : "") + (x < 4 ? " first" : x > 96 ? " last" : "");
      html += "<span class='" + cls + "' style='left:" + x.toFixed(2) + "%'>" + txt + "</span>";
    });
    el.innerHTML = html;
  }
  function stop() {
    clearTimeout(sat.timer); sat.timer = null;
    $("icoplay").style.display = ""; $("icopause").style.display = "none"; $("play").setAttribute("aria-label", "Reproducir");
  }
  function play() {
    if (!sat.frames.length) return;
    $("icoplay").style.display = "none"; $("icopause").style.display = ""; $("play").setAttribute("aria-label", "Pausar");
    (function step() {
      show(sat.i >= sat.frames.length - 1 ? 0 : sat.i + 1);
      // se detiene un momento en la foto más reciente antes de volver a empezar
      sat.timer = setTimeout(step, sat.i === sat.frames.length - 1 ? 1600 : (sat.mode === "3" ? 300 : 400));
    })();
  }
  // solo la foto más reciente, sin descargar la animación
  function preview() {
    stop(); overlay();
    sat.gen++; sat.loaded = false; sat.imgs = [];
    sat.frames = pick();
    $("scrub").max = Math.max(0, sat.frames.length - 1);
    $("scrub").disabled = true;
    $("loadwrap").hidden = true;
    $("bigplaysub").textContent = sat.frames.length + " fotos, " + (sat.mode === "3" ? "una cada 10 minutos" : "una por hora");
    $("bigplay").querySelector("span").firstChild.textContent = sat.mode === "3" ? "Ver las últimas 3 horas" : "Ver las últimas 24 horas";
    $("bigplay").hidden = false;
    ticks();
    show(sat.frames.length - 1);
  }
  function build(autoplay) {
    stop(); overlay();
    sat.started = true;
    var gen = ++sat.gen;
    sat.frames = pick();
    var n = sat.frames.length, loaded = 0;
    $("scrub").max = Math.max(0, n - 1);
    $("scrub").disabled = $("play").disabled = true;
    $("bigplay").hidden = true;
    ticks();
    sat.imgs = [];
    show(n - 1);
    $("loadwrap").hidden = false; $("loadbar").style.width = "0";
    sat.imgs = sat.frames.map(function (t) {
      var im = new Image();
      im.onload = im.onerror = function () {
        if (gen !== sat.gen) return; // el usuario cambió de vista o período
        loaded++;
        $("loadbar").style.width = (100 * loaded / n) + "%";
        if (loaded === n) {
          sat.loaded = true;
          $("loadwrap").hidden = true;
          $("scrub").disabled = $("play").disabled = false;
          var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (autoplay && !calm) { show(0); play(); }
        }
      };
      im.src = url(t);
      return im;
    });
  }
  function loadList(first) {
    return F.getJSON("/api/satelite").then(function (d) {
      if (!d.horas.length) throw new Error("vacío");
      var changed = !sat.all.length || d.horas[d.horas.length - 1] !== sat.all[sat.all.length - 1];
      sat.all = d.horas;
      var ult = d.horas[d.horas.length - 1];
      $("sattime").textContent = "Última foto: " + etiqueta(ult).toLowerCase() + ", hora de Lima";
      if (first || (changed && !sat.started)) preview();
      else if (changed && !sat.timer) build(false);
      if (cmp.cargado) renderCmp();
    }).catch(function () { $("sattime").textContent = "Satélite no disponible ahora"; });
  }
  function satIniciar() {
    if (sat.iniciado) { ticks(); return; }
    sat.iniciado = true;
    [].forEach.call(document.querySelectorAll("[data-view]"), function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-view") === sat.view); });
    overlay();
    F.getJSON("/peru.json").then(function (g) { sat.geo = g; overlay(); }).catch(function () {});
    loadList(true);
    setInterval(function () { if (!document.hidden) loadList(false); }, 6e5);
  }
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(ticks, 150); });
  $("play").onclick = function () { if (!sat.loaded) build(true); else if (sat.timer) stop(); else play(); };
  $("bigplay").onclick = function () { build(true); };
  $("scrub").oninput = function () { stop(); show(+this.value); };
  [].forEach.call(document.querySelectorAll(".satbar .seg button, .controls .seg button"), function (b) {
    b.onclick = function () {
      var key = b.hasAttribute("data-view") ? "view" : "mode";
      sat[key] = b.getAttribute("data-" + key);
      if (key === "view") F.store("sat-vista", sat.view);
      [].forEach.call(b.parentNode.children, function (x) { x.setAttribute("aria-pressed", x === b); });
      if (!sat.all.length) return;
      // si ya vio la animación, la nueva vista se anima sola; si no, solo la última foto
      if (sat.started) build(true); else preview();
    };
  });

  /* ===== Comparador NOAA vs. NASA GIBS (se carga al abrirlo) ===== */
  var cmp = { noaa: null, mode: "ult", cargado: false };
  function retraso(iso) {
    var m = Math.round((Date.now() - Date.parse(iso)) / 6e4);
    return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min";
  }
  function noaaFoto(k, s) { return "/api/foto?k=" + k + "&s=" + s; }
  function renderCmp() {
    if (!cmp.noaa || !sat.all.length) return;
    var nf = cmp.noaa.frames, g = sat.all;
    var nFrame = nf[nf.length - 1], gTime = g[g.length - 1];
    if (cmp.mode === "misma") {
      // la hora más reciente que existe en las dos fuentes
      var enNoaa = {}; nf.forEach(function (f) { enNoaa[f.t] = f; });
      for (var i = g.length - 1; i >= 0; i--) if (enNoaa[g[i]]) { gTime = g[i]; nFrame = enNoaa[g[i]]; break; }
    }
    $("cmpNoaa").src = noaaFoto(nFrame.k, small ? "450x270" : "900x540");
    $("cmpNoaaA").href = noaaFoto(nFrame.k, "1800x1080");
    $("cmpNoaaS").textContent = etiqueta(nFrame.t);
    $("cmpNoaaT").innerHTML = "Foto de las " + lima(nFrame.t, { hour: "numeric", minute: "2-digit" }) + " · <b>hace " + retraso(nFrame.t) + "</b>";
    $("cmpGibs").src = satFoto("lima", gTime, small ? 600 : 900);
    $("cmpGibsA").href = satFoto("lima", gTime, 1800);
    $("cmpGibsS").textContent = etiqueta(gTime);
    $("cmpGibsT").innerHTML = "Foto de las " + lima(gTime, { hour: "numeric", minute: "2-digit" }) + " · <b>hace " + retraso(gTime) + "</b>";
    var dif = Math.round((Date.parse(nf[nf.length - 1].t) - Date.parse(g[g.length - 1])) / 6e4);
    $("cmpnote").textContent = cmp.mode === "misma"
      ? "La misma foto del satélite, tomada a la misma hora. A la izquierda, el recorte fijo de NOAA; a la derecha, el de GIBS, enfocado en Lima."
      : (dif > 0
        ? "Ahora mismo, NOAA va " + (dif < 60 ? dif + " minutos" : Math.floor(dif / 60) + " h " + (dif % 60) + " min") + " por delante de GIBS. Las dos son fotos del mismo satélite, GOES-19."
        : "Ahora mismo, las dos fuentes tienen la misma foto más reciente del satélite GOES-19.");
  }
  $("cmpbox").addEventListener("toggle", function () {
    if (!this.open || cmp.cargado) return;
    cmp.cargado = true;
    F.getJSON("/api/satelite?fuente=noaa").then(function (d) { cmp.noaa = d; renderCmp(); })
      .catch(function () { $("cmpNoaaT").textContent = "NOAA no disponible ahora"; });
  });
  [].forEach.call(document.querySelectorAll("[data-cmp]"), function (b) {
    b.onclick = function () {
      cmp.mode = b.getAttribute("data-cmp");
      [].forEach.call(b.parentNode.children, function (x) { x.setAttribute("aria-pressed", x === b); });
      renderCmp();
    };
  });

  /* ===== Pestañas ===== */
  F.pestanas(function (id) {
    if (id !== "satelite") stop();
    if (id === "mapa") mapa.iniciar();
    if (id === "satelite") satIniciar();
    if (id === "pacifico" && !$("pacimg").src) $("pacimg").src = $("pacimg").getAttribute("data-src");
    if (id === "agua" && !$("aguamap").src) $("aguamap").src = $("aguamap").getAttribute("data-src");
  });
})();
