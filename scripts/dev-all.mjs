// Runs the Lagan API (:8787) and the Vite dev server (:5173) together; Ctrl+C stops both.
import { spawn } from "node:child_process";

const run = (cmd, args) => spawn(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
const api = run("node", ["server/index.mjs"]);
const web = run("npx", ["vite"]);
const stop = () => {
  api.kill();
  web.kill();
};
process.on("SIGINT", stop);
process.on("exit", stop);
api.on("exit", (c) => c && stop());
web.on("exit", stop);
