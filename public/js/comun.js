// Código compartido por todas las páginas: utilidades, ciudades, pronóstico, zonas,
// compartir por WhatsApp, pestañas y la barra de navegación.
(function () {
  "use strict";
  var F = window.FDN = {};
  var $ = F.$ = function (id) { return document.getElementById(id); };
  F.meses = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  F.mes = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  F.diasLargo = ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
  F.dias = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
  F.ns = "http://www.w3.org/2000/svg";
  F.parse = function (s) { var p = s.slice(0, 10).split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; };
  F.fecha = function (s) { var f = F.parse(s); return f.d + " de " + F.meses[f.m]; };
  F.corta = function (s) { var f = F.parse(s); return f.d + " " + F.mes[f.m] + " " + f.y; };
  F.weekday = function (s) { var f = F.parse(s); return new Date(f.y, f.m, f.d).getDay(); };
  F.num = function (v, dec) { return Math.abs(v).toFixed(dec).replace(".", ","); };
  F.fmt = function (v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + F.num(v, 1) + " °C"; };
  F.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  F.lista = function (arr) { return arr.length < 2 ? arr.join("") : arr.slice(0, -1).join(", ") + " y " + arr[arr.length - 1]; };
  F.hace = function (iso) {
    var h = Math.round((Date.now() - new Date(iso)) / 36e5);
    if (h < 1) return "hace menos de una hora";
    if (h < 24) return "hace " + h + (h === 1 ? " hora" : " horas");
    var d = Math.round(h / 24); return "hace " + d + (d === 1 ? " día" : " días");
  };
  F.lima = function (iso, opts) { return new Date(iso).toLocaleString("es-PE", Object.assign({ timeZone: "America/Lima" }, opts)); };
  F.etiqueta = function (iso) {
    var d = { year: "numeric", month: "2-digit", day: "2-digit" };
    var dia = F.lima(iso, d), hoyL = F.lima(new Date().toISOString(), d), ayerL = F.lima(new Date(Date.now() - 864e5).toISOString(), d);
    var cuando = dia === hoyL ? "Hoy" : dia === ayerL ? "Ayer" : F.lima(iso, { weekday: "short", day: "numeric", month: "short" });
    return cuando + ", " + F.lima(iso, { hour: "numeric", minute: "2-digit" });
  };
  F.store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };

  // getJSON(url, minutos): con minutos, guarda la respuesta en este teléfono y no la vuelve a pedir
  // hasta que pase ese tiempo. Si la red falla, usa la última copia guardada aunque sea vieja.
  F.getJSON = function (url, minutos) {
    var key = "c1:" + url, viejo = null;
    if (minutos) {
      try { viejo = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      if (viejo && Date.now() - viejo.t < minutos * 6e4) return Promise.resolve(viejo.d);
    }
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      if (minutos) try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {}
      return d;
    }, function (err) {
      if (viejo) return viejo.d;
      throw err;
    });
  };

  /* ===== Ciudades y lluvia ===== */
  F.CIUDADES = [
    { n: "Tumbes",     r: "Costa norte", lat: -3.57,  lon: -80.45, sea: [-3.4, -80.6] },
    { n: "Piura",      r: "Costa norte", lat: -5.19,  lon: -80.63, sea: [-5.1, -81.3] },
    { n: "Chiclayo",   r: "Costa norte", lat: -6.77,  lon: -79.84, sea: [-6.9, -80.0] },
    { n: "Trujillo",   r: "Costa norte", lat: -8.11,  lon: -79.03, sea: [-8.2, -79.2] },
    { n: "Chimbote",   r: "Costa norte", lat: -9.07,  lon: -78.59, sea: [-9.1, -78.7] },
    { n: "Lima",       r: "Costa centro y sur", lat: -12.05, lon: -77.04, sea: [-12.1, -77.3] },
    { n: "Ica",        r: "Costa centro y sur", lat: -14.07, lon: -75.73, sea: [-13.8, -76.4] },
    { n: "Arequipa",   r: "Costa centro y sur", lat: -16.41, lon: -71.54, sea: [-17.1, -72.1] },
    { n: "Tacna",      r: "Costa centro y sur", lat: -18.01, lon: -70.25 },
    { n: "Cajamarca",  r: "Sierra", lat: -7.16,  lon: -78.51 },
    { n: "Huaraz",     r: "Sierra", lat: -9.53,  lon: -77.53 },
    { n: "Huancayo",   r: "Sierra", lat: -12.07, lon: -75.21 },
    { n: "Ayacucho",   r: "Sierra", lat: -13.16, lon: -74.22 },
    { n: "Cusco",      r: "Sierra", lat: -13.53, lon: -71.97 },
    { n: "Puno",       r: "Sierra", lat: -15.84, lon: -70.02 },
    { n: "Iquitos",    r: "Selva",  lat: -3.75,  lon: -73.25 },
    { n: "Tarapoto",   r: "Selva",  lat: -6.49,  lon: -76.37 },
    { n: "Pucallpa",   r: "Selva",  lat: -8.38,  lon: -74.55 },
    { n: "Puerto Maldonado", r: "Selva", lat: -12.59, lon: -69.19 }
  ];
  F.REGIONES = ["Todas", "Costa norte", "Costa centro y sur", "Sierra", "Selva"];
  F.LLUVIA = [
    { max: 5,   name: "Poca o nada", c: "var(--lv0)" },
    { max: 20,  name: "Moderada",    c: "var(--lv1)" },
    { max: 40,  name: "Fuerte",      c: "var(--lv2)" },
    { max: 1e9, name: "Muy fuerte",  c: "var(--lv3)" }
  ];
  F.lluviaNivel = function (mm) { for (var i = 0; i < F.LLUVIA.length; i++) if (mm < F.LLUVIA[i].max) return i; return 3; };
  F.lluviaDia = function (mm) {
    if (mm < 0.5) return "Seco";
    if (mm < 2) return "Llovizna";
    if (mm < 10) return "Lluvia";
    if (mm < 30) return "Fuerte";
    return "Muy fuerte";
  };

  // la ciudad elegida se recuerda en este teléfono y la usan todas las páginas
  F.ciudad = function (i) {
    if (i !== undefined) { F.store("ciudad", i); return i; }
    var s = +(F.store("ciudad") || 1);
    return s >= 0 && s < F.CIUDADES.length ? s : 1;
  };
  // ciudades con página propia (agua, luz y avisos); se agregan en api/_regiones.json
  F.HUBS = { "Lima": "lima", "Arequipa": "arequipa", "Piura": "piura" };
  F.hubDe = function (i) { return F.HUBS[F.CIUDADES[i].n] || null; };
  F.cercana = function (lat, lon) {
    var best = 0, bd = 1e9;
    F.CIUDADES.forEach(function (c, i) {
      var d = Math.pow(c.lat - lat, 2) + Math.pow(c.lon - lon, 2);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  };

  // pronóstico de 7 días de las 19 ciudades y temperatura del mar frente a la costa (Open-Meteo)
  var costa = F.CIUDADES.filter(function (c) { return c.sea; });
  var wxUrl = "https://api.open-meteo.com/v1/forecast?timezone=America%2FLima&forecast_days=7" +
    "&current=temperature_2m,weather_code,is_day,relative_humidity_2m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum" +
    "&latitude=" + F.CIUDADES.map(function (c) { return c.lat; }).join(",") +
    "&longitude=" + F.CIUDADES.map(function (c) { return c.lon; }).join(",");
  var seaUrl = "https://marine-api.open-meteo.com/v1/marine?current=sea_surface_temperature" +
    "&latitude=" + costa.map(function (c) { return c.sea[0]; }).join(",") +
    "&longitude=" + costa.map(function (c) { return c.sea[1]; }).join(",");
  var climaP = null;
  F.clima = function () {
    if (!climaP) climaP = Promise.all([F.getJSON(wxUrl, 30), F.getJSON(seaUrl, 180).catch(function () { return []; })]).then(function (res) {
      var wx = res[0].map(function (w) {
        var mx = Math.max.apply(null, w.daily.precipitation_sum.map(function (v) { return v || 0; }));
        w.peak = mx; w.level = F.lluviaNivel(mx);
        w.total = w.daily.precipitation_sum.reduce(function (a, b) { return a + (b || 0); }, 0);
        return w;
      });
      var sea = {};
      (res[1] || []).forEach(function (s, i) { sea[costa[i].n] = s.current && s.current.sea_surface_temperature; });
      return { wx: wx, sea: sea };
    });
    return climaP;
  };
  F.resumen = function (w) {
    var d = w.daily, peakIdx = d.precipitation_sum.indexOf(w.peak);
    var cuando = peakIdx === 0 ? "hoy" : peakIdx === 1 ? "mañana" : "el " + F.diasLargo[F.weekday(d.time[peakIdx])];
    return {
      peakIdx: peakIdx,
      headline: w.level === 0 ? (w.total < 1 ? "No se espera lluvia esta semana" : "Apenas algunas lloviznas esta semana")
        : w.level === 1 ? "Lluvia moderada " + cuando
        : w.level === 2 ? "Lluvia fuerte " + cuando
        : "Lluvia muy fuerte " + cuando
    };
  };

  /* ===== Pronóstico de una ciudad (Inicio y páginas de ciudad) ===== */
  F.pronostico = function (sel, wx, sea) {
    var CIUDADES = F.CIUDADES, c = CIUDADES[sel], w = wx[sel], d = w.daily, L = F.LLUVIA[w.level], r = F.resumen(w);
    var detalle = w.level === 0 ? "En toda la semana suman " + Math.round(w.total) + " mm."
      : "Hasta " + Math.round(w.peak) + " mm ese día y " + Math.round(w.total) + " mm en la semana.";
    var maxBar = Math.max(20, w.peak);
    var days = d.time.map(function (t, k) {
      var mm = d.precipitation_sum[k] || 0, f = F.parse(t);
      var name = k === 0 ? "Hoy" : k === 1 ? "Mañana" : F.dias[F.weekday(t)];
      var h = mm >= 0.5 ? Math.max(4, Math.round(40 * mm / maxBar)) : 0;
      return "<div class='day" + (k === r.peakIdx && w.level > 0 ? " peak" : "") + "'>" +
        "<div class='dn'>" + name + "</div><div class='dd'>" + f.d + " " + F.mes[f.m] + "</div>" +
        F.icono(d.weather_code[k]) +
        "<div class='t'>" + Math.round(d.temperature_2m_max[k]) + "° <span>" + Math.round(d.temperature_2m_min[k]) + "°</span></div>" +
        "<div class='rain'><i data-h='" + h + "' style='height:0'></i></div>" +
        "<div class='mm'>" + (mm < 0.5 ? "0" : Math.round(mm)) + " mm</div>" +
        "<div class='w'>" + F.lluviaDia(mm) + "</div></div>";
    }).join("");
    var s = sea[c.n];
    return (
      "<div class='now'>" +
        "<div class='tnow'>" + F.icono(w.current.weather_code, !w.current.is_day) + Math.round(w.current.temperature_2m) + "°</div>" +
        "<div style='flex:1;min-width:0'>" +
          "<div class='lvlchip'><i class='sw' style='background:" + L.c + "'></i>Lluvia " + L.name.toLowerCase() + " esta semana</div>" +
          "<div class='headline'>" + r.headline + "</div>" +
          "<div class='sub'>Ahora está " + F.cielo(w.current.weather_code) + ", con humedad de " + w.current.relative_humidity_2m + " %. " + detalle + "</div></div>" +
      "</div>" +
      "<div class='days'>" + days + "</div>" +
      "<div class='cityfoot'><span>" + (s != null ? "El mar frente a " + c.n + " está a <b class='mono'>" + F.num(s, 1) + " °C</b>. " : "") +
        "Datos de las " + w.current.time.slice(11, 16) + ".</span>" +
        "<button class='wa' type='button' data-share='city'><svg viewBox='0 0 24 24' fill='currentColor' aria-hidden='true'><path d='M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z'/></svg>Enviar el pronóstico de " + c.n + "</button></div>");
  };
  F.animarLluvia = function () {
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      [].forEach.call(document.querySelectorAll(".day .rain i"), function (el) { el.style.height = el.getAttribute("data-h") + "px"; });
    }); });
  };

  // acceso directo a cómo prepararse en la zona de la ciudad elegida
  F.zonaCTA = function (sel, fuerte) {
    var c = F.CIUDADES[sel], z = F.ZONAS[F.zonaDe(c.n)], n = z.tareas.length, h = F.hechas(z), esc = F.esc;
    return "<a class='todo-cta' href='/prepararte'><div>" +
      "<b>" + (fuerte ? "Se viene lluvia fuerte: revisa qué hacer" : "Cómo prepararte en " + esc(c.n)) + "</b>" +
      "<span>" + z.nombre + ": " + z.titulo.charAt(0).toLowerCase() + z.titulo.slice(1) + ". " +
      (h ? "Llevas " + h + " de " + n + " tareas." : n + " tareas sencillas, con fuentes oficiales.") + "</span></div>" +
      "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M9 5l7 7-7 7'/></svg></a>";
  };

  /* ===== Iconos del clima ===== */
  var I = {
    sun: '<circle cx="12" cy="12" r="4.2" fill="#f2a83b" stroke="none"/><g stroke="#f2a83b"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></g>',
    moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill="#c9d3dd" stroke="none"/>',
    cloud: '<path d="M7 18.5h10.2a3.8 3.8 0 0 0 .4-7.6A5.6 5.6 0 0 0 6.8 9.6 4.5 4.5 0 0 0 7 18.5z" fill="currentColor" fill-opacity=".14"/>',
    part: '<circle cx="8.5" cy="8.5" r="3.4" fill="#f2a83b" stroke="none"/><g stroke="#f2a83b"><path d="M8.5 2.2v1.4M2.2 8.5h1.4M4 4l1 1M13 4l-1 1"/></g><path d="M9 19.5h9.2a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.5-1.2A4 4 0 0 0 9 19.5z" fill="var(--bg)"/>',
    fog: '<path d="M4 9h16M6 13h12M4 17h16"/>',
    rain: '<path d="M7 14.5h10.2a3.6 3.6 0 0 0 .4-7.2A5.4 5.4 0 0 0 7 6.2 4.2 4.2 0 0 0 7 14.5z" fill="currentColor" fill-opacity=".14"/><g stroke="#2a78d6"><path d="M8.5 17l-1 3M12.5 17l-1 3M16.5 17l-1 3"/></g>',
    drizzle: '<path d="M7 14.5h10.2a3.6 3.6 0 0 0 .4-7.2A5.4 5.4 0 0 0 7 6.2 4.2 4.2 0 0 0 7 14.5z" fill="currentColor" fill-opacity=".14"/><g stroke="#2a78d6"><path d="M9 17.5v1M13 17.5v1M11 20v1M15 20v1"/></g>',
    storm: '<path d="M7 14h10.2a3.6 3.6 0 0 0 .4-7.2A5.4 5.4 0 0 0 7 5.7 4.2 4.2 0 0 0 7 14z" fill="currentColor" fill-opacity=".14"/><path d="M12.5 14.5l-2 3.5h3l-2 3.5" stroke="#e0a400"/><g stroke="#2a78d6"><path d="M7.5 16.5l-.8 2.5M17 16.5l-.8 2.5"/></g>'
  };
  F.icono = function (code, night) {
    var k = code === 0 ? (night ? "moon" : "sun") : code <= 2 ? (night ? "cloud" : "part") : code === 3 ? "cloud"
      : code <= 48 ? "fog" : code <= 57 ? "drizzle" : code <= 67 ? "rain" : code <= 77 ? "cloud" : code <= 82 ? "rain" : "storm";
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + "</svg>";
  };
  F.cielo = function (code) {
    if (code === 0) return "despejado";
    if (code <= 2) return "parcialmente nublado";
    if (code === 3) return "nublado";
    if (code <= 48) return "con neblina";
    if (code <= 57) return "con llovizna";
    if (code <= 67) return "lloviendo";
    if (code <= 77) return "con nieve o granizo";
    if (code <= 82) return "con chubascos";
    return "con tormenta";
  };

  /* ===== Zonas para prepararse (las usan Inicio y Prepárate) ===== */
  // Textos según el Informe Técnico N.° 54-2026 de SENAMHI; los consejos están en prepararte.js
  F.ZONAS = [
    { id: "norte", nombre: "Costa norte", deps: "Tumbes, Piura, Lambayeque y La Libertad",
      ciudades: ["Tumbes", "Piura", "Chiclayo", "Trujillo"],
      titulo: "Lluvias intensas, desbordes y dengue",
      texto: "Es la zona donde El Niño golpea más fuerte. El mar caliente forma nubes de lluvia que normalmente no existen en esta costa, y los ríos y quebradas pueden desbordarse. SENAMHI pide prepararse para más lluvias en el verano de 2027, sobre todo en los lugares que ya se inundaron antes.",
      fuente: "senamhi", riesgos: ["lluvia", "inundacion", "huaico", "dengue", "calor"],
      tareas: ["historial", "techo", "sacos", "zonaSegura", "mochila", "plan", "dengue", "cables", "avisos"], fases: ["alarma", "despues"] },
    { id: "centrosur", nombre: "Costa centro y sur", deps: "Costa de Áncash, Lima, Ica, Arequipa, Moquegua y Tacna",
      ciudades: ["Chimbote", "Lima", "Ica", "Arequipa", "Tacna"],
      titulo: "Huaicos que bajan de la sierra y calor",
      texto: "Aquí el peligro suele llegar desde arriba: cuando llueve fuerte en la sierra, las quebradas secas se activan y los huaicos bajan hacia la costa. SENAMHI pide prevenir en toda la vertiente que mira al Pacífico, incluida la franja costera, y cuidarse del calor.",
      fuente: "senamhi", riesgos: ["huaico", "calor", "lluvia", "dengue"],
      tareas: ["historial", "quebrada", "zonaSegura", "mochila", "plan", "calor", "dengue", "avisos"], fases: ["alarma", "despues"] },
    { id: "sierra", nombre: "Sierra norte y centro", deps: "Cajamarca, Áncash, Huánuco, Pasco, Junín, Huancavelica y Ayacucho",
      ciudades: ["Cajamarca", "Huaraz", "Huancayo", "Ayacucho"],
      titulo: "Huaicos, deslizamientos y tormentas eléctricas",
      texto: "En las cuencas que bajan al Pacífico, El Niño puede traer lluvias más intensas, con huaicos y deslizamientos. Pero no en toda la sierra: SENAMHI explica que cuando el calentamiento está en el Pacífico central, en los Andes suele llover menos de lo normal. Revisa el pronóstico de tu ciudad en Inicio.",
      fuente: "senamhi", riesgos: ["huaico", "deslizamiento", "rayos", "lluvia"],
      tareas: ["historial", "laderas", "quebrada", "zonaSegura", "rayos", "mochila", "plan", "guardarAgua", "avisos"], fases: ["alarma", "despues"] },
    { id: "sur", nombre: "Sierra sur y altiplano", deps: "Apurímac, Cusco, Puno y las zonas altas de Arequipa, Moquegua y Tacna",
      ciudades: ["Cusco", "Puno"],
      titulo: "Menos lluvia y riesgo de sequía",
      texto: "Aquí el problema puede ser el contrario: que falte el agua. En el verano de 1983 hubo sequía en la sierra sur, y SENAMHI recomienda cuidar el agua y vigilar las sequías, sobre todo en la sierra sur oriental y las zonas altoandinas, donde las chacras dependen de la lluvia.",
      fuente: "senamhi", riesgos: ["sequia", "incendio", "rayos"],
      tareas: ["fuentesAgua", "guardarAgua", "usoAgua", "quemas", "rayos", "mochila", "plan", "avisos"], fases: ["sequia"] },
    { id: "selva", nombre: "Selva", deps: "Loreto, San Martín, Amazonas, Ucayali, Madre de Dios y la selva de la sierra",
      ciudades: ["Iquitos", "Tarapoto", "Pucallpa", "Puerto Maldonado"],
      titulo: "Meses más secos, incendios y dengue",
      texto: "SENAMHI prevé meses con lluvias entre normales e inferiores en sectores de la selva, y pide cuidar el agua y prevenir incendios forestales durante el periodo seco. El dengue sigue siendo el principal riesgo para la salud.",
      fuente: "senamhi", riesgos: ["sequia", "incendio", "dengue"],
      tareas: ["quemas", "dengue", "guardarAgua", "usoAgua", "mochila", "plan", "avisos"], fases: ["sequia"] }
  ];
  F.zonaDe = function (nombre) { for (var i = 0; i < F.ZONAS.length; i++) if (F.ZONAS[i].ciudades.indexOf(nombre) >= 0) return i; return 0; };
  F.hechas = function (z) { return z.tareas.filter(function (k) { return F.store("tarea-" + k) === "1"; }).length; };

  /* ===== Compartir por WhatsApp ===== */
  // cada página puede poner su propio texto en F.textoCompartir
  F.textoCompartir = null;
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-share]");
    if (!b) return;
    var t = (b.getAttribute("data-share") !== "site" && F.textoCompartir && F.textoCompartir()) ||
      "El Niño en el Perú al día: temperatura del mar, lluvia por ciudad y cómo prepararte.";
    var url = location.origin + location.pathname;
    window.open("https://wa.me/?text=" + encodeURIComponent(t + "\n" + url), "_blank", "noopener");
  });

  /* ===== Navegación: "Mi ciudad" lleva a la página de la ciudad elegida ===== */
  // en /arequipa, /lima… la ciudad de la página pasa a ser la elegida
  var deLaPagina = document.body.getAttribute("data-hub");
  if (deLaPagina) F.CIUDADES.forEach(function (c, i) { if (F.hubDe(i) === deLaPagina) F.ciudad(i); });
  F.mia = function () {
    var mia = F.ciudad(), hub = F.hubDe(mia);
    [].forEach.call(document.querySelectorAll("[data-mi]"), function (a) {
      a.setAttribute("href", hub ? "/" + hub : "/#pronostico");
      var t = a.querySelector("[data-mi-n]");
      if (t) t.textContent = F.CIUDADES[mia].n;
    });
  };
  F.mia();

  /* ===== Navegación: marcar la página actual ===== */
  var aqui = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/").replace(/(.)\/$/, "$1") || "/";
  [].forEach.call(document.querySelectorAll("nav.main a, .tabbar a, .micity"), function (a) {
    if (a.getAttribute("href") === aqui) a.setAttribute("aria-current", "page");
  });

  /* ===== Barra de estado oficial del ENFEN, arriba en todas las páginas ===== */
  var eb = document.getElementById("estadobar");
  if (eb) F.getJSON("/api/enfen", 60).then(function (d) {
    if (!d.estado) return;
    var a = document.getElementById("estadotxt");
    a.href = d.estado.link;
    a.innerHTML = "<b>" + F.esc(d.estado.texto) + "</b><span> · ENFEN" + (d.estado.date ? ", desde el " + F.lima(d.estado.date, { day: "numeric", month: "long" }) : "") + "</span>";
    eb.classList.toggle("alerta", /alerta/i.test(d.estado.texto));
    eb.hidden = false;
  }).catch(function () {});

  /* ===== Botón "Más" del menú de abajo: abre un panel con el resto de secciones ===== */
  var sheet = document.getElementById("mas"), botonMas = document.querySelector("[data-mas]");
  if (sheet && botonMas) {
    // si estás en una de esas secciones, "Más" queda marcado
    [].forEach.call(sheet.querySelectorAll("a"), function (a) {
      if (a.getAttribute("href") === aqui) { a.setAttribute("aria-current", "page"); botonMas.classList.add("on"); }
    });
    botonMas.onclick = function () { if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", ""); };
    sheet.addEventListener("click", function (e) {
      // tocar fuera del panel, la ✕ o un enlace lo cierra (los enlaces #satelite en la misma página también)
      if (e.target === sheet || e.target.closest("[data-cerrar]") || e.target.closest("a")) sheet.close ? sheet.close() : sheet.removeAttribute("open");
    });
  }

  /* ===== Pestañas dentro de una página ===== */
  // <div class="tabs"><button data-tab="x">…</button></div> … <div data-panel="x">…</div>
  // La pestaña elegida queda en la dirección (#x) para poder compartirla. al(x) avisa al mostrarla.
  F.pestanas = function (al) {
    var bar = document.querySelector(".tabs");
    if (!bar) return;
    var botones = [].slice.call(bar.querySelectorAll("[data-tab]"));
    var ids = botones.map(function (b) { return b.getAttribute("data-tab"); });
    function mostrar(id, scroll) {
      if (ids.indexOf(id) < 0) id = ids[0];
      botones.forEach(function (b) {
        var si = b.getAttribute("data-tab") === id;
        b.setAttribute("aria-selected", si);
        if (si && (b.offsetLeft + b.offsetWidth > bar.scrollLeft + bar.clientWidth || b.offsetLeft < bar.scrollLeft)) bar.scrollLeft = b.offsetLeft - 16;
      });
      [].forEach.call(document.querySelectorAll("[data-panel]"), function (p) { p.hidden = p.getAttribute("data-panel") !== id; });
      if (al) al(id);
      if (scroll && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start" });
    }
    botones.forEach(function (b) {
      b.setAttribute("role", "tab");
      b.onclick = function () {
        var id = b.getAttribute("data-tab");
        history.replaceState(null, "", id === ids[0] ? location.pathname : "#" + id);
        mostrar(id, true);
      };
    });
    bar.setAttribute("role", "tablist");
    mostrar(location.hash.slice(1));
    window.addEventListener("hashchange", function () { mostrar(location.hash.slice(1)); });
  };
})();
