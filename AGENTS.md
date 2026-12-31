# Workspace de Tu Catálogo

Esta carpeta sirve para trabajar el catálogo de un negocio en
[Tu Catálogo](https://tucatalogo.co) con una IA: armar la página y
mantener productos, líneas, colecciones, blogs, pedidos y la página del
catálogo al día.

Sirve para dos tipos de negocio, que usan el mismo portal pero tienen wikis
distintas:

- **Tu Catálogo**: la tienda está en `tunegocio.tucatalogo.co` y el portal
  es `portal.tucatalogo.co`. Wiki: https://tucatalogo.co/wiki
- **Ecommerce a la medida**: una tienda con dominio propio construida sobre
  Tu Catálogo (por ejemplo `tutienda.com`, con su portal en
  `portal.tutienda.com`). Wiki: https://tucatalogo.co/wiki/ecommerce-a-la-medida

## Primera vez o "¿qué puedes hacer?"

Cuando el usuario salude, pregunte qué puedes hacer o no sepa por dónde
empezar, revisa en silencio y luego explica en pocas líneas, sin jerga:

1. **Tipo de negocio**: si hay credenciales (paso 3), cada negocio dice el
   suyo por la URL de su API: `https://api.tucatalogo.co` es Tu Catálogo;
   cualquier otra, un ecommerce a la medida. Si no hay credenciales, busca
   `TUCATALOGO_PLATAFORMA` con `grep '^TUCATALOGO_PLATAFORMA=' .env`. Si
   tampoco está, pregúntale una sola vez: "¿Tu tienda está en tucatalogo.co
   o es un ecommerce a la medida con dominio propio?", y guarda la
   respuesta en `.env` como
   `TUCATALOGO_PLATAFORMA=tucatalogo` o `TUCATALOGO_PLATAFORMA=ecommerce`
   (crea el archivo si no existe; ahí nunca van llaves). De eso depende
   qué wiki usas y qué temas aplican.
2. **Skills**: si no están instaladas (no ves `armar-catalogo`,
   `tucatalogo-api` ni `tucatalogo-ayuda`), pídele que corra
   `npx skills add tucatalogo/skills` y que vuelva a abrir la IA.
3. **Credenciales**: corre `tc-api.sh negocios` (skill `tucatalogo-api`).
   Si no hay ningún CSV, explícale cómo sacarlo con la sección "Generar tus
   credenciales" del [README](README.md). Si hay, nombra los negocios que
   encontraste.
4. **Qué puede pedirte**, según lo que tenga listo:
   - Sin api key: armar el catálogo de su negocio para verlo en
     tucatalogo.co/arma-tu-catalogo, y preguntarte cómo se configura
     cualquier cosa del portal (variantes, entregas, métodos de pago...).
   - Con api key: además, consultar y cambiar sus productos, líneas,
     colecciones, blogs, pedidos y la página del catálogo.
   Da 3 o 4 ejemplos concretos y termina con una sola pregunta: qué quiere
   hacer primero.

## Skills

Usa las skills de [tucatalogo/skills](https://github.com/tucatalogo/skills)
(se instalan con `npx skills add tucatalogo/skills`):

- `armar-catalogo`: armar o rediseñar la página de un negocio.
- `tucatalogo-api`: leer o cambiar los datos reales del negocio.
- `tucatalogo-ayuda`: explicar cómo se configura algo en el portal
  ("¿cómo pongo productos con varias variantes?"), leyendo la wiki
  oficial del tipo de negocio (`TUCATALOGO_PLATAFORMA`). Úsala antes de
  responder de memoria sobre el portal.

Si no están instaladas, pide al usuario que corra ese comando antes de
seguir.

## Credenciales y configuración

- Cada negocio es un CSV del portal, sin editar, dentro de `credentials/`
  (cualquier nombre `.csv`). El CSV trae el id, la api key, la URL de la
  API y el nombre del negocio. Es la única fuente de credenciales: no se
  leen de `.env` ni de variables de entorno. Ver
  [credentials/README.md](credentials/README.md).
- Puede haber varios negocios. `tc-api.sh negocios` los lista; usa el que
  el usuario nombre con `TUCATALOGO_NEGOCIO=<nombre>`, y si no nombra
  ninguno, pregúntale cuál.
- Nunca abras los CSV, ni leas en voz alta, imprimas o copies la api key a
  otro archivo: el script los lee.

## Cambios a un tenant

Un **stack** es la plataforma (`tucatalogo`) y un **tenant** es la tienda
dentro de ella.

1. **Todo cambio se hace con `record-change`**, que lo deja anotado en
   `workflow/<id-del-tenant>/`. No uses `tc-api.sh` para crear, editar o
   borrar, aunque la skill `tucatalogo-api` lo indique: solo para
   consultar. Opciones: `node scripts/record-change/main.js --help`.
2. **Un pedido a la vez.** Un pedido puede tocar muchas cosas si es la
   misma acción con el mismo fin (subir el precio de 40 productos). Si
   piden varias cosas distintas, van una por una.
   - Ponle un `--title` claro: "Cambio de precio: línea Panes", "Creación
     de línea Y", "Mejora de keywords: producto X", "Carga de productos".
   - Córrelo sin `--yes`, copia en tu respuesta lo que muestra, tal cual,
     y pregunta si lo haces.
   - Solo cuando lo aprueben, repite el mismo comando con `--yes` y copia
     el resultado. Si cambia algo, muéstralo y pregunta de nuevo.
   - No preguntes el porqué. Si ya lo dijeron, ponlo en `--reason`.
3. **Si dan un enlace, busca tú el producto**, sin pedir el ID: abre la
   página, toma el SKU y consulta `GET /api/products?sku=<sku>`. Revisa
   que el nombre coincida y que la página sea del tenant en el que estás
   trabajando.
4. **La página del catálogo** (diseño y perfil del negocio): en Tu
   Catálogo es `<tenant>.tucatalogo.co`; en un ecommerce a la medida es
   siempre `/go` del dominio propio, nunca su página de inicio. Lee antes
   `references/catalogo.md` de la skill `tucatalogo-api`.
   - `PATCH /api/catalog` guarda el diseño: modo, bloques, colores,
     encabezado, tarjetas y buscador. Lo que cambie va en un solo envío.
   - `segments` reemplaza todos los bloques: envía también los que no
     cambian, con su `id`.
   - `PATCH /api/catalog/profile` guarda nombre, descripción, logos y
     redes. No queda en el historial de versiones. El WhatsApp solo se
     cambia en el portal.

## Reglas

- Consultar (GET) corre libre. Crear, editar o borrar cambia datos reales:
  sigue [Cambios a un tenant](#cambios-a-un-tenant).
- Una pregunta a la vez cuando falte información del negocio.
- Si la wiki no cubre algo, dilo y remite a
  https://tucatalogo.co/como-te-ayudamos: por WhatsApp el equipo atiende
  planes, pagos, acceso a la cuenta y fallas, no cómo configurar algo.
- Textos para el cliente final: en español de Colombia, cortos y
  concretos, tuteando.
