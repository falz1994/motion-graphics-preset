# Motion Graphics

Preset para DeepSeek Harness (DSH) y skill portable para ayudar a agentes de IA a planificar, producir y revisar videos con HyperFrames. Reúne prácticas de dirección por beat, motion que explica, composición editable, revisión visual y verificación de preview y render.

Sincronizado el 2026-12-07 desde la instalación local del preset HyperFrames Educativo (prompt consolidado v10, con flujo editorial de guiones); ver [docs/portabilidad.md](docs/portabilidad.md) para lo que se porta y lo que no.

## Elige tu punto de entrada

| Si usas… | Componente |
|---|---|
| DeepSeek Harness con presets Cordis | [`preset/motion-graphics/`](preset/motion-graphics/) |
| Otro agente compatible con skills | [`skills/motion-graphics/`](skills/motion-graphics/) |
| Un proyecto HyperFrames que necesita plantillas | [Kit editorial opcional](skills/motion-graphics/README.md) |

## Instalar el preset para DSH

Necesitas una instalación funcional de DSH que incluya el preset `standard` y sus plugins, Node.js y HyperFrames con sus herramientas y skills apropiadas. Este repositorio no instala esos componentes, modelos, proveedores, acceso web ni servicios de voz. Configúralos por separado en tu propio entorno.

```bash
git clone https://github.com/falz1994/motion-graphics-preset.git
cd motion-graphics-preset
bash scripts/install-dsh.sh
```

El instalador copia los cuatro archivos a `~/.dsh/.agent-presets/motion-graphics` y no sobrescribe una instalación existente. Para otra ubicación, define `DSH_PRESETS_DIR` al ejecutar el script. Abre una sesión nueva y selecciona **Motion Graphics** desde la interfaz de tu instalación de DSH. Si no aparece, consulta cómo descubre presets tu versión de DSH.

El preset hereda el `standard` del runtime activo. El adaptador intenta localizar `@deepseek-ai/dsh` por `DSH_RUNTIME_ROOT`, ejecutable o PATH; espera el layout de paquetes de DSH usado durante su preparación. Si tu versión usa otra estructura, ajústalo y valida que carga antes de usarlo. La revisión independiente es opcional y requiere herramientas, permisos y un modelo con acceso a la evidencia; el preset no configura un proveedor ni afirma que exista un revisor.

## Usar con otro agente

Copia [`skills/motion-graphics/`](skills/motion-graphics/) al directorio de skills de tu agente. Sigue su [guía](skills/motion-graphics/README.md) para instalar opcionalmente plantillas y validadores en un proyecto. La skill y el preset son alternativas complementarias; la skill no configura DSH.

## Cómo trabaja

1. Atiende el pedido y el estado del proyecto; no convierte una consulta en una orden de producción.
2. Planifica historia, beats, estilo y un piloto para las partes difíciles. Usa investigación web si está disponible y corresponde.
3. Construye con HyperFrames y revisa composición, estados intermedios, movimiento, audio y zonas seguras.
4. Para mejoras, compara evidencia antes y después. Verifica la preview real y el archivo final cuando se soliciten; informa límites y errores.

Las decisiones del usuario sobre formato, voz, duración y estilo prevalecen. No incluye credenciales, cuentas, recuerdos privados ni rutas de una máquina particular. El usuario elige sus proveedores y debe conservar sus credenciales fuera del repositorio.

## Verificar

```bash
node --test tests/*.test.mjs
```

Las pruebas verifican la estructura y el prompt y, cuando DSH está instalado, que el adaptador lea el estándar. No sustituyen una prueba integral de creación y render de video. Consulta [la nota de portabilidad](docs/portabilidad.md) y las licencias de los componentes antes de redistribuirlos.
