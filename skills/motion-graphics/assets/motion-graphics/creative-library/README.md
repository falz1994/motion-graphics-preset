# HyperFrames Editorial Composition Kit

Biblioteca portable para explicadores educativos con motion editorial. No
impone una paleta, un tema ni escenas prefabricadas: convierte cada escena en
un contrato semántico y aporta primitivas deterministas para construirla.

## Qué resuelve

- obliga a declarar un protagonista, un verbo visual y un payoff;
- fija la coreografía `build -> demonstrate -> resolve`;
- calcula encuadres de cámara reproducibles a partir de cajas autorales;
- crea retículas, rieles, corchetes, conectores y unidades SVG semánticas;
- registra la procedencia y licencia de pictogramas locales;
- deriva a componentes existentes del registro de HyperFrames antes de
  reconstruir gráficos, transiciones o tratamientos comunes.
- instala un protocolo de calidad con style profile, fact-check, créditos,
  beat contracts, gates y evaluación de evidencia.
- instala un contrato de cambio validable para que planes explícitos se
  ejecuten requisito por requisito y terminen con un veredicto comprobable.
- instala un plan de revisión que exige llamadas independientes para guion,
  visuales, técnica y juicio final según las dimensiones modificadas.
- instala una matriz de cobertura requisito×escena y una auditoría temporal que
  detecta escenas vacías, sujetos ausentes, solapes, violaciones de safe zone y
  pausas sin cambio semántico.

No reemplaza `hyperframes-core`, `hyperframes-animation` ni los workflows de
video. Es una capa de producción que se instala dentro de cada proyecto.

## Instalación en un proyecto

Desde el preset instalado:

```bash
bash <ruta-a-la-skill>/assets/motion-graphics/install-creative-library.sh /ruta/al/proyecto
```

El instalador no modifica `index.html` ni sobreescribe archivos distintos. Si
una copia instalada fue editada, se detiene; `--force` permite reemplazar solo
los archivos pertenecientes al kit.

Después se cargan los recursos desde la composición principal:

```html
<link rel="stylesheet" href="./assets/hf-editorial-kit/editorial-kit.css">
<script src="./assets/hf-editorial-kit/editorial-kit.js"></script>
```

La API queda disponible como `window.HFEditorialKit`.

## Flujo obligatorio

1. Si el usuario proporciona un plan o pide varios cambios, copiar
   `editorial/quality/change-contract.example.json` a `change-contract.json`,
   conservar cada requisito y validar:

   ```bash
   node editorial/quality/validate-change-contract.mjs editorial/quality/change-contract.json
   ```

2. Resolver dinámicamente el proyecto visual: guardar en `targetResolution` la
   carpeta elegida relativa al workspace, sus señales (`hyperframes.json`,
   `compositions/`, etc.), el motivo, rutas que deben cambiar y la línea base
   previa. Si hay varios candidatos plausibles, pedir la elección.
3. Después de editar y antes del juicio, verificar que el diff pertenece a esa
   composición —no a un dashboard, datos o documentación auxiliar:

   ```bash
   node editorial/quality/verify-change-target.mjs editorial/quality/change-contract.json \
     --workspace <workspace-resuelto> --write editorial/quality/target-verification.json
   ```

4. Copiar `editorial/scene-plan.example.json` a un plan por escena o secuencia.
5. Para un guion explicativo de varias escenas, copiar
   `editorial/narrative-map.example.json` a `narrative-map.json`. Es un mapa
   agnóstico al tema: declara qué sabe el público, cuándo se define cada término,
   qué sujeto se mantiene explícito y qué puente une cada escena. Validar:

   ```bash
   node editorial/validate-narrative-map.mjs editorial/narrative-map.json
   ```

   Al final, hacer un *cold read*: leer narración/captions en orden, sin
   visuales, y marcarlo aprobado solo si no hay referentes, causas o términos
   que dependan de contexto ausente.
