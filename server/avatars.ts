import { ServerResponse } from "node:http";

const dicebearConfig = decodeURIComponent(
	new URLSearchParams({
		backgroundColorFill: ["solid", "linear", "radial"].join(","),
		tags: "!mood:negative",
		backgroundColorAngle: [0, 90].join(","),
	}).toString(),
);

export default async function avatar(
	requestUrl: string | undefined,
	response: ServerResponse,
): Promise<boolean> {
	const url = requestUrl && new URL(requestUrl, "http://localhost");
	if (!url || url.pathname !== "/assets/avatar.svg") return false;

	const seed = url.searchParams.get("seed") ?? "";

	const remoteUrl = `https://api.dicebear.com/11.x/fun-emoji/svg?${
		dicebearConfig
	}&${new URLSearchParams({ seed })}`;

	const upstream = await fetch(remoteUrl, { signal: AbortSignal.timeout(5000) }).catch(
		(error) => ({ ok: false, text: () => error }) as const,
	);

	if (!upstream.ok) {
		const error = await upstream.text();
		response
			.writeHead(503)
			.setHeader("Content-Type", "text/plain")
			.end(`Could not retrieve image:\n${error}`);
		throw new Error(error);
	}

	const contentType = upstream.headers.get("content-type") ?? "";
	if (!contentType.toLowerCase().includes("image/svg+xml")) {
		const error = `Unexpected image type received: ${contentType}`;
		response.writeHead(502).setHeader("Content-Type", "text/plain").end(error);
		throw new Error(error);
	}

	response.writeHead(200, {
		"Content-Type": "image/svg+xml; charset=utf-8",
		"Cache-Control": "public, max-age=31536000, immutable",
	});
	response.end(Buffer.from(await upstream.arrayBuffer()));
	return true;
}
