"use client";

import {
  Header,
  Container,
  SpaceBetween,
  Button,
} from "@cloudscape-design/components";

export default function DashboardPage() {
  return (
    <SpaceBetween size="l">
      <Header variant="h1">
        Route 53 dashboard
      </Header>

      <Container
        header={<Header variant="h2">Hosted zones</Header>}
      >
        <SpaceBetween size="m">
          Manage your hosted zones and DNS records.

          <Button href="/hosted-zones">
            View hosted zones
          </Button>
        </SpaceBetween>
      </Container>
    </SpaceBetween>
  );
}