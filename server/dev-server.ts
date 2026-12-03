import fileSystem from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import url from "node:url";

import { createServer as createViteServer } from "vite";

import preload from "./preload.js";
import avatar from "./avatars.js";

const dirname = path.dirname(url.fileURLToPath(import.meta.url));
const vite = await createViteServer({
	// Dev config
	publicDir: "app/public",
	build: {
		target: "esnext",
		minify: false,
		rollupOptions: { output: { validate: true }, preserveEntrySignatures: "strict" },
	},
	esbuild: { logLimit: 0 },
	server: { cors: false, middlewareMode: true, hmr: false },
	logLevel: "error",
	appType: "custom",
	mode: "development",
});
export default http.createServer(async (request, response) => {
	if (request.url === "/main.ts") request.url = "/app/main.ts";
	else if (await avatar(request.url, response)) return;
	try {
		vite.middlewares(request, response, serveHtml(request, response));
	} catch (error) {
		// TODO: don't send error if a response has already been sent
		response.writeHead(500).setHeader("Content-Type", "text/plain").end(error);
		throw error;
	}
});

function serveHtml(_: http.IncomingMessage, response: http.ServerResponse) {
	return async function (error?: Error) {
		if (error) throw error;
		const html = await fileSystem.readFile(
			path.resolve(dirname, "../../app/index.html"),
			"utf-8",
		);

		response.writeHead(200).end(await preload(html));
	};
}
