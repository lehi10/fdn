# Genera public/impactos.json: qué pasó en cada departamento en los Niños de 1982-83, 1997-98, 2017 y 2023.
# Cada dato cita su fuente (FUENTES). Revisado el 22 de octubre de 2026.
import json, sys

FUENTES = {
  "indeci2017": ["INDECI", "Boletín Estadístico Virtual de la Gestión Reactiva N.° 07 (julio 2017): daños del Niño Costero 2017 por departamento", "https://portal.indeci.gob.pe/wp-content/uploads/2019/01/201708091706381.pdf"],
  "indeci2023": ["INDECI", "Compendio estadístico 2023, cap. 10: emergencias y daños de enero a junio de 2023 por departamento", "https://cdn.www.gob.pe/uploads/document/file/5591372/4965310-compendio-final-af-2023-indeci.pdf"],
  "senamhiInv": ["SENAMHI", "Inventario de datos de eventos de inundaciones del Perú (tablas de 1983 y 1998, base DesInventar)", "https://www.senamhi.gob.pe/load/file/01401SENA-99.pdf"],
  "senamhi54": ["SENAMHI", "Informe Técnico N.° 54-2026: El Niño y sus efectos en las temperaturas y precipitaciones en el Perú", "https://www.gob.pe/institucion/senamhi/informes-publicaciones/8212944-el-nino-y-sus-efectos-en-las-temperaturas-y-precipitaciones-en-el-peru-analisis-y-recomendaciones"],
  "caf": ["CAF", "El Fenómeno El Niño 1997-1998: memoria, retos y soluciones. Volumen V: Perú (2000)", "https://www2.congreso.gob.pe/sicr/cendocbib/con4_uibd.nsf/FCDB3627F438725605257E1400594DAE/$FILE/Las_lecciones_de_El_Ni%C3%B1o_Per%C3%BA.pdf"],
  "peruano83": ["El Peruano", "El Niño más majadero fue el de 1983 (crónica), 9 de abril de 2023", "https://www.elperuano.pe/noticia/209618-el-nino-mas-majadero-fue-el-de-1983-cronica"],
  "andinaPiura": ["Andina", "Se desborda el río Piura y aguas inundan hasta la plaza de Armas (27 de marzo de 2017)", "https://andina.pe/agencia/noticia-se-desborda-rio-piura-y-aguas-inundan-hasta-plaza-armas-660105.aspx"],
  "regionLL": ["Gobierno Regional La Libertad", "La Libertad fue la región más afectada por El Niño Costero", "https://www.regionlalibertad.gob.pe/LaLibertadEnAccion/la-libertad-fue-la-region-mas-afectada-por-el-nino-costero/"],
  "tvperuTrujillo": ["TV Perú", "Desborde de quebrada San Ildefonso provoca quinto huaico en Trujillo (2017)", "https://www.tvperu.gob.pe/noticias/regionales/desborde-de-quebrada-san-ildefonso-provoca-quinto-huaico-en-trujillo"],
  "rppLima2017": ["RPP", "15 de marzo, el día en que Lima sufrió la devastación de los huaicos", "https://rpp.pe/lima/actualidad/15-de-marzo-el-dia-en-que-lima-sufrio-la-devastacion-de-los-huaicos-noticia-1044293"],
  "mindef2023": ["Mindef", "Ejecutivo declara Estado de Emergencia por 60 días en seis distritos de Lima por fuertes lluvias (marzo 2023)", "https://www.gob.pe/institucion/mindef/noticias/726211-ejecutivo-declara-estado-de-emergencia-por-60-dias-en-seis-distritos-de-lima-por-fuertes-lluvias"],
  "cdc2023": ["CDC Perú (Minsa)", "Alerta epidemiológica por epidemia de dengue en el país (13 de mayo de 2023)", "https://www.dge.gob.pe/portalnuevo/sin-categoria/cdc-peru-emite-alerta-epidemiologica-por-epidemia-de-dengue-en-el-pais/"],
}

