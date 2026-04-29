import { PayloadTooLarge, BadRequest, UnsupportedMediaType } from "./errors.js";
export function readRawBody(req, maxBytes) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let received = 0;
        let settled = false;
        const onData = (chunk) => {
            received += chunk.length;
            if (received > maxBytes) {
                cleanup();
                if (!settled) {
                    settled = true;
                    reject(new PayloadTooLarge(`Request body exceeds ${maxBytes} bytes`));
                }
                return;
            }
            chunks.push(chunk);
        };
        const onEnd = () => {
            cleanup();
            if (!settled) {
                settled = true;
                resolve(Buffer.concat(chunks));
            }
        };
        const onErr = (err) => {
            cleanup();
            if (!settled) {
                settled = true;
                reject(new BadRequest("Failed to read request body", { cause: err }));
            }
        };
        const cleanup = () => {
            req.off("data", onData);
            req.off("end", onEnd);
            req.off("error", onErr);
            req.off("aborted", onErr);
        };
        req.on("data", onData);
        req.on("end", onEnd);
        req.on("error", onErr);
        req.on("aborted", () => onErr(new Error("Request aborted")));
    });
}
export async function parseBody(req, maxBytes) {
    const method = (req.method ?? "GET").toUpperCase();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS")
        return undefined;
    const contentLength = Number(req.headers["content-length"] ?? 0);
    if (Number.isFinite(contentLength) && contentLength === 0 && !req.headers["transfer-encoding"]) {
        return undefined;
    }
    const buf = await readRawBody(req, maxBytes);
    if (buf.length === 0)
        return undefined;
    const ctype = String(req.headers["content-type"] ?? "").toLowerCase();
    if (ctype.includes("application/json")) {
        try {
            return JSON.parse(buf.toString("utf8"));
        }
        catch (err) {
            throw new BadRequest("Invalid JSON body", { cause: err });
        }
    }
    if (ctype.includes("application/x-www-form-urlencoded")) {
        const params = new URLSearchParams(buf.toString("utf8"));
        const out = {};
        for (const [k, v] of params.entries()) {
            const existing = out[k];
            if (existing === undefined) {
                out[k] = v;
            }
            else if (Array.isArray(existing)) {
                existing.push(v);
            }
            else {
                out[k] = [existing, v];
            }
        }
        return out;
    }
    if (ctype.startsWith("text/")) {
        return buf.toString("utf8");
    }
    if (ctype === "" || ctype.includes("application/octet-stream")) {
        return buf;
    }
    throw new UnsupportedMediaType(`Unsupported content-type: ${ctype}`);
}
//# sourceMappingURL=body.js.map