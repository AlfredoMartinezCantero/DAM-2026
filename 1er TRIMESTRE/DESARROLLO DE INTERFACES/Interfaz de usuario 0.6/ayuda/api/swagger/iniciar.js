// Muestra docs/api/openapi.yaml con Swagger UI, sin recursos externos.
window.addEventListener("load", () => {
  window.SwaggerUIBundle({
    url: "../openapi.yaml",
    dom_id: "#swagger-ui",
    deepLinking: true,
    defaultModelsExpandDepth: 1,
    docExpansion: "list",
    // Sin "Try it out" en el sitio publicado: la API solo existe en el equipo local.
    supportedSubmitMethods: location.hostname === "127.0.0.1" || location.hostname === "localhost" ? ["post"] : [],
    validatorUrl: null,
  });
});
