// App entry point. Pulls in the global setup modules (config, mock data, auth,
// api) for their side effects — they attach singletons like window.api,
// window.auth, and the mock data onto window — then mounts the React tree.
import React from "react";
import { createRoot } from "react-dom/client";

import "./styles.css";

import "./config.js";
// Optional, gitignored local override for the API base URL. import.meta.glob
// resolves to nothing when the file is absent (e.g. on CI), so the build never
// breaks; config.js uses `??` so a present override always wins regardless of
// evaluation order.
import.meta.glob("./config.local.js", { eager: true });
import "./data.js";
import "./auth.js";
import "./api.js";

import { AuthGate } from "./app.jsx";

createRoot(document.getElementById("root")).render(<AuthGate />);
