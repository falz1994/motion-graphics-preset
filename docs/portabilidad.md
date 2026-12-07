# Portabilidad y decisiones

Este repositorio contiene dos entradas distintas:

- El preset DSH hereda `standard` y añade el prompt de producción de video. Usa la estructura de paquetes de la instalación DSH; el nombre y la ubicación de esas dependencias pueden variar por versión.
- La skill puede ser leída por otro agente compatible. El kit editorial incluye plantillas y validadores opcionales; no es una instalación de HyperFrames.

El preset no fija proveedor de IA ni configura una herramienta de revisor. Pide revisión independiente solo cuando esté disponible y autorizada; en caso contrario, debe comunicar que la revisión fue propia y qué evidencia no pudo inspeccionar. La investigación web, síntesis de voz, transcripción y render dependen de herramientas externas y permisos de cada entorno. Si falta algo, se informa; no se inventa una verificación.

La sincronización con la instalación local incluye el flujo editorial de guiones (v10): `preset/motion-graphics/video-prompt.js` incorpora la sección GUION y la comprobación final para entregas de solo texto, con el procedimiento completo en `preset/motion-graphics/references/flujo-guion.md`. La preferencia personal de voz, los recorridos privados de producto y el revisor visual con proveedor fijo de la instalación local no se portan; el preset mantiene su versión genérica.

Las preferencias sobre acento, plataforma, voz, duración y recorridos privados se reemplazaron por decisiones del usuario o del proyecto. Se conservan los principios generales: evidencia real, narrativa, zonas seguras, preview funcional, render reproducible y calidad visual.

No hay licencia abierta general declarada para el preset. La skill conserva su propio archivo `LICENSE` con restricciones; revisa los permisos antes de redistribuir o modificar los componentes. No se incluyen claves, archivos de sesión ni configuración de servicios privados.
