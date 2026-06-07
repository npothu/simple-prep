window.API_BASE_URL = "http://localhost:5072";

function mapRecipeSummary(dto) {
    return {
        id: dto.id,
        title: dto.title,
        servings: dto.servings,
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        tags: dto.tags || [],
        ingredients: [],
        steps: [],
        detailLoaded: false
    };
}

function mapRecipeDetail(dto) {
    return {
        id: dto.id,
        title: dto.title,
        servings: dto.servings,
        tags: dto.tags || [],
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,

        ingredients: (dto.ingredients || [])
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(i => ({
                id: i.id,
                name: i.name,
                qty: i.quantity,
                unit: i.unit,
                brand: i.productLine || "",
                sortOrder: i.sortOrder,
            })),

        steps: (dto.steps || [])
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(s => ({
                id: s.id,
                sortOrder: s.sortOrder,
                content: s.content
            })),

        detailLoaded: true
    };
}

function mapRecipeUpdateRequest(recipe) {
    return {
        title: recipe.title.trim(),
        servings: Number(recipe.servings) || 1,
        tags: recipe.tags || [],
        ingredients: (recipe.ingredients || [])
            .filter(i => i.name && i.name.trim())
            .map((i, index) => ({
                id: isGuid(i.id) ? i.id : null,
                name: i.name.trim(),
                quantity: Number(i.qty) || 0,
                unit: i.unit || "each",
                productLine: i.brand?.trim() || null,
                sortOrder: index
            })),
        steps: (recipe.steps || [])
            .filter(s => s.content && s.content.trim())
            .map((s, index) => ({
                id: isGuid(s.id) ? s.id : null,
                sortOrder: index,
                content: s.content.trim()
            }))
    };
}

function isGuid(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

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

    async put(path, body) {
        const res = await fetch(`${window.API_BASE_URL}${path}`, {
            method: "PUT",
            headers: {
                "Accept": "application/json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        if (!res.ok) {
            throw new Error(`PUT ${path} failed: ${res.status}`);
        }

        return res.json();
    },

    async getRecipes() {
        const recipes = await this.get("/api/recipes");
        return recipes.map(mapRecipeSummary);
    },

    async getRecipeDetail(id) {
        const recipe = await this.get(`/api/recipes/${id}`);
        return mapRecipeDetail(recipe);
    },

    async updateRecipe(recipe) {
        const saved = await this.put(`/api/recipes/${recipe.id}`, mapRecipeUpdateRequest(recipe));
        return mapRecipeDetail(saved);
    }
};
