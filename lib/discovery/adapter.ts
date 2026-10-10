import type {
  DiscoveryCandidate,
  DiscoveryRequest,
  DiscoverySourceCapabilities,
  DiscoverySourceHealth,
} from "./types";

export interface DiscoverySourceAdapter {
  readonly id: string;
  readonly name: string;
  readonly capabilities: DiscoverySourceCapabilities;

  health(): Promise<DiscoverySourceHealth>;
  discover(request: DiscoveryRequest): Promise<DiscoveryCandidate[]>;
}
