# Credenciales

Aquí va la api key de tu negocio. Esta carpeta está en `.gitignore`:
nada de lo que pongas aquí se sube a GitHub (salvo este README).

## Sacar la api key

1. Entra al portal donde administras tu negocio (en Tu Catálogo,
   [portal.tucatalogo.co](https://portal.tucatalogo.co)).
2. Ve a **Configuración → API Keys** y toca **Nueva api key**. Tu plan
   debe incluir API (en Tu Catálogo, Pro o Premium).
3. Ponle un nombre, elige cuándo vence y toca **Descargar**.

La api key solo se muestra una vez. Si no la descargaste, revócala y crea
otra. Tiene los mismos permisos que el usuario que la crea.

## Guardarla

Copia el CSV descargado, sin editarlo, a esta carpeta con el nombre
`api-key.csv`:

```
credentials/api-key.csv
```

O, si prefieres, pon los dos valores en `.env` (copia `.env.example`).

## Otra plataforma

Si tu negocio no está en tucatalogo.co sino en otra plataforma construida
sobre Tu Catálogo, define en `.env` la URL de su API:

```bash
TUCATALOGO_API_URL=https://api.<dominio-de-tu-plataforma>
```

Más detalle en la guía de la skill:
[credenciales](https://github.com/tucatalogo/skills/blob/main/skills/tucatalogo-api/references/credenciales.md).
