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

	const upstream = await fetch(remoteUrl, { signal: AbortSignal.timeout(5000) });

	if (!upstream.ok) {
		response.writeHead(502).end(`Image service error:\n${await upstream.text()}`);
		return true;
	}

	const contentType = upstream.headers.get("content-type") ?? "";
	if (!contentType.toLowerCase().includes("image/svg+xml")) {
		response.writeHead(502).end(`Unexpected image type: ${contentType}`);
		return true;
	}

	response.writeHead(200, {
		"Content-Type": "image/svg+xml; charset=utf-8",
		"Cache-Control": "public, max-age=31536000, immutable",
	});
	response.end(Buffer.from(await upstream.arrayBuffer()));
	return true;
}
