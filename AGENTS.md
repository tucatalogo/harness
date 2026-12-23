# Workspace de Tu Catálogo

Esta carpeta sirve para trabajar el catálogo de un negocio en
[Tu Catálogo](https://tucatalogo.co) con una IA: armar la página y
mantener productos, líneas, colecciones, blogs y pedidos al día.

## Skills

Usa las skills de [tucatalogo/skills](https://github.com/tucatalogo/skills)
(se instalan con `npx skills add tucatalogo/skills`):

- `armar-catalogo`: armar o rediseñar la página de un negocio.
- `tucatalogo-api`: leer o cambiar los datos reales del negocio.
- `tucatalogo-ayuda`: explicar cómo se configura algo en el portal
  ("¿cómo pongo productos con varias variantes?"), leyendo la wiki
  oficial. Úsala antes de responder de memoria sobre el portal.

Si no están instaladas, pide al usuario que corra ese comando antes de
seguir.

## Credenciales y configuración

- Cada negocio es un CSV del portal, sin editar, dentro de `credentials/`
  (cualquier nombre `.csv`). El CSV trae el id, la api key, la URL de la
  API y el nombre del negocio. Ver
  [credentials/README.md](credentials/README.md).
- Puede haber varios negocios. `tc-api.sh negocios` los lista; usa el que
  el usuario nombre con `TUCATALOGO_NEGOCIO=<nombre>`, y si no nombra
  ninguno, pregúntale cuál.
- Nunca abras los CSV, ni leas en voz alta, imprimas o copies la api key a
  otro archivo: el script los lee.

## Reglas

- Consultar (GET) corre libre. Crear, editar o borrar cambia datos reales:
  muestra el cambio y pide confirmación antes.
- Una pregunta a la vez cuando falte información del negocio.
- Textos para el cliente final: en español de Colombia, cortos y
  concretos, tuteando.
