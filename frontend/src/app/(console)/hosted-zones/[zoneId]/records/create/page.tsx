"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  Header,
  Container,
  SpaceBetween,
  Button,
  Box,
  Alert,
  Spinner,
  ExpandableSection,
  Table,
  Pagination,
} from "@cloudscape-design/components";

import { useZone } from "@/hooks/useZones";

import {
  useCreateRecord,
  useBulkCreateRecords,
  useRecords,
} from "@/hooks/useRecords";

import RecordForm, {
  RecordDraft,
  emptyRecord,
  toRecordInput,
} from "@/components/records/RecordForm";

interface DraftItem {
  id: number;
  draft: RecordDraft;
}

export default function CreateRecordPage() {
  const { zoneId } =
    useParams<{ zoneId: string }>();

  const router = useRouter();

  const zone = useZone(zoneId);

  const createRecord = useCreateRecord(zoneId);
  const bulkCreate = useBulkCreateRecords(zoneId);

  const [drafts, setDrafts] = useState<DraftItem[]>([
    {
      id: 1,
      draft: emptyRecord(),
    },
  ]);

  const [nextId, setNextId] = useState(2);
  const [error, setError] = useState("");

  const [existingExpanded, setExistingExpanded] =
    useState(false);

  const [existingPage, setExistingPage] =
    useState(1);

  const records = useRecords(zoneId, {
    page: existingPage,
    page_size: 10,
  });

  const submitting =
    createRecord.isPending || bulkCreate.isPending;

  function addRecord() {
    setDrafts((previous) => [
      ...previous,
      {
        id: nextId,
        draft: emptyRecord(),
      },
    ]);

    setNextId((previous) => previous + 1);
  }

  function removeRecord(id: number) {
    setDrafts((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  function updateRecord(
    id: number,
    draft: RecordDraft
  ) {
    setDrafts((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, draft }
          : item
      )
    );
  }

  async function handleCreate() {
    setError("");

    try {
      const payload = drafts.map((item, index) => {
        try {
          return toRecordInput(item.draft);
        } catch (error) {
          throw new Error(
            `Record ${index + 1}: ${
              error instanceof Error
                ? error.message
                : "Invalid record"
            }`
          );
        }
      });

      if (payload.length === 1) {
        await createRecord.mutateAsync(payload[0]);
      } else {
        await bulkCreate.mutateAsync(payload);
      }

      router.push(
        `/hosted-zones/${zoneId}?notice=records-created&count=${payload.length}`
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to create records."
      );
    }
  }

  if (zone.isPending) {
    return <Spinner size="large" />;
  }

  if (zone.error || !zone.data) {
    return (
      <Alert type="error">
        {zone.error?.message ??
          "Hosted zone not found"}
      </Alert>
    );
  }

  return (
    <SpaceBetween size="l">

      <Header variant="h1">
        Create record
      </Header>

      {error && (
        <Alert
          type="error"
          header="Unable to create records"
          dismissible
          onDismiss={() => setError("")}
        >
          {error}
        </Alert>
      )}

      <Container
        header={
          <Header variant="h2">
            Quick create record
          </Header>
        }
      >
        <SpaceBetween size="l">

          {drafts.map((item, index) => (
            <RecordForm
              key={item.id}
              index={index}
              domainName={zone.data.domain_name}
              draft={item.draft}
              onChange={(draft) =>
                updateRecord(item.id, draft)
              }
              onRemove={
                drafts.length > 1
                  ? () => removeRecord(item.id)
                  : undefined
              }
            />
          ))}

          <Box float="right">
            <Button
              disabled={submitting}
              onClick={addRecord}
            >
              Add another record
            </Button>
          </Box>

        </SpaceBetween>
      </Container>

      <Box float="right">
        <SpaceBetween
          direction="horizontal"
          size="xs"
        >
          <Button
            variant="link"
            disabled={submitting}
            onClick={() =>
              router.push(`/hosted-zones/${zoneId}`)
            }
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            loading={submitting}
            onClick={handleCreate}
          >
            Create records
          </Button>
        </SpaceBetween>
      </Box>

      <ExpandableSection
        variant="container"
        headerText="View existing records"
        expanded={existingExpanded}
        onChange={({ detail }) =>
          setExistingExpanded(detail.expanded)
        }
      >
        <Table
          items={records.data?.items ?? []}
          loading={records.isFetching}
          loadingText="Loading existing records"
          trackBy="id"
          resizableColumns

          header={
            <Header
              counter={`(${records.data?.total ?? 0})`}
            >
              Existing records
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
              cell: (record) =>
                record.routing_policy,
            },
            {
              id: "value",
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

          pagination={
            <Pagination
              currentPageIndex={existingPage}
              pagesCount={Math.max(
                1,
                Math.ceil(
                  (records.data?.total ?? 0) / 10
                )
              )}
              onChange={({ detail }) =>
                setExistingPage(
                  detail.currentPageIndex
                )
              }
            />
          }

          empty={
            <Box textAlign="center" padding="l">
              {records.error
                ? records.error.message
                : "No existing records"}
            </Box>
          }
        />
      </ExpandableSection>

    </SpaceBetween>
  );
}