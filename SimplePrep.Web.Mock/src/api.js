// Read lazily (per request) rather than at module load: config.js / the
// optional config.local.js override may evaluate in any order under the bundler,
// and this guarantees we always pick up the final APP_CONFIG value.
function apiBaseUrl() {
    return window.APP_CONFIG?.apiBaseUrl ?? "http://localhost:5072";
}

// Every request carries the user's access token; the API rejects anything without one.
async function authHeaders(extra = {}) {
    return { ...extra, Authorization: `Bearer ${await window.auth.getAccessToken()}` };
}

// err.status lets callers tell a 401 (session problem — re-login) apart from
// other failures; err.unauthorized is the convenience flag for that check.
function apiError(method, path, status, body) {
    const err = new Error(body || `${method} ${path} failed: ${status}`);
    err.status = status;
    err.body = body;
    err.unauthorized = status === 401;
    return err;
}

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

function blankRecipeCreateRequest() {
    return {
        title: "Untitled recipe",
        servings: 4,
        tags: [],
        ingredients: [{
            name: "New ingredient",
            quantity: 1,
            unit: "each",
            productLine: null,
            sortOrder: 0
        }],
        steps: [{
            sortOrder: 0,
            content: "Add instructions."
        }]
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

function mapShoppingListSummary(dto) {
    return {
        id: dto.id,
        name: dto.name,
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        itemCount: dto.itemCount,
        items: [],
        defaultStore: getDefaultStoreId(),
        detailLoaded: false
    };
}

function mapShoppingListDetail(dto, existingList) {
    return {
        id: dto.id,
        name: dto.name,
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        itemCount: (dto.items || []).length,
        defaultStore: existingList?.defaultStore || getDefaultStoreId(),
        items: (dto.items || [])
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map(i => ({
                id: i.id,
                name: i.name,
                qty: i.quantity,
                unit: i.unit,
                brand: i.productLine || "",
                sortOrder: i.sortOrder
            })),
        detailLoaded: true
    };
}

function blankShoppingListCreateRequest() {
    return {
        name: "Untitled list",
        items: [{
            name: "New item",
            quantity: 1,
            unit: "each",
            productLine: null,
            sortOrder: 0
        }]
    };
}

function mapShoppingListUpdateRequest(list) {
    return {
        name: list.name.trim(),
        items: (list.items || [])
            .filter(i => i.name?.trim())
            .map((i, index) => ({
                id: isGuid(i.id) ? i.id : null,
                name: i.name.trim(),
                quantity: Number(i.qty) || 0,
                unit: i.unit || "each",
                productLine: i.brand?.trim() || null,
                sortOrder: index
            }))
    };
}

function mapWeeklyPlan(dto, recipes) {
    return {
        id: dto.id,
        weekStartDate: dto.weekStartDate,
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        meals: (dto.meals || []).map(m => {
            const recipe = (recipes || []).find(r => r.id === m.recipeId);
            const multiplier = Number(m.servingMultiplier) || 1;
            return {
                id: m.id,
                recipeId: m.recipeId,
                recipeTitle: m.recipeTitle,
                servingMultiplier: multiplier,
                servings: recipe ? Math.max(1, Math.round(Number(recipe.servings) * multiplier)) : multiplier,
                defaultStore: m.defaultStoreId,
                defaultStoreName: m.defaultStoreName
            };
        }),
        activeLists: (dto.lists || []).map(l => l.shoppingListId),
        planLists: (dto.lists || []).map(l => ({
            id: l.id,
            shoppingListId: l.shoppingListId,
            shoppingListName: l.shoppingListName
        })),
        quickAdds: (dto.quickAdds || []).map(q => ({
            id: q.id,
            name: q.name,
            qty: q.quantity,
            unit: q.unit,
            brand: q.productLine || "",
            storeId: q.storeId,
            storeName: q.storeName
        })),
        itemState: {},
        moves: {},
        storeStatus: {}
    };
}

function mapAddMealRequest(recipe, defaultStoreId) {
    return {
        recipeId: recipe.id,
        servingMultiplier: 1,
        defaultStoreId
    };
}

function mapUpdateMealRequest(meal, recipe, changes) {
    const nextServings = changes.servings ?? meal.servings;
    const nextStoreId = changes.defaultStore ?? meal.defaultStore;
    return {
        servingMultiplier: recipe ? Number(nextServings) / Number(recipe.servings || 1) : Number(meal.servingMultiplier || 1),
        defaultStoreId: nextStoreId
    };
}

function mapQuickAddRequest(item) {
    return {
        name: item.name.trim(),
        quantity: Number(item.qty) || 1,
        unit: item.unit || "each",
        productLine: item.brand?.trim() || null,
        storeId: item.storeId
    };
}

function mapSourceTag(tag) {
    const raw = String(tag || "");
    const parts = raw.split(":");
    const kind = parts[0];
    const label = parts.length >= 3 ? parts.slice(2).join(":") : raw;
    const lower = raw.toLowerCase();

    return {
        kind: kind === "quick-add" || lower.includes("quick")
            ? "quick"
            : kind === "list" || lower.includes("list")
                ? "list"
                : "recipe",
        label
    };
}

function mapAggregatedList(dto) {
    const byStore = {};
    const unassigned = [];

    (dto.stores || []).forEach(group => {
        const items = (group.items || []).map(item => ({
            id: item.id,
            key: item.id,
            originalKey: item.id,
            name: item.name,
            displayName: item.productNameOverride || item.name,
            brand: item.productLine || "",
            unit: item.unit,
            qty: Number(item.quantity),
            originalQty: null,
            storeId: group.storeId,
            storeName: group.storeName,
            suggestedStoreId: item.suggestedStoreId,
            suggestedStoreName: item.suggestedStoreName,
            productNameOverride: item.productNameOverride || "",
            checked: !!item.isChecked,
            sources: (item.sourceTags || []).map(mapSourceTag)
        }));

        if (group.storeId) {
            byStore[group.storeId] = items;
        } else {
            unassigned.push(...items);
        }
    });

    return { byStore, unassigned };
}

function mapAggregatedItemPatch(item, changes = {}) {
    const next = { ...item, ...changes };
    const displayName = next.displayName || next.name;
    const productNameOverride = displayName && displayName !== next.name ? displayName : null;

    return {
        quantity: Number(next.qty) || 0,
        unit: next.unit || "each",
        storeId: next.storeId || null,
        productNameOverride,
        isChecked: !!next.checked
    };
}

function mapOrderStatus(status) {
    const normalized = (status || "Draft").toLowerCase();
    if (normalized === "submitted") return "pending";
    if (normalized === "completed") return "confirmed";
    return "draft";
}

function mapOrderSummary(dto) {
    return {
        id: dto.id,
        weeklyPlanId: dto.weeklyPlanId,
        weekStartDate: dto.weekStartDate,
        storeId: dto.storeId,
        storeName: dto.storeName,
        status: dto.status,
        uiStatus: mapOrderStatus(dto.status),
        totalCost: dto.totalCost == null ? null : Number(dto.totalCost),
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        itemCount: dto.itemCount
    };
}

function mapOrder(dto) {
    return {
        id: dto.id,
        weeklyPlanId: dto.weeklyPlanId,
        storeId: dto.storeId,
        storeName: dto.storeName,
        status: dto.status,
        uiStatus: mapOrderStatus(dto.status),
        totalCost: dto.totalCost == null ? null : Number(dto.totalCost),
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        items: (dto.items || []).map(i => ({
            id: i.id,
            sourceAggregatedItemId: i.sourceAggregatedItemId,
            name: i.name,
            qty: Number(i.quantity),
            unit: i.unit,
            brand: i.productLine || "",
            displayName: i.productNameOverride || i.name,
            sourceTags: i.sourceTags || [],
            sources: (i.sourceTags || []).map(mapSourceTag),
            sortOrder: i.sortOrder
        }))
    };
}

function formatHistoryWeekLabel(weekStartDate) {
    const start = new Date(`${weekStartDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return weekStartDate;

    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const startText = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const endText = end.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return `${startText} - ${endText}`;
}

function formatHistoryOrderTime(value) {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" }) +
        ", " + dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function mapHistorySnapshot(dto) {
    const data = dto.data || {};
    return {
        id: dto.id,
        weeklyPlanId: dto.weeklyPlanId,
        weekStart: dto.weekStartDate,
        weekLabel: formatHistoryWeekLabel(dto.weekStartDate),
        createdAt: dto.createdAt,
        updatedAt: dto.updatedAt,
        meals: (data.meals || []).map(m => ({
            id: m.mealId,
            recipeId: m.recipeId,
            title: m.recipeTitle,
            servings: m.servings,
            defaultStoreId: m.defaultStoreId,
            defaultStoreName: m.defaultStoreName
        })),
        lists: (data.lists || []).map(l => ({
            id: l.planListId,
            shoppingListId: l.shoppingListId,
            name: l.shoppingListName
        })),
        quickAdds: (data.quickAdds || []).map(q => ({
            id: q.quickAddId,
            name: q.name,
            qty: Number(q.quantity),
            unit: q.unit,
            brand: q.productLine || "",
            storeId: q.storeId,
            storeName: q.storeName
        })),
        orders: (data.orders || []).map(o => {
            const store = window.findStore?.(o.storeId);
            const status = mapOrderStatus(o.status);
            return {
                id: o.orderId,
                storeId: o.storeId,
                store: o.storeName,
                colorVar: store?.colorVar || "--store-amazon-standard",
                status,
                rawStatus: o.status,
                at: formatHistoryOrderTime(o.updatedAt),
                items: (o.items || []).length,
                cost: o.totalCost == null ? null : Number(o.totalCost),
                orderItems: (o.items || []).map(i => ({
                    id: i.orderItemId,
                    name: i.productNameOverride || i.name,
                    qty: Number(i.quantity),
                    unit: i.unit,
                    brand: i.productLine || "",
                    sourceTags: i.sourceTags || [],
                    sources: (i.sourceTags || []).map(mapSourceTag)
                }))
            };
        })
    };
}

function isGuid(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

function getDefaultStoreId() {
    return window.STORES?.[0]?.id || "instacart-publix";
}

window.api = {
    async get(path) {
        const res = await fetch(`${apiBaseUrl()}${path}`, {
            headers: await authHeaders({ Accept: "application/json" }),
        });
        if (!res.ok) {
            throw apiError("GET", path, res.status, await res.text());
        }

        return res.json();
    },

    async post(path, body) {
        const res = await fetch(`${apiBaseUrl()}${path}`, {
            method: "POST",
            headers: await authHeaders({
                "Accept": "application/json",
                "Content-Type": "application/json"
            }),
            body: JSON.stringify(body)
        });

        if (!res.ok) {
            throw apiError("POST", path, res.status, await res.text());
        }

        return res.json();
    },

    async put(path, body) {
        const res = await fetch(`${apiBaseUrl()}${path}`, {
            method: "PUT",
            headers: await authHeaders({
                "Accept": "application/json",
                "Content-Type": "application/json"
            }),
            body: JSON.stringify(body)
        });

        if (!res.ok) {
            throw apiError("PUT", path, res.status, await res.text());
        }

        return res.json();
    },

    async delete(path) {
        const res = await fetch(`${apiBaseUrl()}${path}`, {
            method: "DELETE",
            headers: await authHeaders({ Accept: "application/json" })
        });

        if (!res.ok) {
            throw apiError("DELETE", path, res.status, await res.text());
        }
    },

    async patch(path, body) {
        const res = await fetch(`${apiBaseUrl()}${path}`, {
            method: "PATCH",
            headers: await authHeaders({
                "Accept": "application/json",
                "Content-Type": "application/json"
            }),
            body: JSON.stringify(body)
        });

        if (!res.ok) {
            throw apiError("PATCH", path, res.status, await res.text());
        }

        return res.json();
    },

    async getRecipes() {
        const recipes = await this.get("/api/recipes");
        return recipes.map(mapRecipeSummary);
    },

    async createRecipe() {
        const recipe = await this.post("/api/recipes", blankRecipeCreateRequest());
        return mapRecipeDetail(recipe);
    },

    async getRecipeDetail(id) {
        const recipe = await this.get(`/api/recipes/${id}`);
        return mapRecipeDetail(recipe);
    },

    async updateRecipe(recipe) {
        const saved = await this.put(`/api/recipes/${recipe.id}`, mapRecipeUpdateRequest(recipe));
        return mapRecipeDetail(saved);
    },

    async deleteRecipe(id) {
        await this.delete(`/api/recipes/${id}`);
    },

    async getShoppingLists() {
        const lists = await this.get("/api/lists");
        return lists.map(mapShoppingListSummary);
    },

    async createShoppingList() {
        const list = await this.post("/api/lists", blankShoppingListCreateRequest());
        return mapShoppingListDetail(list);
    },

    async getShoppingListDetail(id, existingList) {
        const list = await this.get(`/api/lists/${id}`);
        return mapShoppingListDetail(list, existingList);
    },

    async updateShoppingList(list) {
        const saved = await this.put(`/api/lists/${list.id}`, mapShoppingListUpdateRequest(list));
        return mapShoppingListDetail(saved, list);
    },

    async deleteShoppingList(id) {
        await this.delete(`/api/lists/${id}`);
    },

    async getCurrentWeek(recipes) {
        const plan = await this.get("/api/weeks/current");
        return mapWeeklyPlan(plan, recipes);
    },

    async getWeekByDate(weekStartDate, recipes) {
        const plan = await this.get(`/api/weeks/${weekStartDate}`);
        return mapWeeklyPlan(plan, recipes);
    },

    async addWeeklyPlanMeal(weekId, recipe, defaultStoreId, recipes) {
        const plan = await this.post(`/api/weeks/${weekId}/meals`, mapAddMealRequest(recipe, defaultStoreId));
        return mapWeeklyPlan(plan, recipes);
    },

    async updateWeeklyPlanMeal(weekId, meal, recipe, changes, recipes) {
        const plan = await this.put(`/api/weeks/${weekId}/meals/${meal.id}`, mapUpdateMealRequest(meal, recipe, changes));
        return mapWeeklyPlan(plan, recipes);
    },

    async deleteWeeklyPlanMeal(weekId, mealId) {
        await this.delete(`/api/weeks/${weekId}/meals/${mealId}`);
    },

    async addWeeklyPlanList(weekId, listId, recipes) {
        const plan = await this.post(`/api/weeks/${weekId}/lists/${listId}`, null);
        return mapWeeklyPlan(plan, recipes);
    },

    async deleteWeeklyPlanList(weekId, listId) {
        await this.delete(`/api/weeks/${weekId}/lists/${listId}`);
    },

    async addWeeklyPlanQuickAdd(weekId, item, recipes) {
        const plan = await this.post(`/api/weeks/${weekId}/quick-add`, mapQuickAddRequest(item));
        return mapWeeklyPlan(plan, recipes);
    },

    async deleteWeeklyPlanQuickAdd(weekId, quickAddId) {
        await this.delete(`/api/weeks/${weekId}/quick-add/${quickAddId}`);
    },

    async syncAggregated(weekId) {
        const aggregated = await this.post(`/api/weeks/${weekId}/aggregated/sync`, null);
        return mapAggregatedList(aggregated);
    },

    async getAggregated(weekId) {
        const aggregated = await this.get(`/api/weeks/${weekId}/aggregated`);
        return mapAggregatedList(aggregated);
    },

    async updateAggregatedItem(weekId, item, changes) {
        await this.patch(
            `/api/weeks/${weekId}/aggregated/items/${item.id}`,
            mapAggregatedItemPatch(item, changes)
        );
    },

    async getOrders() {
        const orders = await this.get("/api/orders");
        return orders.map(mapOrderSummary);
    },

    async getOrder(id) {
        const order = await this.get(`/api/orders/${id}`);
        return mapOrder(order);
    },

    async createOrder(weekId, storeId) {
        try {
            const order = await this.post(`/api/weeks/${weekId}/orders`, { storeId: storeId || null });
            return mapOrder(order);
        } catch (err) {
            if (err.status !== 409) throw err;

            const orders = await this.getOrders();
            const existing = orders.find(o =>
                o.weeklyPlanId === weekId &&
                (o.storeId || null) === (storeId || null) &&
                !["Completed", "Cancelled"].includes(o.status)
            );
            if (!existing) throw err;

            return this.getOrder(existing.id);
        }
    },

    async updateOrderStatus(orderId, status) {
        const order = await this.patch(`/api/orders/${orderId}/status`, { status });
        return mapOrder(order);
    },

    async updateOrderCost(orderId, totalCost) {
        const order = await this.patch(`/api/orders/${orderId}/cost`, { totalCost });
        return mapOrder(order);
    },

    async createCartHandoff(orderId) {
        return this.post(`/api/orders/${orderId}/cart-handoff`, null);
    },

    async getHistoryWeeks() {
        const snapshots = await this.get("/api/history/weeks");
        return snapshots.map(mapHistorySnapshot);
    },

    async getHistoryWeek(weekStartDate) {
        const snapshot = await this.get(`/api/history/weeks/${weekStartDate}`);
        return mapHistorySnapshot(snapshot);
    }
};
