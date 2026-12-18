/**
 * Cloudflare Worker opcional para sincronizar reseñas reales en vivo desde Google Places API (New)
 * sin exponer tu API Key en el navegador.
 *
 * Variables de entorno requeridas en Cloudflare:
 * - GOOGLE_PLACES_API_KEY: Tu clave de Google Cloud con Places API (New) habilitada
 * - GOOGLE_PLACE_ID: Place ID del local (ej. obtenido para Punto Criollo)
 * - ALLOWED_ORIGIN: URL de tu sitio (ej. https://puntocriollo.pe o https://tuusuario.github.io)
 */
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "*";
    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== "GET") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: corsHeaders,
      });
    }
    if (env.ALLOWED_ORIGIN && origin && origin !== env.ALLOWED_ORIGIN) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), {
        status: 403,
        headers: corsHeaders,
      });
    }
    if (!env.GOOGLE_PLACES_API_KEY || !env.GOOGLE_PLACE_ID) {
      return new Response(JSON.stringify({ error: "Missing Places configuration" }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const endpoint = `https://places.googleapis.com/v1/places/${encodeURIComponent(
      env.GOOGLE_PLACE_ID
    )}?languageCode=es`;

    const res = await fetch(endpoint, {
      headers: {
        "X-Goog-Api-Key": env.GOOGLE_PLACES_API_KEY,
        "X-Goog-FieldMask": "rating,userRatingCount,reviews",
      },
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ error: "Upstream error" }), {
        status: 502,
        headers: corsHeaders,
      });
    }

    const payload = await res.json();
    const normalized = {
      rating: payload.rating || null,
      reviewCount: payload.userRatingCount || 0,
      reviews: (payload.reviews || []).slice(0, 6).map((rev) => ({
        author: rev.authorAttribution?.displayName || "Cliente de Google Maps",
        role: "Reseña verificada · Google Maps",
        rating: rev.rating || 5,
        text: rev.text?.text || "",
        date: rev.relativePublishTimeDescription || "Google Maps",
      })),
    };

    return new Response(JSON.stringify(normalized), { status: 200, headers: corsHeaders });
  },
};
