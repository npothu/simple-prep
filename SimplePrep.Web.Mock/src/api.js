window.API_BASE_URL = "http://localhost:5072";

window.api = {
    async get(path) {
        const res = await fetch(`${window.API_BASE_URL}${path}`, {
            headers: { Accept: "application/json" },
        });
        if (!res.ok) {
            throw new Error(`GET ${path} failed: ${res.status}`);
        }

        return res.json();
    },
};