EVENTOS = [
  {"id": "1983", "nombre": "1982-83", "fechas": "Noviembre de 1982 a junio de 1983", "nivel": "Extraordinario",
   "texto": "El Niño más letal del siglo XX en el Perú: lluvias extremas en el norte y sequía en el sur.",
   "cifras": [["Fallecidos", 512], ["Damnificados", 1330000], ["Daños", "US$ 3283 millones*"]],
   "nota": "*En dólares de 1998, según CAF.",
   "f": ["peruano83", "caf"]},
  {"id": "1998", "nombre": "1997-98", "fechas": "Diciembre de 1997 a junio de 1998", "nivel": "Extraordinario",
   "texto": "Las lluvias empezaron el 6 de diciembre de 1997 en Tumbes y Piura y se extendieron por la costa. Esta vez la sierra sur casi no tuvo sequía.",
   "cifras": [["Fallecidos", 340], ["Damnificados", "más de 545 000"], ["Daños", "US$ 3500 millones"]],
   "f": ["peruano83", "caf", "senamhiInv"]},
  {"id": "2017", "nombre": "2017", "fechas": "Fines de diciembre de 2016 al 31 de mayo de 2017", "nivel": "Niño Costero",
   "texto": "Un calentamiento brusco frente a la costa. El Gobierno declaró en emergencia 13 de los 24 departamentos y el Callao.",
   "cifras": [["Fallecidos", 138], ["Damnificados", 285453], ["Afectados", 1454051], ["Viviendas destruidas", 63802]],
   "f": ["indeci2017"]},
  {"id": "2023", "nombre": "2023", "fechas": "Enero a junio de 2023", "nivel": "Ciclón Yaku y Niño Costero",
   "texto": "El ciclón Yaku trajo lluvias intensas en marzo, y el calor y el agua estancada dispararon el dengue: más casos que en 2017, que había sido la peor epidemia de la historia.",
   "cifras": [["Fallecidos", 90], ["Damnificados", 121309], ["Afectados", 736801], ["Viviendas destruidas", 14701]],
   "nota": "Todas las emergencias de enero a junio de 2023 registradas por INDECI.",
   "f": ["indeci2023", "cdc2023", "senamhi54"]},
]

INUND = "Solo inundaciones registradas, base DesInventar"
SEM23 = "Todas las emergencias de enero a junio de 2023"

def i17(d, a, f=None, v=None):
    c = [["Damnificados", d], ["Afectados", a]]
    if f: c.append(["Fallecidos", f])
    if v is not None: c.append(["Viviendas destruidas", v])
    return c
def i23(d, a, f, v):
    c = [["Damnificados", d], ["Afectados", a]]
    if f: c.append(["Fallecidos", f])
    c.append(["Viviendas destruidas", v])
    return c

