import * as msal from "@azure/msal-browser";

const AUTH_CONFIG = {
    // Web app (SPA) registration — who is asking.
    clientId: "f88ef975-cade-413e-9000-86dd3fac023a",
    tenantId: "5ad43afa-71bf-4d78-93a6-3c5240bd9324",
    // Server app registration — what we are asking for. The client id inside
    // the scope URI is what becomes the token's `aud`, which the API validates.
    apiScope: "api://cd2eda76-38dd-4cde-a920-1ce4eaae00fd/access_as_user",
};

const msalInstance = new msal.PublicClientApplication({
    auth: {
        clientId: AUTH_CONFIG.clientId,
        authority: `https://panoprep.ciamlogin.com/${AUTH_CONFIG.tenantId}`,
        knownAuthorities: ["panoprep.ciamlogin.com"],
        // Must exactly match a redirect URI registered on the SPA app, and the
        // page must load the msal redirect bridge (see auth.html).
        redirectUri: `${window.location.origin}/auth.html`,
        // Required for logoutPopup to close after IdP session ends; must be
        // registered as a logout URL on the SPA app registration.
        postLogoutRedirectUri: `${window.location.origin}/auth.html`,
    },
    cache: { cacheLocation: "localStorage" },
});

const tokenRequest = { scopes: [AUTH_CONFIG.apiScope] };

// Must complete before any other msal call (required since msal-browser v3).
async function initAuth() {
    await msalInstance.initialize();
    // No-op for popup flows, but completes sign-in if a redirect ever happens.
    await msalInstance.handleRedirectPromise();
}

function getAccount() {
    return msalInstance.getAllAccounts()[0] || null;
}

async function login() {
    const result = await msalInstance.loginPopup(tokenRequest);
    return result.account;
}

async function logout() {
    const account = getAccount();
    if (!account) return;

    // End the IdP session for this account. logoutHint (from the login_hint
    // optional claim) skips the server account-picker; requires Azure config.
    await msalInstance.logoutPopup({
        account,
        postLogoutRedirectUri: `${window.location.origin}/auth.html`,
        logoutHint: account.idTokenClaims?.login_hint,
    });
}

// The app loads stores, recipes, lists, and the weekly plan in parallel, so
// getAccessToken fires several times at once. MSAL only allows one interactive
// flow at a time: without coordination the concurrent callers each try to open
// a popup, and all but the first throw interaction_in_progress / popup_window_error.
// Sharing a single in-flight acquisition collapses the burst into one silent
// (or, if needed, one popup) call that every caller awaits.
let inFlightToken = null;

async function getAccessToken() {
    const account = getAccount();
    if (!account) throw new Error("Not signed in.");

    if (inFlightToken) return inFlightToken;

    inFlightToken = (async () => {
        try {
            const result = await msalInstance.acquireTokenSilent({ ...tokenRequest, account });
            return result.accessToken;
        } catch (err) {
            // Only fall back to a popup when MSAL says the user must participate
            // (expired session, revoked consent).
            if (err instanceof msal.InteractionRequiredAuthError) {
                const result = await msalInstance.acquireTokenPopup(tokenRequest);
                return result.accessToken;
            }
            throw err;
        } finally {
            inFlightToken = null;
        }
    })();

    return inFlightToken;
}

window.auth = { initAuth, login, logout, getAccount, getAccessToken };
