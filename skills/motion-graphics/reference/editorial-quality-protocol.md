# Protocolo editorial de estilo, evidencia y calidad

Esta capa mejora el método de producción sin sustituir HyperFrames. HyperFrames
continúa siendo el runtime, el timeline maestro, el contrato de pistas y la
fuente de la composición final. Las referencias externas aportan prácticas;
nunca imponen su runtime, su estética ni un segundo timeline sobre los mismos
elementos.

## Orden de decisión

1. El brief y las restricciones expresas del usuario.
2. El contrato de HyperFrames: subcomposiciones, pistas, determinismo, búsqueda
   temporal, seguridad de zona y assets locales.
3. La gramática editorial educativa compartida.
4. `editorial/quality/STYLE.md`: la identidad específica de este proyecto.
5. Técnicas opcionales documentadas en este protocolo.

No uses una referencia como un estilo de fábrica. Extraé una regla comprobable
y adaptala al tema, público y formato del proyecto.

## Artefactos obligatorios antes de producir

Instalá el kit y creá `editorial/quality/` desde sus plantillas. Para un
proyecto educativo, esa carpeta contiene:

- `STYLE.md`: mundo, paleta semántica, tipografía, textura, regla de cámara,
  transiciones y *signature features* que deben aparecer en beats concretos.
- `FACTCHECK.md`: afirmación, fuente primaria, fecha de consulta, veredicto y
  corrección. Si no hay hechos externos, declaralo explícitamente.
- `CREDITS.md`: asset local, fuente, licencia, uso y si es ilustrativo o real.
- `EVALUACION-CALIDAD.md`: evidencia, fallos, correcciones, reservas y trabajo
  pendiente; nunca una auto-certificación vacía.
- `quality-plan.json`: el contrato de calidad validable. Ejecutá
  `node editorial/quality/validate-quality-plan.mjs editorial/quality/quality-plan.json`.
- `coverage-matrix.json`: cruce de requisito, escena, estado y evidencia. Cada
  requisito del change-contract debe aparecer al menos una vez y ninguna escena
  modificada puede quedar fuera.
- `temporal-audit.json`: muestreos de establecimiento, transformación, payoff y
  handoff por escena, con intervalos muertos y problemas observados.
- `change-contract.json`, cuando hay plan del usuario o varios cambios: conserva
  los requisitos, objetivos, resultados observables, verificación y evidencia.
  Este contrato controla el alcance; el plan de calidad no puede ampliarlo.
- `review-plan.json`, en cambios acotados o producción colaborativa: declara
  dimensiones, roles independientes, llamadas reales, dictámenes y juez final.
  Validalo antes y después con `node
  editorial/quality/validate-review-plan.mjs
  editorial/quality/review-plan.json`.

Cada beat declara qué compra: `El espectador entiende/cree ___`; qué prueba la
idea sin depender del caption; y cómo entrega un objeto, vector, escala o
pregunta al beat siguiente. La visual demuestra primero; el texto confirma.

## Gates de producción

No avances de fase si el gate correspondiente falla. En modo rápido se pueden
aprobar internamente; en modo dirigido se muestran al usuario como artefactos
pequeños antes de gastar un render largo.

1. **Q0 · Verdad y procedencia.** Facts y assets tienen su ledger. No presentes
   datos, capturas, terminales o UI ilustrativos como evidencia real.
2. **Q1 · Piloto/look.** Antes del build total, construí 1–2 escenas reales,
   incluida la de mayor riesgo, y muestreá como mínimo establecimiento,
   transformación y payoff. un revisor visual independiente, cuando esté disponible y autorizado, verifica *signature
   features*, protagonista, jerarquía, legibilidad, paleta, textura y lenguaje
   de motion. Sin evidencia o sin `APROBADO`, no se habilita el build completo.
   La aprobación de la estética por el usuario y el dictamen técnico/didáctico
   son decisiones distintas: conserva defectos CORREGIR y revísalos antes del
   build total. Verifica en el piloto que entrada, transformación y resultado
   de los mecanismos se comprenden sin depender solo de títulos o captions.
   Una referencia se mide —paleta, línea, textura, ritmo y corte— y se compara
   lado a lado; no se copia.