6. Sustituir los valores de ejemplo por decisiones reales del brief.
7. Validar antes de escribir la composición:

   ```bash
   node editorial/validate-scene-plan.mjs editorial/scene-plan.json
   ```

8. Consultar `editorial/registry-routing.json`; si existe un componente apto,
   buscarlo de nuevo con `hyperframes catalog` e instalarlo con
   `hyperframes add`.
9. Usar el kit solo para la geometría editorial propia del proyecto.
10. Ejecutar `hyperframes check` y revisar snapshots/contact sheets en los tres
   beats y en cada llegada de cámara.
11. Crear `editorial/quality/quality-plan.json` desde el ejemplo. Construir
    primero el piloto declarado (1–2 escenas, incluido el beat difícil) y no
    avanzar al build total hasta que la revisión definida emita `APROBADO`. Validar:

   ```bash
   node editorial/quality/validate-quality-plan.mjs editorial/quality/quality-plan.json
   ```

12. Para un cambio acotado o producción, crear
    `editorial/quality/review-plan.json` desde el ejemplo, declarar las
    dimensiones y el alcance acumulado. Sincronizar primero los contratos del
    kit y validar antes de cualquier escritura:

   ```bash
   bash <ruta-a-la-skill>/assets/motion-graphics/install-creative-library.sh \
     --force --contracts-only /ruta/al/proyecto
   node editorial/quality/validate-review-plan.mjs \
     editorial/quality/review-plan.json --stage pre-edit
   ```

    Al terminar, registrar identificadores de llamada únicos, dictámenes y
    evidencia; cambiar a `phase: completed` y ejecutar el cierre. No se puede
    declarar éxito si este comando falla:

   ```bash
   node editorial/quality/validate-review-plan.mjs \
     editorial/quality/review-plan.json --stage close --require-approved
   ```
13. Para producción multi-escena, crear y validar cobertura y tiempo:

   ```bash
   node editorial/quality/validate-coverage-matrix.mjs \
     editorial/quality/coverage-matrix.json editorial/quality/change-contract.json
   node editorial/quality/validate-temporal-audit.mjs \
     editorial/quality/temporal-audit.json
   ```

14. Completar `STYLE.md`, `FACTCHECK.md`, `CREDITS.md` y
   `EVALUACION-CALIDAD.md` a partir de las plantillas instaladas. El protocolo
   indica cuándo usar prácticas de matching de referencias, QA de motion o una
   subescena ManimGX sin que ninguna sustituya el timeline maestro.
15. Actualizar cada requisito del contrato con evidencia y emitir `approved`,
    `correct` o `blocked`. Un contrato `approved` no valida si falta evidencia.

## API breve

```js
const HF = window.HFEditorialKit;

const pose = HF.camera.fit(
  { x: 1240, y: 180, width: 620, height: 880 },
  { width: 1080, height: 1920 },
  { padding: 120, maxScale: 1.7 }
);

world.insertAdjacentHTML('beforeend', HF.svg.grid({
  width: 2600,
  height: 1920,
  step: 80,
  majorEvery: 5
}));

world.insertAdjacentHTML('beforeend', HF.svg.units({
  count: 24,
  columns: 6,
  symbol: '#icon-person',
  x: 220,
  y: 360,
  size: 42,
  gap: 18,
  className: 'population-unit'
}));

HF.motion.phaseLabels(tl, { build: 0, demonstrate: 2.2, resolve: 5.4 });
HF.motion.drawPaths(tl, '.relationship-path', 2.2, { duration: 0.8 });
HF.motion.camera(tl, '.world', [
  { at: 0, x: 0, y: 0, scale: 1, duration: 0 },
  { at: 2.2, ...pose, duration: 1.1, ease: 'power3.inOut' }
]);
HF.motion.register('main', tl);
```

Las funciones no crean un segundo timeline ni consultan red, reloj o números
aleatorios. Los colores provienen de variables CSS del proyecto.
