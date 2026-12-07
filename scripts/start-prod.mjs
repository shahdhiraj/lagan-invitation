// Production: the API and the built site from one process. Build first (npm run build). Set LAGAN_ADMIN_CODE to allow admin sign-up and LAGAN_DEMO=1 to keep the demo accounts.
process.env.NODE_ENV = "production";
await import("../server/index.mjs");
