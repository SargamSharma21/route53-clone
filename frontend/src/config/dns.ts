export const RECORD_TYPES = [
  { value: "A", label: "A – Routes traffic to an IPv4 address" },
  { value: "AAAA", label: "AAAA – Routes traffic to an IPv6 address" },
  { value: "CNAME", label: "CNAME – Routes traffic to another domain name" },
  { value: "MX", label: "MX – Specifies mail servers" },
  { value: "TXT", label: "TXT – Contains text values" },
  { value: "NS", label: "NS – Specifies name servers" },
  { value: "PTR", label: "PTR – Reverse DNS lookup" },
  { value: "SRV", label: "SRV – Specifies service locations" },
  { value: "CAA", label: "CAA – Certificate authority authorization" },
];

export const ROUTING_POLICIES = [
  { value: "simple", label: "Simple routing" },
  { value: "weighted", label: "Weighted" },
  { value: "geolocation", label: "Geolocation" },
  { value: "latency", label: "Latency" },
  { value: "failover", label: "Failover" },
  { value: "multivalue", label: "Multivalue answer" },
  { value: "ip_based", label: "IP-based" },
  { value: "geoproximity", label: "Geoproximity" },
];

export const TTL_PRESETS = [
  { label: "1m", value: 60 },
  { label: "1h", value: 3600 },
  { label: "1d", value: 86400 },
];

export const RECORD_EXAMPLES: Record<string, string> = {
  A: "192.0.2.1",
  AAAA: "2001:db8::1",
  CNAME: "example.com",
  MX: "10 mail.example.com",
  TXT: '"verification=abc123"',
  NS: "ns1.example.com",
  PTR: "example.com",
  SRV: "10 5 5060 sip.example.com",
  CAA: '0 issue "letsencrypt.org"',
};

export function getRoutingLabel(policy: string) {
  return (
    ROUTING_POLICIES.find(
      (item) => item.value === policy
    )?.label ?? policy
  );
}