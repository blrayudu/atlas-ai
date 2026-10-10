import type { DiscoverySourceAdapter } from "./adapter";

const adapters = new Map<string, DiscoverySourceAdapter>();

export function registerDiscoverySource(adapter: DiscoverySourceAdapter): DiscoverySourceAdapter {
  adapters.set(adapter.id, adapter);
  return adapter;
}

export function getDiscoverySource(sourceId: string): DiscoverySourceAdapter | undefined {
  return adapters.get(sourceId);
}

export function listDiscoverySources(): DiscoverySourceAdapter[] {
  return Array.from(adapters.values());
}

export function clearDiscoverySources() {
  adapters.clear();
}
