export const MODEL_CACHE = 'turaco-models-v1';
export async function openModelCache() {
    try {
        return await caches.open(MODEL_CACHE);
    } catch  {
        return undefined;
    }
}
export async function readModelAsset(asset, progress, dependencies) {
    const { cache, fetch: request } = dependencies;
    let response;
    try {
        response = await cache?.match(asset.url);
    } catch  {}
    if (response) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length === asset.bytes) {
            progress({
                bytes: bytes.length,
                cached: true
            });
            return {
                bytes,
                saved: true
            };
        }
        try {
            await cache?.delete(asset.url);
        } catch  {}
    }
    try {
        response = await request(asset.url, {
            credentials: 'omit'
        });
    } catch  {
        throw new Error('Please check your internet connection and try again. Files already saved will be reused.');
    }
    if (!response.ok || !response.body) throw new Error('The download was interrupted. Check your connection and try again. Files already saved will be reused.');
    const reader = response.body.getReader();
    const bytes = new Uint8Array(asset.bytes);
    let offset = 0;
    while(true){
        const { done, value } = await reader.read();
        if (done) break;
        if (offset + value.length > asset.bytes) {
            await reader.cancel();
            throw new Error('The voice download could not be verified. Please try again.');
        }
        bytes.set(value, offset);
        offset += value.length;
        progress({
            bytes: value.length,
            cached: false
        });
    }
    if (offset !== asset.bytes) throw new Error('The download was interrupted. Check your connection and try again.');
    let saved = false;
    if (cache) {
        try {
            await cache.put(asset.url, new Response(bytes.slice().buffer, {
                headers: {
                    'Content-Type': 'application/octet-stream',
                    'Content-Length': String(bytes.length),
                    'X-Turaco-Complete': String(bytes.length)
                }
            }));
            saved = true;
        } catch  {}
    }
    return {
        bytes,
        saved
    };
}
export async function hasSavedModel(assets) {
    const cache = await openModelCache();
    if (!cache) return false;
    try {
        const entries = await Promise.all(assets.map((asset)=>cache.match(asset.url)));
        return entries.every((entry, i)=>entry?.headers.get('X-Turaco-Complete') === String(assets[i].bytes));
    } catch  {
        return false;
    }
}
