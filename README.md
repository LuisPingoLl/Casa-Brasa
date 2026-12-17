# Punto Criollo — Restaurante Campestre

Sitio web oficial de **Punto Criollo — Restaurante Campestre** (Pampa La Victoria Anx. La Cría Mza. A Lote S/N, frente al Grifo Petroperú, Sector La Cría).

## Características principales
- **Identidad visual oficial**: logo transparente adaptado para fondos claros y oscuros, favicon, Open Graph (`og-image.jpg`) y paleta cromática accesible **Fuego Criollo & Campo** (`#F6911D` + variantes WCAG 2.1 AA/AAA).
- **Horario dinámico**: indicador en tiempo real (**Abierto ahora / Cerrado**) para atención continua de lunes a domingo de **09:00 a 19:00**.
- **Carta oficial interactiva**: Ceviches, Pescados, Platos Criollos, Especiales, Dúos y Tríos, Guarniciones y Bebidas & Barra (con carta abierta de barra), precios en versiones **Personal / Doble / Familiar**, buscador en tiempo real e impresión limpia en PDF.
- **Reservas directas por WhatsApp (`992 522 576`)**: turnos alineados al horario real (deshabilita horas pasadas del día), código único (`PC-XXXX`), archivo de calendario (`.ics`) y lista local con expiración automática.
- **Seguridad y calidad**: CSP + cabeceras en `_headers`, SRI en CDN de Leaflet, prevención de XSS en mapa, honeypot antispam, accesibilidad WAI-ARIA, imágenes WebP responsivas, Schema.org `Restaurant`, Política de Privacidad (Ley N.º 29733) y Libro de Reclamaciones Virtual.

## Cómo abrirlo
Sirve la carpeta con cualquier servidor estático local (por ejemplo `python -m http.server 8080`) o publícalo en Netlify, Vercel, GitHub Pages o Cloudflare Pages.

## Cómo personalizarlo
Edita `js/data.js` para actualizar platos, precios, horarios, dirección o datos de contacto.
