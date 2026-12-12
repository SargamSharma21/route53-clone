"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Table,
  Header,
  Button,
  SpaceBetween,
  TextFilter,
  Pagination,
  Select,
  Modal,
  Box,
  Alert,
  Flashbar,
  Input,
} from "@cloudscape-design/components";

import {
  useZones,
  useDeleteZone,
} from "@/hooks/useZones";

import { HostedZone } from "@/types/api";

export default function HostedZonesPage() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [zoneType, setZoneType] = useState("");
  const [tier, setTier] = useState("");
  const [page, setPage] = useState(1);

  const [selectedItems, setSelectedItems] =
    useState<HostedZone[]>([]);

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [notification, setNotification] = useState("");

  const pageSize = 10;

  const zones = useZones({
    search,
    zone_type: zoneType,
    tier,
    page,
    page_size: pageSize,
  });

  const deleteZone = useDeleteZone();

  const selected = selectedItems[0];

  function resetSelection() {
    setPage(1);
    setSelectedItems([]);
  }

  async function handleDelete() {
    if (!selected) return;

    try {
      await deleteZone.mutateAsync(selected.id);

      setNotification(
        `Successfully deleted hosted zone ${selected.domain_name}.`
      );

      setDeleteVisible(false);
      setConfirmation("");
      resetSelection();
    } catch {
      // Mutation error is displayed inside the modal.
    }
  }

  return (
    <SpaceBetween size="l">

      {notification && (
        <Flashbar
          items={[
            {
              type: "success",
              content: notification,
              dismissible: true,
              onDismiss: () => setNotification(""),
              id: "zone-notification",
            },
          ]}
        />
      )}

      {zones.error && (
        <Alert type="error">
          {zones.error.message}
        </Alert>
      )}

      <Table
        variant="container"

        items={zones.data?.items ?? []}

        loading={zones.isFetching}
        loadingText="Loading hosted zones"

        trackBy="id"

        selectionType="single"
        selectedItems={selectedItems}

        onSelectionChange={({ detail }) =>
          setSelectedItems(detail.selectedItems)
        }

        resizableColumns

        header={
          <Header
            variant="h1"
            counter={`(${zones.data?.total ?? 0})`}
            actions={
              <SpaceBetween direction="horizontal" size="xs">

                <Button
                  iconName="refresh"
                  ariaLabel="Refresh hosted zones"
                  onClick={() => zones.refetch()}
                />

                <Button
                  disabled={!selected}
                  onClick={() =>
                    router.push(
                      `/hosted-zones/${selected.id}`
                    )
                  }
                >
                  View details
                </Button>

                <Button
                  disabled={!selected}
                  onClick={() => {
                    deleteZone.reset();
                    setConfirmation("");
                    setDeleteVisible(true);
                  }}
                >
                  Delete
                </Button>

                <Button
                  variant="primary"
                  href="/hosted-zones/create"
                >
                  Create hosted zone
                </Button>

              </SpaceBetween>
            }
          >
            Hosted zones
          </Header>
        }

        filter={
          <SpaceBetween direction="horizontal" size="xs">

            <TextFilter
              filteringText={search}
              filteringPlaceholder="Find hosted zones"
              onChange={({ detail }) => {
                setSearch(detail.filteringText);
                resetSelection();
              }}
            />

            <Select
              selectedOption={{
                label: zoneType
                  ? zoneType === "public"
                    ? "Public"
                    : "Private"
                  : "All types",
                value: zoneType,
              }}
              options={[
                { label: "All types", value: "" },
                { label: "Public", value: "public" },
                { label: "Private", value: "private" },
              ]}
              onChange={({ detail }) => {
                setZoneType(detail.selectedOption.value ?? "");
                resetSelection();
              }}
            />

            <Select
              selectedOption={{
                label: tier
                  ? tier === "standard"
                    ? "Standard"
                    : "Advanced"
                  : "All tiers",
                value: tier,
              }}
              options={[
                { label: "All tiers", value: "" },
                { label: "Standard", value: "standard" },
                { label: "Advanced", value: "advanced" },
              ]}
              onChange={({ detail }) => {
                setTier(detail.selectedOption.value ?? "");
                resetSelection();
              }}
            />

          </SpaceBetween>
        }

        pagination={
          <Pagination
            currentPageIndex={page}
            pagesCount={Math.max(
              1,
              Math.ceil(
                (zones.data?.total ?? 0) / pageSize
              )
            )}
            onChange={({ detail }) => {
              setPage(detail.currentPageIndex);
              setSelectedItems([]);
            }}
          />
        }

        columnDefinitions={[
          {
            id: "domain_name",
            header: "Hosted zone name",
            cell: (zone) => (
              <Link
                className="aws-resource-link"
                href={`/hosted-zones/${zone.id}`}
              >
                {zone.domain_name}
              </Link>
            ),
            width: 240,
          },
          {
            id: "zone_type",
            header: "Type",
            cell: (zone) =>
              zone.zone_type === "public"
                ? "Public"
                : "Private",
            width: 100,
          },
          {
            id: "tier",
            header: "Tier",
            cell: (zone) =>
              zone.tier === "standard"
                ? "Standard"
                : "Advanced",
            width: 110,
          },
          {
            id: "record_count",
            header: "Record count",
            cell: (zone) => zone.record_count,
            width: 130,
          },
          {
            id: "comment",
            header: "Description",
            cell: (zone) => zone.comment || "-",
            width: 220,
          },
          {
            id: "id",
            header: "Hosted zone ID",
            cell: (zone) => zone.id,
            width: 200,
          },
        ]}

        empty={
          <Box textAlign="center" padding="l">
            <SpaceBetween size="m">
              <b>No hosted zones</b>

              {search || zoneType || tier ? (
                <>
                  No hosted zones match your filters.

                  <Button
                    onClick={() => {
                      setSearch("");
                      setZoneType("");
                      setTier("");
                      resetSelection();
                    }}
                  >
                    Clear filters
                  </Button>
                </>
              ) : (
                <Button href="/hosted-zones/create">
                  Create hosted zone
                </Button>
              )}
            </SpaceBetween>
          </Box>
        }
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
                loading={deleteZone.isPending}
                disabled={confirmation !== "delete"}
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
            Deleting a hosted zone cannot be undone.
          </Alert>

          <p>
            Delete hosted zone{" "}
            <strong>{selected?.domain_name}</strong>?
          </p>

          <p>
            All non-default records must be removed before
            deleting this hosted zone.
          </p>

          <p>To confirm, enter delete.</p>

          <Input
            value={confirmation}
            placeholder="delete"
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