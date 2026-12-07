# Bet Builder

PWA para iPhone (HTML/CSS/JS vanilla, sin backend ni dependencias). Genera el prompt de análisis para Claude y lleva el registro de banca. Todo se guarda en `localStorage` del dispositivo.

## Estructura

```
index.html            Estructura de las 3 pantallas
styles.css            Todo el diseño (variables en :root). Rediséñalo aquí
app.js                Lógica + DEFAULT_TEMPLATE (plantilla por defecto)
sw.js                 Service worker (caché offline)
manifest.webmanifest  Manifiesto PWA
icons/                192, 512, maskable 512 y apple-touch-icon 180
```

## Publicar en GitHub Pages

1. Crea el repo (público, o privado si tu plan permite Pages privadas) llamado `bet-builder`:
   ```sh
   cd bet-builder
   git init -b main
   git add .
   git commit -m "Bet Builder PWA"
   gh repo create bet-builder --public --source=. --push
   ```
   Sin `gh`: crea el repo vacío en github.com/new y luego
   `git remote add origin https://github.com/TU_USUARIO/bet-builder.git && git push -u origin main`.
2. En GitHub: **Settings → Pages**.
3. **Build and deployment → Source:** `Deploy from a branch`.
4. **Branch:** `main`, carpeta `/ (root)` → **Save**.
5. Espera 1-2 minutos. La URL será `https://TU_USUARIO.github.io/bet-builder/`.

Todas las rutas son relativas, así que funciona bajo el subdirectorio `/bet-builder/`.

## Instalar en el iPhone

1. Abre la URL en **Safari** (no en Chrome).
2. Botón **Compartir** → **Añadir a pantalla de inicio** → **Añadir**.
3. Ábrela desde el icono: funciona a pantalla completa y offline.

## Notas

- **Datos por dispositivo:** `localStorage` no se sincroniza. Usa **Exportar JSON** (pantalla Banca) para copias de seguridad o para pasar datos a otro dispositivo. Si borras los datos de Safari o desinstalas la PWA, se pierden.
- **Actualizaciones:** al cambiar archivos, sube el número de `CACHE` en `sw.js` (`bet-builder-v1` → `v2`) o el iPhone seguirá sirviendo la versión en caché. Cierra y reabre la app para que se aplique.
- **Resultado de apuestas:** ganada = importe × (cuota − 1); perdida = −importe; pendiente y nula = 0. El ROI se calcula sobre lo apostado en apuestas ganadas/perdidas. El acierto A/B cuenta solo apuestas resueltas (ganada/perdida).
- **Probar en local:** `python3 -m http.server 8080` y abre `http://localhost:8080` (el service worker requiere HTTPS o localhost).