3. **Q2 · Historia.** El storyboard incluye beats, creencia adquirida, prueba
   visual, objeto de handoff, transición y lectura de captions. Cada escena
   sigue construir → demostrar → resolver.
4. **Q3 · Beat difícil.** Construí, verificá y corregí primero el momento de
   mayor riesgo visual y su handoff como parte del piloto. Si no se entiende a
   velocidad, corregí la idea o el encuadre antes de completar la pieza.
5. **Q4 · Render, layout y tiempo.** Ejecutá `hyperframes check`, validá los
   contratos, la matriz de cobertura y la auditoría temporal, y toma snapshots
   en establecimiento, transformación, payoff, transiciones y llegadas de
   cámara. Corrige clipping, texto pequeño, solapes, líneas sobre texto, fuentes
   de fallback, banding, jitter, detalles finos ilegibles y pausas sin cambio
   semántico que excedan lo declarado.
6. **Q5 · Evaluación honesta.** Documentá números y evidencia, clasificá falsos
   positivos en vez de silenciarlos, y nombra la debilidad principal pendiente.

Antes de declarar Q5 aprobado, el juez final independiente debe emitir
`APROBADO` para cada requisito del contrato de cambio y todos los revisores
requeridos deben aprobar con evidencia. Si solo cambiaron documentos o
herramientas auxiliares y la composición pedida sigue igual, el resultado es
`CORREGIR`.

## Leyes de motion adaptadas

- Los cortes deben ocurrir por una relación: movimiento, vector, objeto o
  cambio de escala; un fade entre escenas no es la salida por defecto.
- Las entradas aterrizan: recorren más al principio y desaceleran. Las salidas
  aceleran y dejan el plano. El overshoot es excepcional y expresa material o
  emoción, no un preset automático.
- No hagas que los elementos nazcan de escala cero por costumbre. Preferí
  máscara, desplazamiento, revelado, foco o llegada desde una escala expresiva.
- Un plano quieto necesita intención de lectura. Fuera de esa pausa, el mundo
  conserva una señal viva y semántica: progreso, respiración, luz, cursor,
  flujo o cámara.
- Hay un foco principal por frame y un sistema coherente de tipo, movimiento,
  textura, blur y color. Los corchetes, contadores y labels solo existen si
  representan algo del relato: nunca como chrome decorativo de interfaz.

## Router de referencias

### Style matching procedural (`animate`)

Elegilo cuando el brief trae stills, video, web o una estética concreta. Medí
la referencia y escribí en `STYLE.md` sus reglas utilizables; generá 1–2 frames
de comparación; obtené aprobación si el usuario dirige el arte. Un estilo es
un paquete de reglas, paleta, hábitos de motion y checklist, no una apariencia
pegada sobre cualquier historia. Si hay varios formatos, diseñá un layout por
formato: no recortes automáticamente.

### Dirección y QA (`motionmaxxing`)

Elegilo para producto, marca, UI, kinetic type o cuando el resultado corre
riesgo de parecer una slide. Aplicá el test de identidad: sin logo ni caption,
el mundo aún debe explicar este producto o concepto y no uno intercambiable.
Usá las leyes de motion y Q1–Q5; no copies prohibiciones literalmente cuando
una primitiva educativa sí tenga función semántica. Audio, música y beat-map
son opcionales y solo se activan si el brief los pide.

### Matemática, ciencia o 3D (`ManimGX`)

Consideralo solo para fórmulas, gráficas, geometría, sistemas espaciales,
simulación o cámara 3D donde una escena programada aporta precisión real.
ManimGX no reemplaza el proyecto HyperFrames: guardá `scene.py`, inspeccionalo
con `manimgx inspect`, renderealo a un asset local y usalo como un clip cerrado
en la pista de gráficos. Nunca hagas que ManimGX y GSAP controlen los mismos
objetos ni instales dependencias sin necesidad explícita. Para HTML, imitá su
disciplina: objetos con identidad estable, poses nombradas y snapshots de cada
frontera semántica.

## Entrega

Entregá la composición editable, los assets locales, los planes de escena, la
carpeta de calidad y la evidencia de render. Describe qué se verificó; no digas
que algo “está perfecto” sin mostrar la evidencia correspondiente.
