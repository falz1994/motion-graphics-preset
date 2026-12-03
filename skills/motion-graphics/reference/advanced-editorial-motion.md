# Estándar de motion editorial avanzado

Aplica por defecto a todo explicador educativo. Es una gramática de calidad
editorial —clara, cinematográfica y basada en evidencia—, no una copia de la
identidad de una marca, canal o creador concreto. El brief o `frame.md` puede
definir la identidad del proyecto; esta guía fija cómo se convierte en video.

## 1. Antes de construir: tesis visual

Antes de escribir HTML, el brief y el storyboard deben poder responder:

- **¿Qué mundo explica el tema?** Un sistema espacial o una metáfora operativa
  verificable: flujo, riel, campo, mapa, máquina, línea de producción,
  arquitectura, capas, red, cronología o superficie de medición. No inventes
  una metáfora si el dato se explica mejor con un gráfico directo.
- **¿Qué tres a cinco primitivas se repiten y qué significan?** Por ejemplo,
  riel = tiempo, pictograma = unidad, corchete = capacidad, trazo = relación,
  rojo = excepción. Su significado no cambia entre escenas.
- **¿Qué cambia físicamente?** Cada beat debe tener un verbo observable:
  llegar, agrupar, separar, bloquear, comparar, medir, revelar, desbordar,
  asignar o corregir. El texto nombra la idea; la gráfica demuestra el cambio.
- **¿Por qué se mueve la cámara?** Debe revelar una causa, una escala, una
  consecuencia o la relación entre dos objetos. Si no hay respuesta, el plano
  queda quieto.

Escribí estas decisiones en `frame.md`/`design.md` y en el storyboard antes
de producir. Paleta, tipografía, textura, esquinas y densidad pertenecen al
proyecto: nunca se copian ciegamente de otro tema.

Materializá estas decisiones con la biblioteca instalada en el proyecto:
copiá `editorial/scene-plan.example.json`, completá un contrato por secuencia y
ejecutá `node editorial/validate-scene-plan.mjs <plan.json>`. No empieces la
composición si faltan protagonista, verbo, payoff, significado de primitivas o
razón narrativa de las poses de cámara.

## 2. La escena es un plano, no una diapositiva

Cada escena tiene un único sujeto visual protagonista y uno o dos apoyos que
dirigen la mirada. Construí al menos tres capas con propósito: mundo o
tratamiento de fondo, sujeto/diagrama de medio plano, y acentos de lectura
(reglas, etiquetas, conectores o marcas). No llenes la pantalla con UI.

La coreografía sigue: **construir → demostrar → resolver**. La construcción
presenta el mecanismo, la demostración transforma la relación mientras la
idea se dice, y la resolución deja una conclusión visual lista para el corte o
el siguiente plano. No hagas que todo entre en el primer cuarto y después
permanezca congelado.

Los paneles, tarjetas y chips son permitidos solo cuando representan un objeto
real del relato —un documento, turno, fórmula, resultado, dispositivo o
registro—. No apiles tarjetas iguales, dashboards ficticios ni layouts de
presentación. Si al quitar los bordes la idea sigue siendo la misma, el panel
probablemente sobra.

## 3. Cámara y continuidad

- Si la historia es espacial, montá una sola `.world`/escena y mové la cámara
  dentro de ella; la retícula, los rieles y los objetos pertenecen a ese mundo.
- Usá paneo, acercamiento, retroceso, seguimiento o revelado de escala con
  destino concreto. Alterná movimiento con planos quietos deliberados: no hay
  zoom ambiental automático ni cámara flotante en todas las escenas.
- El encuadre debe llevar la mirada de un ancla a otra; evitá contenido
  centrado y flotante como una página web. Respetá zonas seguras en cada pose
  de cámara, no solo al inicio.
- Entre escenas, elegí solo 2–3 familias de transición que tengan significado:
  corte para contraste, match/handoff para continuidad, o desplazamiento/whip
  cuando el mismo vector conecta ambos planos. Nunca una transición como
  maquillaje.
