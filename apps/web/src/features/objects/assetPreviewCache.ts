/**
 * In-memory preview cache to provide instantaneous zero-latency image loading
 * and resilience against pending server uploads or browser refreshes.
 */
export const localAssetPreviewCache = new Map<string, string>();
