"use client";

import { useParams } from "next/navigation";

import {
  Box,
  Button,
  Container,
  Header,
  SpaceBetween,
} from "@cloudscape-design/components";

const SECTIONS: Record<string, string> = {
  "health-checks": "Health checks",
  "profiles": "Profiles",
  "global-resolvers": "Global resolvers",
  "shared-dns-views": "Shared DNS views",
  "vpcs": "VPCs",
  "inbound-endpoints": "Inbound endpoints",
  "outbound-endpoints": "Outbound endpoints",
  "rules": "Rules",
  "query-logging": "Query logging",
  "outposts": "Outposts",
  "registered-domains": "Registered domains",
  "requests": "Requests",
  "traffic-policies": "Traffic policies",
  "policy-records": "Policy records",
  "cidr-collections": "CIDR collections",
  "resolver": "Resolver",
  "dns-firewall": "DNS Firewall",
  "application-recovery-controller":
    "Application Recovery Controller",
};

export default function PlaceholderPage() {
  const params = useParams();

  const section = String(params.section);

  const title =
    SECTIONS[section] ??
    section
      .split("-")
      .map(
        (word) =>
          word.charAt(0).toUpperCase() +
          word.slice(1)
      )
      .join(" ");

  return (
    <SpaceBetween size="l">

      <Header variant="h1">
        {title}
      </Header>

      <Container>
        <Box
          textAlign="center"
          padding={{ vertical: "xxxl" }}
        >
          <SpaceBetween size="m">

            <Box variant="h2">
              Coming soon
            </Box>

            <Box color="text-body-secondary">
              {title} is not implemented in this
              Route 53 simulation.
            </Box>

            <Button href="/hosted-zones">
              Go to hosted zones
            </Button>

          </SpaceBetween>
        </Box>
      </Container>

    </SpaceBetween>
  );
}