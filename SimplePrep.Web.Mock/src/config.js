const isProd = location.hostname.endsWith("panoprep.com");
// `??=` so an optional config.local.js override (loaded via import.meta.glob in
// main.jsx) always wins, regardless of which file the bundler evaluates first.
window.APP_CONFIG ??= {
    apiBaseUrl: isProd
        ? "https://ca-simpleprep-api.redfield-32bef98b.eastus.azurecontainerapps.io"
        : "http://localhost:5072",
};