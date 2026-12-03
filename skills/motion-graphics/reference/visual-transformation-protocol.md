# Modo de transformación visual

El modo predeterminado es `preserve`: corrige contenido, layout o motion sin
redefinir el lenguaje visual. Activa `transform` solo cuando el usuario pide
reimaginar, reconstruir, overhaul total, una transformación visual agresiva o
un cambio equivalente del sistema completo. Una animación puntual o “más
movimiento” no basta. Si una edición es ambigua y elegir el modo cambiaría mucho
el coste o alcance, pregunta antes de escribir.

## Preflight y dirección

1. Congela texto, hechos, captions y timings que el pedido no autorice cambiar.
2. Captura baseline representativo y crea
   `editorial/VISUAL-TRANSFORM-SPEC.md` y
   `editorial/quality/transform-map.json` desde su ejemplo. Valida el mapa antes
   de editar composición con
   `node editorial/quality/validate-transform-map.mjs editorial/quality/transform-map.json --stage plan`.
3. Llama a `hf_art_director` con las skills `/hyperframes`,
   `/hyperframes-creative`, `/hyperframes-animation` y
   `/hyperframes-keyframes`; para efectos nombrados exige búsqueda previa en
   `/hyperframes-registry`. Antes del piloto registra cada consulta en
   `editorial/quality/registry-evidence.json`:
   ```json
   {"queries":[{"query":"camera dolly","decision":"used","evidence":"resultado del catalog"}]}
   ```
   `decision` es `used`, `rejected` o `not-found`; la evidencia debe nombrar
   el resultado o el motivo del descarte.
4. Autoriza al director solamente la especificación, foundation CSS/JS o
   componentes compartidos declarados y 1–2 escenas piloto. El director define
   sistema espacial, jerarquía, metáforas, cámara y vocabulario de motion.

No impongas cantidades de movimientos. Cada gesto debe revelar, reenmarcar,
jerarquizar, conectar o enfatizar; el movimiento ornamental se elimina.

## Gate de piloto

un revisor visual independiente, cuando esté disponible y autorizado, compara baseline y piloto en establecimiento,
transformación y payoff. Solo `APROBADO` habilita el fan-out. Una versión que
solo cambia color, sombras, easing o densidad sigue siendo `CORREGIR` si el
pedido fue agresivo. Exige diferencia observable en composición espacial,
profundidad, escala, jerarquía, cámara motivada y continuidad; conserva
legibilidad, safe zones y comprensión sin audio.
Antes de abrir una oleada ejecuta el mismo validador con `--stage fanout`.

## Fan-out controlado

- Distribuye oleadas de hasta cuatro escenas con `hf_scene_transformer`.
- Cada hijo posee una escena y archivos exclusivos. Ningún transformador toca
  foundation, timeline compartido ni archivos de otra escena.
- Cada prompt incluye pedido literal, spec aprobada, entrada del transform-map,
  archivos permitidos, invariantes y snapshots exigidos.
- Si falta una capacidad compartida, el transformador se detiene; el director
  la corrige y el piloto se vuelve a revisar antes de continuar.
- Limita a dos rondas de corrección. Después informa el bloqueo o la decisión
  que requiere el usuario.

## Cierre

Valida transform-map, contratos, check, cobertura temporal y snapshots. El juez
final requiere piloto aprobado, propietarios sin conflictos, evidencia
antes/después y delta visual real. La transformación no está terminada si solo
cambiaron documentos, tooling o estilos superficiales. El cierre exige
`validate-transform-map.mjs ... --stage close`.
