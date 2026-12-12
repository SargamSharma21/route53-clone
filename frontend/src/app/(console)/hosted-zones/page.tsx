"use client";

import { useQuery } from "@tanstack/react-query";

import {
  Header,
  Button,
  Alert,
  Spinner,
} from "@cloudscape-design/components";

import { api } from "@/lib/api";

import {
  HostedZone,
  PaginatedResponse,
} from "@/types/api";

export default function HostedZonesPage() {
  const zones = useQuery({
    queryKey: ["zones"],
    queryFn: () =>
      api<PaginatedResponse<HostedZone>>("/zones"),
  });

  return (
    <div>
      <Header
        variant="h1"
        counter={`(${zones.data?.total ?? 0})`}
        actions={
          <Button variant="primary">
            Create hosted zone
          </Button>
        }
      >
        Hosted zones
      </Header>

      {zones.isPending && <Spinner />}

      {zones.error && (
        <Alert type="error">
          {zones.error.message}
        </Alert>
      )}

      {zones.data?.items.map((zone) => (
        <p key={zone.id}>
          {zone.domain_name} — {zone.record_count} records
        </p>
      ))}
    </div>
  );
}