- Para calcular encuadres usá cajas autorales y `HFEditorialKit.camera.fit`;
  no dependas de medidas variables tomadas durante el render. Para recorridos
  por estaciones, consultá primero `editorial/registry-routing.json` y el
  catálogo vivo antes de construir una cámara equivalente desde cero.

## 4. Unidades, iconos y medios

Cuando el relato cuenta personas, objetos, puestos o lugares, cada unidad se
representa con un pictograma local, monocromo y semántico; no con una celda
anónima, emoji del sistema, fotografía IA ni icono de interfaz sin contexto.
Ejemplos: persona para conteo humano, persona caminando para llegada, escudo
para puesto cubierto, cama para habitación. El mismo rol conserva su símbolo.

- Preferí SVG locales de una familia coherente, con licencia registrada en un
  manifiesto. Para un nuevo set, las fuentes abiertas se verifican antes de
  descargar; no dependas de red en el render.
- Evitá emojis de sistema: sus colores y su forma cambian por plataforma y
  rompen la dirección de arte. Preferí `currentColor` en SVG para que el
  proyecto controle su color semántico.
- Una unidad inactiva se lee por opacidad, posición, máscara o relación con el
  riel; no cambies arbitrariamente su forma ni uses rojo fuera de una alerta.
- Si un pictograma necesita vida, animá una parte interna para expresar una
  acción (caminar, barrer, mirar, procesar). Usá micro-movimiento solo cuando
  añade significado. Preservá el `transform` base con un wrapper interno o la
  coordenada de reposo; no destruyas un `translate(...)` al tweenear `y`.
- No uses imágenes estáticas generadas por IA como visual dominante. Una foto,
  captura o material real debe recibir tratamiento de plano (recorte, capas,
  parallax, máscara o movimiento) y no sustituye el diagrama protagonista.

## 5. Tipografía, datos y movimiento

- La tipografía cinética es parte del argumento: frases cortas, jerarquía
  grande, revelada cuando cambia el elemento que nombra. No repitas el mismo
  fade-up, ease, dirección ni duración en todas las entradas.
- Los números siempre tienen unidad, fuente/supuesto cuando corresponda y una
  representación geométrica asociada. Un contador, barra, riel o agrupación
  debe confirmar el número, no duplicarlo por decoración.
- Conectores, subrayados y líneas solo existen si nombran inicio, destino y
  función: enrutar, comparar, medir, revelar o validar. Las líneas sin trabajo
  se eliminan.
- Elegí un gesto principal y sumá apoyos solo cuando aclaren la idea:
  dibujar un trayecto, llegada escalonada, máscara que revela, grupo que se
  parte, contador que termina en el cue, o cámara que encuentra el resultado.
  Las entradas salen rápido y asientan; las salidas son más breves. Conservá
  una pausa legible después del payoff.
- Usá transform aliases de GSAP (`x`, `y`, `scale`, `rotation`) y wrappers para
  evitar tweens de transform conflictivos. Toda animación vive en el timeline
  pausado, determinista y seek-safe de HyperFrames.
- Las primitivas del kit (`grid`, `rail`, `bracket`, `connector`, `units`) son
  un vocabulario geométrico, no una estética prefabricada. Sus variables CSS
  se conectan con `frame.md`/`design.md`; no aceptes sus defaults como decisión
  de dirección de arte.

## 6. Control de calidad editorial

Antes de aceptar un video, el hijo produce evidencia y el orquestador verifica:

1. Un contact sheet por escena o por bloque, incluyendo establecimiento,
   transformación y payoff; para un viaje de cámara, muestreá además cada
   llegada importante.
2. A tamaño de entrega: jerarquía, contraste, zona segura, legibilidad en tres
   segundos y ausencia de solapes, cortes accidentales o detalles demasiado
   finos para compresión.
3. Narrativa visual: se entiende la relación sin voz, el movimiento demuestra
   el verbo del guion y no hay tarjetas repetidas, emojis, stock/IA estática ni
   zonas muertas.
4. Coherencia: paleta, familia de pictogramas, escala, textura, reglas de color
   y las 2–3 transiciones se mantienen a lo largo de la pieza.

Si uno de esos puntos falla, el defecto se corrige por archivo y tiempo
concreto. “Hazlo más bonito” no es una instrucción de corrección válida.
