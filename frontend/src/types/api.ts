export interface User {
  id: string;
  email: string;
  display_name: string;
}

export interface HostedZone {
  id: string;
  domain_name: string;
  zone_type: "public" | "private";
  comment: string;
  tier: "standard" | "advanced";
  record_count: number;
  created_at: string;
  updated_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface DNSRecord {
  id: string;
  zone_id: string;
  name: string;
  record_type: string;
  values: string[];
  ttl: number;
  routing_policy: string;
  routing_config: Record<string, unknown>;
  set_identifier: string;
  is_default: boolean;
  is_protected: boolean;
  comment: string;
  is_alias: boolean;
  alias_target: string | null;
  health_check_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ZoneTag {
  id: string;
  zone_id: string;
  key: string;
  value: string;
}

export interface HistoryEntry {
  id: string;
  user_id: string;
  zone_id: string;
  resource_id: string;
  resource_type: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
}