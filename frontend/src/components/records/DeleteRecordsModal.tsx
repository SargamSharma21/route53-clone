"use client";

import { useState } from "react";

import {
  Modal,
  Box,
  Button,
  SpaceBetween,
  Alert,
  Table,
  Header,
  TextFilter,
} from "@cloudscape-design/components";

import { DNSRecord } from "@/types/api";

import {
  useBulkDeleteRecords,
} from "@/hooks/useRecords";

interface Props {
  zoneId: string;
  records: DNSRecord[];
  visible: boolean;
  onDismiss: () => void;
  onSuccess: (message: string) => void;
}

export default function DeleteRecordsModal({
  zoneId,
  records,
  visible,
  onDismiss,
  onSuccess,
}: Props) {
  const deleteRecords = useBulkDeleteRecords(zoneId);

  const [search, setSearch] = useState("");

  const blockedRecords = records.filter(
    (record) =>
      record.is_default || record.is_protected
  );

  const filteredRecords = records.filter(
    (record) =>
      `${record.name} ${record.record_type} ${
        record.is_alias
          ? record.alias_target ?? ""
          : record.values.join(" ")
      }`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const canDelete =
    records.length > 0 &&
    blockedRecords.length === 0;

  function handleDismiss() {
    if (deleteRecords.isPending) return;

    setSearch("");
    deleteRecords.reset();
    onDismiss();
  }

  async function handleDelete() {
    if (!canDelete || deleteRecords.isPending) {
      return;
    }

    try {
      const ids = records.map(
        (record) => record.id
      );

      await deleteRecords.mutateAsync(ids);

      setSearch("");

      onSuccess(
        ids.length === 1
          ? "The record was successfully deleted."
          : `${ids.length} records were successfully deleted.`
      );

      onDismiss();
    } catch {
      // Error displayed inside the modal.
    }
  }

  return (
    <Modal
      visible={visible}
      size="large"
      header="Delete records"
      onDismiss={handleDismiss}
      closeAriaLabel="Close delete records dialog"
      footer={
        <Box float="right">
          <SpaceBetween
            direction="horizontal"
            size="xs"
          >
            <Button
              variant="link"
              disabled={deleteRecords.isPending}
              onClick={handleDismiss}
            >
              Cancel
            </Button>

            <Button
              variant="primary"
              disabled={!canDelete}
              loading={deleteRecords.isPending}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </SpaceBetween>
        </Box>
      }
    >
      <SpaceBetween size="m">

        <p>
          Are you sure you want to delete the
          following records?
        </p>

        <Alert type="warning">
          This action cannot be undone.
          The selected records will be permanently
          removed from this hosted zone.
        </Alert>

        {blockedRecords.length > 0 && (
          <Alert
            type="error"
            header="Records cannot be deleted"
          >
            Default records cannot be deleted.
            Remove record protection from protected
            records before attempting deletion.
          </Alert>
        )}

        <Table
          variant="embedded"
          trackBy="id"
          items={filteredRecords}
          header={
            <Header counter={`(${records.length})`}>
              Records
            </Header>
          }
          filter={
            <TextFilter
              filteringText={search}
              filteringPlaceholder="Find records"
              onChange={({ detail }) =>
                setSearch(detail.filteringText)
              }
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
              cell: (record) =>
                record.record_type,
            },
            {
              id: "value",
              header: "Value/Route traffic to",
              cell: (record) =>
                record.is_alias
                  ? record.alias_target ?? "-"
                  : record.values.join(", "),
            },
          ]}
          empty={
            <Box
              textAlign="center"
              padding="m"
            >
              No matching records
            </Box>
          }
        />

        {deleteRecords.error && (
          <Alert
            type="error"
            header="Unable to delete records"
          >
            {deleteRecords.error.message}
          </Alert>
        )}

      </SpaceBetween>
    </Modal>
  );
}