LUGARES = [
  {"id": "tumbes", "nombre": "Tumbes", "dep": "Tumbes", "ciudades": ["Tumbes"], "e": {
    "1983": {"t": "Tumbes y Piura quedaron incomunicados por tierra, mar y aire. El 5 de febrero de 1983 el agua arrastró los puestos de la Policía y de Aduanas en Aguas Verdes, y en la frontera se destruyeron 350 viviendas de quincha y barro.",
             "c": [["Fallecidos", 27], ["Viviendas destruidas", 528]], "n": INUND, "f": ["peruano83", "senamhiInv"]},
    "1998": {"t": "La crecida del río Tumbes dañó 4039 viviendas en la ciudad y la dejó aislada. En Aguas Verdes y Zarumilla el desborde afectó 3700 viviendas, y en Zorritos los torrentes de lodo dañaron 2390.",
             "c": [["Afectados", 41779]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "Pocos damnificados, pero más de 70 000 personas afectadas.", "c": i17(1327, 73757, None, 313), "f": ["indeci2017"]},
    "2023": {"t": "Tumbes estuvo entre los departamentos con más casos de dengue por habitante.", "c": i23(849, 19634, 0, 112), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
  {"id": "piura", "nombre": "Piura", "dep": "Piura", "ciudades": ["Piura", "Sullana", "Castilla", "Paita"], "e": {
    "1983": {"t": "Llovió desde fines de noviembre de 1982. El 30 de enero de 1983 el río Piura inundó buena parte de Piura y Castilla, y se expropiaron cuatro cuadras de la calle Lima para levantar una defensa. En Sullana, Defensa Civil declaró 1700 casas inhabitables tras los desbordes del Chira.",
             "c": [["Fallecidos", 20], ["Viviendas destruidas", 145]], "n": INUND, "f": ["peruano83", "senamhiInv"]},
    "1998": {"t": "Sullana tuvo el mayor número de viviendas destruidas, por las lluvias y las quebradas que cruzan la ciudad. En Piura el río no se desbordó en la ciudad, pero la lluvia superó los drenajes; aguas abajo inundó La Arena, Tambogrande y Curamori, donde se evacuó a 2300 personas. En Paita bajaron flujos de lodo de los cerros.",
             "c": [["Fallecidos", 14], ["Viviendas destruidas", 630]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "El 27 de marzo de 2017 el río Piura se desbordó: el agua llegó a la plaza de Armas, se cerraron cuatro de los cinco puentes y se inundaron Castilla y Catacaos. Fue el departamento con más damnificados del país.",
             "c": i17(89709, 375265, 18, 21412), "f": ["andinaPiura", "indeci2017"]},
    "2023": {"t": "El departamento con más personas afectadas del país en el primer semestre, con el ciclón Yaku en marzo. Al 13 de mayo ya sumaba 12 muertes por dengue.",
             "c": i23(29493, 300681, 14, 2443), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
  {"id": "lambayeque", "nombre": "Lambayeque", "dep": "Lambayeque", "ciudades": ["Chiclayo", "Lambayeque", "Ferreñafe"], "e": {
    "1983": {"t": "Las inundaciones destruyeron unas 3200 viviendas en el departamento.",
             "c": [["Viviendas destruidas", 3200], ["Afectados", 16400]], "n": INUND, "f": ["senamhiInv"]},
    "1998": {"t": "Entre el 10 y el 14 de febrero de 1998, lluvias torrenciales destruyeron muchas viviendas precarias en Chiclayo y colapsaron los drenes; CAF lo cuenta entre los cinco mayores desastres de esa temporada. Los desbordes de los ríos La Leche y Motupe fueron destruyendo pueblos como Íllimo, Pacora, Mochumí, Jayanca, Túcume y Mórrope.",
             "c": [["Fallecidos", 6], ["Viviendas destruidas", 775]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "Más de 44 000 damnificados y 10 000 viviendas destruidas.", "c": i17(44619, 138336, 9, 10051), "f": ["indeci2017"]},
    "2023": {"t": "Tuvo más damnificados y más viviendas destruidas que cualquier otro departamento en el primer semestre. Al 13 de mayo sumaba 11 muertes por dengue.",
             "c": i23(42962, 99907, 6, 6713), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
  {"id": "lalibertad", "nombre": "La Libertad", "dep": "La Libertad", "ciudades": ["Trujillo", "Chepén", "Pacasmayo"], "e": {
    "1983": {"t": "Hubo inundaciones, con menos daños registrados que en Tumbes y Piura.", "c": [["Fallecidos", 4]], "n": INUND, "f": ["senamhiInv"]},
    "1998": {"t": "El 10 de febrero de 1998 un huaico de la quebrada San Ildefonso colapsó el dren La Mochica. Al día siguiente se rompió la represa natural de Mampuesto e inundó Trujillo con agua de hasta 1,5 m: unas 400 viviendas se derrumbaron y más de 2000 tuvieron daños.",
             "c": [["Fallecidos", 7], ["Viviendas destruidas", 2849]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "El departamento con más personas afectadas. Se activaron 42 quebradas, algo nunca visto en la región, y Trujillo recibió siete huaicos de la quebrada San Ildefonso; el lodo llegó hasta el Centro Histórico.",
             "c": i17(79623, 386521, 24, 19151), "f": ["regionLL", "tvperuTrujillo", "indeci2017"]},
    "2023": {"t": "Más de 14 000 damnificados en el primer semestre.", "c": i23(14094, 61654, 0, 946), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "ancash", "nombre": "Áncash", "dep": "Áncash", "ciudades": ["Chimbote", "Huaraz", "Huarmey"], "e": {
    "1983": {"t": "Las inundaciones destruyeron más de mil viviendas.", "c": [["Fallecidos", 5], ["Viviendas destruidas", 1111]], "n": INUND, "f": ["senamhiInv"]},
    "1998": {"t": "El 10 de febrero de 1998 se inundó Pueblo Nuevo, en Chimbote, por la quebrada San Antonio y el desborde del río Lacramarca: más de 200 familias perdieron o vieron dañadas sus casas. Después hubo crecidas y huaicos en Nepeña, Casma, Santa y Huarmey.",
             "c": [["Fallecidos", 4], ["Viviendas destruidas", 56]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "El departamento con más fallecidos del país.", "c": i17(34313, 116848, 27, 5186), "f": ["indeci2017"]},
    "2023": {"t": "Doce fallecidos en el primer semestre.", "c": i23(7067, 38210, 12, 892), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "lima", "nombre": "Lima", "dep": "Lima", "ciudades": ["Lima", "Chosica", "Huachipa", "Punta Hermosa"], "e": {
    "1983": {"t": "Hubo inundaciones, con daños mucho menores que en el norte.", "c": [["Fallecidos", 3], ["Viviendas destruidas", 140]], "n": INUND, "f": ["senamhiInv"]},
    "1998": {"t": "Entre noviembre y abril cayó una llovizna persistente que nunca pasó de 3 mm al día, pero dañó decenas de miles de viviendas de estera y cartón en los cerros, sobre todo en San Juan de Lurigancho. El Rímac se desbordó en Chosica y Chaclacayo, y la quebrada Huaycoloro inundó cientos de viviendas.",
             "c": [["Afectados", 19453], ["Viviendas destruidas", 86]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "El 15 de marzo de 2017 se desbordaron el Rímac y la quebrada Huaycoloro: Carapongo, Huachipa y Cajamarquilla quedaron bajo el lodo. Ese mismo día un huaico bajó por la quebrada Río Seco, en Punta Hermosa.",
             "c": i17(18775, 40176, 16, 3850), "f": ["rppLima2017", "indeci2017"]},
    "2023": {"t": "Con el ciclón Yaku se activaron quebradas en el sur de Lima, y el 15 de marzo el Gobierno declaró en emergencia Ancón, Pucusana, Punta Hermosa, Punta Negra, San Bartolo y Santa María del Mar. Fue el departamento con más fallecidos del semestre.",
             "c": i23(7504, 29387, 19, 923), "n": SEM23, "f": ["mindef2023", "indeci2023"]}}},
  {"id": "ica", "nombre": "Ica", "dep": "Ica", "ciudades": ["Ica", "Chincha", "Nasca"], "e": {
    "1983": {"t": "Los registros de inundaciones muestran daños menores.", "c": [["Fallecidos", 2]], "n": INUND, "f": ["senamhiInv"]},
    "1998": {"t": "El 29 de enero de 1998, tres horas de lluvia torrencial desataron avalanchas de lodo y el desborde del río Ica, que cubrió más del 80 % de la ciudad. Unas 20 000 viviendas tuvieron daños y 4300 quedaron destruidas; el agua tardó más de un mes en salir porque la ciudad no tenía drenaje.",
             "c": [["Fallecidos", 4], ["Viviendas destruidas", 5960]], "n": INUND, "f": ["caf", "senamhiInv"]},
    "2017": {"t": "Más de 100 000 personas afectadas.", "c": i17(4611, 106703, None, 1149), "f": ["indeci2017"]},
    "2023": {"t": "Al 13 de mayo de 2023, Ica era el departamento con más muertes por dengue del país (19).", "c": i23(910, 18945, 1, 103), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
  {"id": "arequipa", "nombre": "Arequipa", "dep": "Arequipa", "ciudades": ["Arequipa", "Camaná", "Mollendo"], "e": {
    "1983": {"t": "Al revés que en el norte, faltó agua: el caudal del río Chili bajó a 8 m³/s, no alcanzaba para los agricultores y hubo cortes de electricidad en la ciudad. SENAMHI registra sequía en la sierra sur ese verano.",
             "c": [], "f": ["peruano83", "senamhi54"]},
    "1998": {"t": "A fines de enero de 1998 una avalancha hizo desaparecer la mitad del pueblo de Chocco, en la sierra de Arequipa: unas 50 casas.", "c": [], "f": ["caf"]},
    "2017": {"t": "Estuvo entre los departamentos con más fallecidos.", "c": i17(2110, 48914, 17, 451), "f": ["indeci2017"]},
    "2023": {"t": "Daños menores que en el norte.", "c": i23(607, 12955, 3, 43), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "tacna", "nombre": "Tacna y Moquegua", "dep": "Tacna", "ciudades": ["Tacna", "Moquegua"], "e": {
    "1983": {"t": "Sequía: los ríos Caplina y Uchusuma se secaron y se pidió declarar en emergencia la región.", "c": [], "f": ["peruano83", "senamhi54"]},
    "2023": {"t": "Daños menores (cifras de Tacna).", "c": i23(458, 6513, 0, 6), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "cajamarca", "nombre": "Cajamarca", "dep": "Cajamarca", "ciudades": ["Cajamarca", "Jaén"], "e": {
    "1998": {"t": "Inundaciones con daños menores que en la costa.", "c": [["Fallecidos", 2], ["Viviendas destruidas", 15]], "n": INUND, "f": ["senamhiInv"]},
    "2017": {"t": "Ocho fallecidos.", "c": i17(1655, 11468, 8), "f": ["indeci2017"]},
    "2023": {"t": "Más de 3000 damnificados.", "c": i23(3153, 15611, 3, 591), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "junin", "nombre": "Junín", "dep": "Junín", "ciudades": ["Huancayo"], "e": {
    "2017": {"t": "Daños menores que en la costa.", "c": i17(1153, 897, 3), "f": ["indeci2017"]},
    "2023": {"t": "Daños menores que en la costa.", "c": i23(386, 2952, 0, 48), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "ayacucho", "nombre": "Ayacucho", "dep": "Ayacucho", "ciudades": ["Ayacucho"], "e": {
    "1983": {"t": "SENAMHI registra sequía en la sierra sur ese verano, incluida Ayacucho.", "c": [], "f": ["senamhi54"]},
    "2017": {"t": "Nueve fallecidos.", "c": i17(1264, 6890, 9), "f": ["indeci2017"]},
    "2023": {"t": "Más de 3000 damnificados.", "c": i23(3427, 14171, 3, 461), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "cusco", "nombre": "Cusco", "dep": "Cusco", "ciudades": ["Cusco", "Santa Teresa"], "e": {
    "1983": {"t": "SENAMHI registra sequía en la sierra sur ese verano, incluido el Cusco.", "c": [], "f": ["senamhi54"]},
    "1998": {"t": "Dos avalanchas de lodo, con un mes de diferencia, arrasaron más de 300 viviendas en Santa Teresa, en la selva del Cusco.", "c": [], "f": ["caf"]},
    "2023": {"t": "Casi 30 000 personas afectadas.", "c": i23(511, 29442, 6, 55), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "puno", "nombre": "Puno", "dep": "Puno", "ciudades": ["Puno", "Juliaca"], "e": {
    "1983": {"t": "Sequía en el altiplano: las pérdidas en el agro y la ganadería pasaron los diez millones de soles de la época, con riesgo de que faltara carne y tubérculos en los mercados del país.", "c": [], "f": ["peruano83", "senamhi54"]},
    "1998": {"t": "No se repitió la sequía de 1983: solo hubo ligeras faltas de lluvia en algunas zonas del Altiplano.", "c": [], "f": ["caf"]},
    "2023": {"t": "Daños menores.", "c": i23(68, 1421, 1, 7), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "loreto", "nombre": "Loreto", "dep": "Loreto", "ciudades": ["Iquitos"], "e": {
    "2017": {"t": "Más de 117 000 personas afectadas.", "c": i17(67, 117506, 1), "f": ["indeci2017"]},
    "2023": {"t": "Daños menores.", "c": i23(605, 12187, 2, 97), "n": SEM23, "f": ["indeci2023"]}}},
  {"id": "sanmartin", "nombre": "San Martín", "dep": "San Martín", "ciudades": ["Tarapoto", "Moyobamba"], "e": {
    "2023": {"t": "Ocho muertes por dengue al 13 de mayo de 2023.", "c": i23(2097, 9661, 0, 72), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
  {"id": "ucayali", "nombre": "Ucayali", "dep": "Ucayali", "ciudades": ["Pucallpa"], "e": {
    "2023": {"t": "Entre los departamentos con más casos de dengue por habitante, con 9 muertes al 13 de mayo de 2023.", "c": i23(1552, 8309, 5, 211), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
  {"id": "madrededios", "nombre": "Madre de Dios", "dep": "Madre de Dios", "ciudades": ["Puerto Maldonado"], "e": {
    "2023": {"t": "Entre los departamentos con más casos de dengue por habitante.", "c": i23(276, 427, 1, 84), "n": SEM23, "f": ["indeci2023", "cdc2023"]}}},
]

# Fotos con licencia libre (Wikimedia Commons). Solo donde se puede confirmar lugar y fecha.
MD = "Ministerio de Defensa del Perú"
FOTOS = {
  ("tumbes", "2023"): {"src": "/fotos/antes/tumbes-2023.jpg", "alt": "Calle inundada en Tumbes con mototaxis y agua hasta las ruedas",
    "cap": "Tumbes, 10 de marzo de 2023", "autor": MD + " (foto: Rolly Reyna)", "lic": "CC BY 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:MINISTRO_DE_DEFENSA_REALIZA_VISITA_DE_INSPECCI%C3%93N_A_ZONAS_AFECTADAS_POR_LLUVIAS_INTENSAS_EN_TUMBES_(52738280667).jpg"},
  ("piura", "1998"): {"src": "/fotos/antes/piura-1998-puente-bolognesi.jpg", "alt": "El antiguo puente Bolognesi de Piura, partido por la crecida del río",
    "cap": "Piura, 1998: el puente Bolognesi, destruido por la crecida", "autor": "Alfredo Bianco", "lic": "Dominio público",
    "url": "https://commons.wikimedia.org/wiki/File:Puente_Bolognesi_destruido.JPG"},
  ("piura", "2017"): {"src": "/fotos/castilla-2017-viviendas.jpg", "alt": "Viviendas inundadas en el distrito de Castilla, Piura",
    "cap": "Castilla, Piura, 22 de marzo de 2017", "autor": MD, "lic": "CC BY 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:ALISTAN_SEIS_REFUGIOS_EN_PIURA_PARA_ALBERGAR_A_DAMNIFICADOS_(33481846911).jpg"},
  ("piura", "2023"): {"src": "/fotos/antes/piura-2023-sechura.jpg", "alt": "Carretera Panamericana Norte rodeada por el desierto de Sechura inundado",
    "cap": "Desierto de Sechura inundado, 26 de marzo de 2023", "autor": MD + " (foto: Rolly Reyna)", "lic": "CC BY 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:MINISTRO_DE_DEFENSA_LLEV%C3%93_AYUDA_HUMANITARIA_A_PIURA_Y_COORDIN%C3%93_ACCIONES_PARA_ENFRENTAR_EFECTOS_DEL_FEN%C3%93MENO_DEL_NI%C3%91O_COSTERO.jpg"},
  ("lalibertad", "2017"): {"src": "/fotos/antes/lalibertad-2017-rio-chicama.jpg", "alt": "Vista aérea del río Chicama crecido cerca de Ascope",
    "cap": "Río Chicama crecido cerca de Ascope, 16 de marzo de 2017", "autor": MD, "lic": "CC BY 2.0",
    "url": "https://commons.wikimedia.org/wiki/File:PRESIDENTE_DEL_CONSEJO_DE_MINISTROS_FERNANDO_ZAVALA_SOBREVOL%C3%93_ZONAS_AFECTADAS_POR_LLUVIAS_EN_LA_LIBERTAD_(33337726122).jpg"},
  ("lima", "2023"): {"src": "/fotos/antes/lima-2023-chaclacayo.jpg", "alt": "Interior de una casa con lodo tras el paso del ciclón Yaku en Chaclacayo",
    "cap": "Urbanización California, Chaclacayo, 20 de marzo de 2023", "autor": "MapacheVioleta", "lic": "CC0",
    "url": "https://commons.wikimedia.org/wiki/File:Casa_de_la_Urbanizaci%C3%B3n_California,_Chaclacayo,_afectada_por_el_paso_del_cicl%C3%B3n_Yaku._Marzo_de_2023.jpg"},
}
for l in LUGARES:
    for k, e in l["e"].items():
        if (l["id"], k) in FOTOS: e["img"] = FOTOS[(l["id"], k)]

# ciudad del pronóstico → lugar
CIUDAD = {"Tumbes": "tumbes", "Piura": "piura", "Chiclayo": "lambayeque", "Trujillo": "lalibertad", "Chimbote": "ancash", "Huaraz": "ancash",
          "Lima": "lima", "Ica": "ica", "Arequipa": "arequipa", "Tacna": "tacna", "Cajamarca": "cajamarca", "Huancayo": "junin",
          "Ayacucho": "ayacucho", "Cusco": "cusco", "Puno": "puno", "Iquitos": "loreto", "Tarapoto": "sanmartin", "Pucallpa": "ucayali",
          "Puerto Maldonado": "madrededios"}

ids = {l["id"] for l in LUGARES}
assert set(CIUDAD.values()) <= ids
for l in LUGARES:
    for k, e in l["e"].items():
        assert k in ("1983", "1998", "2017", "2023") and all(f in FUENTES for f in e["f"]), (l["id"], k)
json.dump({"revisado": "2026-10-22", "fuentes": FUENTES, "eventos": EVENTOS, "lugares": LUGARES, "ciudad": CIUDAD},
          open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("ok", len(LUGARES), "lugares")
