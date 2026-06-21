const isProd = location.hostname.endsWith("panoprep.com");
window.APP_CONFIG = {
    apiBaseUrl: isProd
        ? "https://ca-simpleprep-api.redfield-32bef98b.eastus.azurecontainerapps.io"
        : "http://localhost:5072",
};