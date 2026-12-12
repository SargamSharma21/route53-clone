"use client";

import { useState } from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";
import ZoneTags from "@/components/zones/ZoneTags";
import RecordsTable from "@/components/records/RecordsTable";
import ChangeHistory from "@/components/zones/ChangeHistory";
import RecordProtections from "@/components/records/RecordProtections";

import {
  Header,
  Button,
  SpaceBetween,
  ExpandableSection,
  ColumnLayout,
  Tabs,
  Container,
  Box,
  Alert,
  Spinner,
  Modal,
  Input,
  Flashbar,
} from "@cloudscape-design/components";

import {
  useZone,
  useDeleteZone,
} from "@/hooks/useZones";

export default function HostedZoneDetailsPage() {
  const { zoneId } = useParams<{ zoneId: string }>();

  const router = useRouter();

  const zone = useZone(zoneId);
  const deleteZone = useDeleteZone();

  const [activeTab, setActiveTab] = useState("records");
  const [expanded, setExpanded] = useState(true);
  const [notification, setNotification] = useState("");
  const searchParams = useSearchParams();

    const notice = searchParams.get("notice");
    const count = searchParams.get("count");

    let urlNotification = "";

    if (notice === "records-created") {
    urlNotification =
        count === "1"
        ? "The record was successfully created."
        : `${count ?? "Multiple"} records were successfully created.`;
    } else if (notice === "record-updated") {
    urlNotification =
        "The record was successfully updated.";
    } else if (searchParams.get("created") === "true") {
    urlNotification =
        "The hosted zone was successfully created.";
    } else if (searchParams.get("updated") === "true") {
    urlNotification =
        "The hosted zone was successfully updated.";
    }

    const displayedNotification =
    notification || urlNotification;

    function dismissNotification() {
    setNotification("");

    router.replace(`/hosted-zones/${zoneId}`, {
        scroll: false,
    });
    }
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [confirmation, setConfirmation] = useState("");

  // Delete hosted zone
  async function handleDelete() {
    try {
      await deleteZone.mutateAsync(zoneId);
      router.push("/hosted-zones");
    } catch {
      // Display error in modal.
    }
  }

  // Loading state
  if (zone.isPending) {
    return <Spinner size="large" />;
  }

  // Error state
  if (zone.error || !zone.data) {
    return (
      <Alert type="error">
        {zone.error?.message ?? "Hosted zone not found"}
      </Alert>
    );
  }

  const data = zone.data;

  // Reusable hosted zone property
  function detail(label: string, value: string | number) {
    return (
      <div>
        <Box variant="awsui-key-label">{label}</Box>
        <div>{value}</div>
      </div>
    );
  }

  // Placeholder for upcoming features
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

      {/* Success notifications */}
      {displayedNotification && (
        <Flashbar
            items={[
            {
                type: "success",
                content: displayedNotification,
                dismissible: true,
                onDismiss: dismissNotification,
                id: "record-notification",
            },
            ]}
        />
        )}

      {/* Hosted zone heading */}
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

      {/* Hosted zone details */}
      <ExpandableSection
        variant="container"
        expanded={expanded}
        onChange={({ detail }) =>
          setExpanded(detail.expanded)
        }
        headerText="Hosted zone details"
        headerActions={
          <Button href={`/hosted-zones/${zoneId}/edit`}>
            Edit hosted zone
          </Button>
        }
      >
        <ColumnLayout columns={3} variant="text-grid">

          <SpaceBetween size="l">
            {detail("Hosted zone name", data.domain_name)}

            {detail(
              "Type",
              data.zone_type === "public"
                ? "Public"
                : "Private"
            )}
          </SpaceBetween>

          <SpaceBetween size="l">
            {detail("Hosted zone ID", data.id)}
            {detail("Record count", data.record_count)}
          </SpaceBetween>

          <SpaceBetween size="l">
            {detail(
              "Tier",
              data.tier === "standard"
                ? "Standard"
                : "Advanced"
            )}

            {detail("Description", data.comment || "-")}
          </SpaceBetween>

        </ColumnLayout>
      </ExpandableSection>

      {/* Hosted zone management tabs */}
      <Tabs
        activeTabId={activeTab}
        onChange={({ detail }) =>
          setActiveTab(detail.activeTabId)
        }
        tabs={[
          {
            id: "records",
            label: `Records (${data.record_count})`,
            content: (
              <RecordsTable
                zoneId={zoneId}
                onNotification={setNotification}
                onViewHistory={() => setActiveTab("history")}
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
            content: (
                <ChangeHistory zoneId={zoneId} />
            ),
          },
          {
            id: "protection",
            label: "Record protections",
            content: (
                <RecordProtections
                zoneId={zoneId}
                onNotification={setNotification}
                />
            ),
            },
          {
            id: "tags",
            label: "Tags",
            content: (
                <ZoneTags
                zoneId={zoneId}
                onNotification={setNotification}
                />
            ),
            },
        ]}
      />

      {/* Delete hosted zone confirmation modal */}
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