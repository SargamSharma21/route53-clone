"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import {
  Header,
  Button,
  SpaceBetween,
  ExpandableSection,
  ColumnLayout,
  Tabs,
  Table,
  Container,
  Box,
  Alert,
  Spinner,
  Modal,
  Input,
} from "@cloudscape-design/components";

import {
  useZone,
  useDeleteZone,
} from "@/hooks/useZones";

import { api } from "@/lib/api";

import {
  DNSRecord,
  PaginatedResponse,
} from "@/types/api";

export default function HostedZoneDetailsPage() {
  const { zoneId } = useParams<{ zoneId: string }>();

  const router = useRouter();

  const zone = useZone(zoneId);
  const deleteZone = useDeleteZone();

  const [activeTab, setActiveTab] = useState("records");
  const [expanded, setExpanded] = useState(true);

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  const records = useQuery({
    queryKey: ["records", zoneId],
    queryFn: () =>
      api<PaginatedResponse<DNSRecord>>(
        `/zones/${zoneId}/records?page_size=100`
      ),
    enabled: Boolean(zone.data),
  });

  async function handleDelete() {
    try {
      await deleteZone.mutateAsync(zoneId);
      router.push("/hosted-zones");
    } catch {
      // Display error in modal.
    }
  }

  if (zone.isPending) {
    return <Spinner size="large" />;
  }

  if (zone.error || !zone.data) {
    return (
      <Alert type="error">
        {zone.error?.message ?? "Hosted zone not found"}
      </Alert>
    );
  }

  const data = zone.data;

  function detail(label: string, value: string | number) {
    return (
      <div>
        <Box variant="awsui-key-label">{label}</Box>
        <div>{value}</div>
      </div>
    );
  }

  function placeholder(title: string) {
    return (
      <Container header={<Header>{title}</Header>}>
        <Box textAlign="center" padding="l">
          Coming soon
        </Box>
      </Container>
    );
  }

  return (
    <SpaceBetween size="l">

      <Header
        variant="h1"
        actions={
          <Button
            onClick={() => {
              deleteZone.reset();
              setConfirmation("");
              setDeleteVisible(true);
            }}
          >
            Delete hosted zone
          </Button>
        }
      >
        {data.domain_name}
      </Header>

      <ExpandableSection
        variant="container"
        expanded={expanded}
        onChange={({ detail }) =>
          setExpanded(detail.expanded)
        }
        headerText="Hosted zone details"
        headerActions={
          <Button
            href={`/hosted-zones/${zoneId}/edit`}
          >
            Edit hosted zone
          </Button>
        }
      >
        <ColumnLayout columns={3} variant="text-grid">

          <SpaceBetween size="l">
            {detail("Hosted zone name", data.domain_name)}
            {detail("Type", data.zone_type === "public" ? "Public" : "Private")}
          </SpaceBetween>

          <SpaceBetween size="l">
            {detail("Hosted zone ID", data.id)}
            {detail("Record count", data.record_count)}
          </SpaceBetween>

          <SpaceBetween size="l">
            {detail("Tier", data.tier === "standard" ? "Standard" : "Advanced")}
            {detail("Description", data.comment || "-")}
          </SpaceBetween>

        </ColumnLayout>
      </ExpandableSection>

      <Tabs
        activeTabId={activeTab}
        onChange={({ detail }) =>
          setActiveTab(detail.activeTabId)
        }
        tabs={[
          {
            id: "records",
            label: "Records",
            content: (
              <Table
                items={records.data?.items ?? []}
                loading={records.isFetching}
                loadingText="Loading records"
                trackBy="id"

                header={
                  <Header
                    counter={`(${records.data?.total ?? 0})`}
                    actions={
                      <Button
                        variant="primary"
                        disabled
                      >
                        Create record
                      </Button>
                    }
                  >
                    Records
                  </Header>
                }

                columnDefinitions={[
                  {
                    id: "name",
                    header: "Record name",
                    cell: (record) => record.name,
                  },
                  {
                    id: "type",
                    header: "Type",
                    cell: (record) => record.record_type,
                  },
                  {
                    id: "routing",
                    header: "Routing policy",
                    cell: (record) => record.routing_policy,
                  },
                  {
                    id: "alias",
                    header: "Alias",
                    cell: (record) =>
                      record.is_alias ? "Yes" : "No",
                  },
                  {
                    id: "values",
                    header: "Value/Route traffic to",
                    cell: (record) =>
                      record.is_alias
                        ? record.alias_target
                        : record.values.join(", "),
                  },
                  {
                    id: "ttl",
                    header: "TTL (seconds)",
                    cell: (record) =>
                      record.is_alias ? "-" : record.ttl,
                  },
                ]}

                empty={
                  <Box textAlign="center" padding="l">
                    {records.error
                      ? records.error.message
                      : "No records"}
                  </Box>
                }
              />
            ),
          },
          {
            id: "recovery",
            label: "Accelerated recovery",
            content: placeholder("Accelerated recovery"),
          },
          {
            id: "dnssec",
            label: "DNSSEC signing",
            content: placeholder("DNSSEC signing"),
          },
          {
            id: "guardrails",
            label: "Change guardrails",
            content: placeholder("Change guardrails"),
          },
          {
            id: "history",
            label: "Change history",
            content: placeholder("Change history"),
          },
          {
            id: "protection",
            label: "Record protections",
            content: placeholder("Record protections"),
          },
          {
            id: "tags",
            label: "Tags",
            content: placeholder("Tags"),
          },
        ]}
      />

      <Modal
        visible={deleteVisible}
        header="Delete hosted zone"
        onDismiss={() => {
          if (!deleteZone.isPending) {
            setDeleteVisible(false);
          }
        }}
        footer={
          <Box float="right">
            <SpaceBetween direction="horizontal" size="xs">

              <Button
                variant="link"
                disabled={deleteZone.isPending}
                onClick={() => setDeleteVisible(false)}
              >
                Cancel
              </Button>

              <Button
                variant="primary"
                disabled={confirmation !== "delete"}
                loading={deleteZone.isPending}
                onClick={handleDelete}
              >
                Delete hosted zone
              </Button>

            </SpaceBetween>
          </Box>
        }
      >
        <SpaceBetween size="m">

          <Alert type="warning">
            This action cannot be undone.
          </Alert>

          <p>
            Delete <strong>{data.domain_name}</strong>?
          </p>

          <p>Enter delete to confirm.</p>

          <Input
            value={confirmation}
            onChange={({ detail }) =>
              setConfirmation(detail.value)
            }
          />

          {deleteZone.error && (
            <Alert type="error">
              {deleteZone.error.message}
            </Alert>
          )}

        </SpaceBetween>
      </Modal>

    </SpaceBetween>
  );
}