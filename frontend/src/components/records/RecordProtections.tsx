"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Header,
  Modal,
  Pagination,
  SpaceBetween,
  StatusIndicator,
  Table,
  TextFilter,
} from "@cloudscape-design/components";

import {
  useRecords,
  useUpdateRecord,
} from "@/hooks/useRecords";

import { DNSRecord } from "@/types/api";

interface Props {
  zoneId: string;
  onNotification: (message: string) => void;
}

export default function RecordProtections({
  zoneId,
  onNotification,
}: Props) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [targetRecord, setTargetRecord] =
    useState<DNSRecord | null>(null);

  const pageSize = 10;

  const records = useRecords(zoneId, {
    search,
    is_protected: true,
    page,
    page_size: pageSize,
  });

  const items = records.data?.items ?? [];

  const selectedRecord = items.find(
    (record) => record.id === selectedId
  );

  const updateRecord = useUpdateRecord(
    zoneId,
    targetRecord?.id ?? ""
  );

  function openConfirmation() {
    if (!selectedRecord) return;

    updateRecord.reset();
    setTargetRecord(selectedRecord);
  }

  async function handleRemoveProtection() {
    if (!targetRecord || updateRecord.isPending) {
      return;
    }

    try {
      await updateRecord.mutateAsync({
        is_protected: false,
      });

      setTargetRecord(null);
      setSelectedId(null);
      setPage(1);

      onNotification(
        "Record protection was successfully removed."
      );
    } catch {
      // Display error inside the modal.
    }
  }

  return (
    <SpaceBetween size="l">

      {records.error && (
        <Alert type="error">
          {records.error.message}
        </Alert>
      )}

      <Table
        variant="container"
        trackBy="id"
        items={items}
        loading={records.isFetching}
        loadingText="Loading protected records"
        selectionType="single"
        resizableColumns

        selectedItems={
          selectedRecord ? [selectedRecord] : []
        }

        onSelectionChange={({ detail }) =>
          setSelectedId(
            detail.selectedItems[0]?.id ?? null
          )
        }

        header={
          <Header
            counter={`(${records.data?.total ?? 0})`}
            description="Manage records protected against accidental modification or deletion."

            actions={
              <SpaceBetween
                direction="horizontal"
                size="xs"
              >
                <Button
                  iconName="refresh"
                  ariaLabel="Refresh protected records"
                  onClick={() => records.refetch()}
                />

                <Button
                  disabled={
                    !selectedRecord ||
                    selectedRecord.is_default
                  }
                  onClick={openConfirmation}
                >
                  Remove record protection
                </Button>
              </SpaceBetween>
            }
          >
            Record protections
          </Header>
        }

        filter={
          <TextFilter
            filteringText={search}
            filteringPlaceholder="Find protected records"
            onChange={({ detail }) => {
              setSearch(detail.filteringText);
              setPage(1);
              setSelectedId(null);
            }}
          />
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
            id: "protection",
            header: "Record protection",
            cell: () => (
              <StatusIndicator type="success">
                Enabled
              </StatusIndicator>
            ),
          },
          {
            id: "comment",
            header: "Comment",
            cell: (record) =>
              record.comment || "-",
          },
          {
            id: "id",
            header: "Record ID",
            cell: (record) => record.id,
          },
        ]}

        pagination={
          <Pagination
            currentPageIndex={page}
            pagesCount={Math.max(
              1,
              Math.ceil(
                (records.data?.total ?? 0) /
                  pageSize
              )
            )}
            onChange={({ detail }) => {
              setPage(detail.currentPageIndex);
              setSelectedId(null);
            }}
          />
        }

        empty={
          <Box textAlign="center" padding="l">
            <SpaceBetween size="s">
              <b>
                {search
                  ? "No matching records"
                  : "No protected records"}
              </b>

              <Box color="text-body-secondary">
                Enable record protection when
                creating or managing DNS records.
              </Box>
            </SpaceBetween>
          </Box>
        }
      />

      <Modal
        visible={!!targetRecord}
        header="Remove record protection"

        onDismiss={() => {
          if (!updateRecord.isPending) {
            setTargetRecord(null);
          }
        }}

        footer={
          <Box float="right">
            <SpaceBetween
              direction="horizontal"
              size="xs"
            >
              <Button
                variant="link"
                disabled={updateRecord.isPending}
                onClick={() =>
                  setTargetRecord(null)
                }
              >
                Cancel
              </Button>

              <Button
                variant="primary"
                loading={updateRecord.isPending}
                disabled={!targetRecord}
                onClick={handleRemoveProtection}
              >
                Remove protection
              </Button>
            </SpaceBetween>
          </Box>
        }
      >
        <SpaceBetween size="m">

          <p>
            Remove record protection from{" "}
            <strong>
              {targetRecord?.name}
            </strong>
            ?
          </p>

          <Alert type="warning">
            After removing protection, this record
            can be modified or deleted.
          </Alert>

          {updateRecord.error && (
            <Alert type="error">
              {updateRecord.error.message}
            </Alert>
          )}

        </SpaceBetween>
      </Modal>

    </SpaceBetween>
  );
}