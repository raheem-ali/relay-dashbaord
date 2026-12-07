export const NETWORKS: Record<string, number> = { X: 280, LinkedIn: 3000, Instagram: 2200, Facebook: 5000, TikTok: 2200 };
export const NETWORK_NAMES = Object.keys(NETWORKS);
export const STATUSES = ["draft", "pending", "scheduled", "published", "rejected", "failed"] as const;
