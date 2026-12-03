import http from "node:http";
import path from "node:path";
import url from "node:url";

import serve from "serve-handler";
import generateError from "serve-handler/src/error.js";
import avatar from "./avatars.js";

const dirname = path.dirname(url.fileURLToPath(import.meta.url));
export default http.createServer(async (request, response) => {
	if (await avatar(request.url, response)) return;
	try {
		serve(request, response, { directoryListing: false, public: path.resolve(dirname, "../") });
	} catch (error) {
		// TODO: don't send error if a response has already been sent
		response
			.writeHead(500)
			.end(generateError({ statusCode: 500, message: error.name + ": " + error.message }));
		throw error;
	}
});
