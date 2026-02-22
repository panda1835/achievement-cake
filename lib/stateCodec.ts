import { defaultCakeState } from "./defaultState";
import { CakeState } from "./types";
import { validateCakeState } from "./validate";

const PARAM_KEY = "s";

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string) {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(base64 + padding);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function gzip(bytes: Uint8Array) {
  if (typeof CompressionStream === "undefined") return null;
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  await writer.write(bytes as unknown as BufferSource);
  await writer.close();
  const compressed = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(compressed);
}

async function gunzip(bytes: Uint8Array) {
  if (typeof DecompressionStream === "undefined") return null;
  const ds = new DecompressionStream("gzip");
  const writer = ds.writable.getWriter();
  await writer.write(bytes as unknown as BufferSource);
  await writer.close();
  const decompressed = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(decompressed);
}

export async function encodeState(state: CakeState) {
  const json = JSON.stringify(state);
  const raw = new TextEncoder().encode(json);
  const compressed = await gzip(raw);
  if (compressed) return `g:${bytesToBase64Url(compressed)}`;
  return `r:${bytesToBase64Url(raw)}`;
}

export async function decodePayload(payload: string) {
  try {
    const [kind, encoded] = payload.split(":", 2);
    if (!kind || !encoded) return null;

    const source = base64UrlToBytes(encoded);
    const decodedBytes =
      kind === "g"
        ? await gunzip(source)
        : kind === "r"
          ? source
          : null;

    if (!decodedBytes) return null;
    const json = new TextDecoder().decode(decodedBytes);
    const parsed: unknown = JSON.parse(json);
    return validateCakeState(parsed);
  } catch {
    return null;
  }
}

export async function decodeFromHash(hash: string) {
  if (!hash.startsWith("#")) return null;
  const params = new URLSearchParams(hash.slice(1));
  const payload = params.get(PARAM_KEY);
  if (!payload) return null;
  return decodePayload(payload);
}

export async function encodeToHash(state: CakeState) {
  const payload = await encodeState(state);
  const params = new URLSearchParams();
  params.set(PARAM_KEY, payload);
  return `#${params.toString()}`;
}

export function fallbackState() {
  return defaultCakeState();
}
