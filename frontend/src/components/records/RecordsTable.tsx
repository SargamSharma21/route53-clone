"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import DeleteRecordsModal from "@/components/records/DeleteRecordsModal";
import {
  Table,
  Header,
  Button,
  SpaceBetween,
  TextFilter,
  Select,
  Pagination,
  CollectionPreferences,
  Box,
  Alert,
  StatusIndicator,
} from "@cloudscape-design/components";

import { DNSRecord } from "@/types/api";
import { useRecords } from "@/hooks/useRecords";

import {
  RECORD_TYPES,
  ROUTING_POLICIES,
  getRoutingLabel,
} from "@/config/dns";

import RecordDetails from "./RecordDetails";

interface Props {
  zoneId: string;
  onNotification: (message: string) => void;
  onViewHistory: () => void;
}

export default function RecordsTable({
  zoneId,
  onNotification,
  onViewHistory,
}: Props) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [recordType, setRecordType] = useState("");
  const [routingPolicy, setRoutingPolicy] =
    useState("");
  const [deleteVisible, setDeleteVisible] =
  useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedIds, setSelectedIds] =
    useState<string[]>([]);

  const [panelOpen, setPanelOpen] =
    useState(false);

  const [visibleColumns, setVisibleColumns] =
    useState([
      "name",
      "type",
      "routing",
      "identifier",
      "alias",
      "values",
      "ttl",
      "health",
      "evaluate",
      "id",
      "protection",
    ]);

  const records = useRecords(zoneId, {
    search,
    record_type: recordType,
    routing_policy: routingPolicy,
    page,
    page_size: pageSize,
  });

  const items = records.data?.items ?? [];

  const selectedItems = items.filter((record) =>
    selectedIds.includes(record.id)
  );

  const selectedRecord =
    selectedItems.length === 1
      ? selectedItems[0]
      : undefined;
  const canDeleteSelected =
  selectedItems.length > 0 &&
  selectedItems.every(
    (record) =>
      !record.is_default &&
      !record.is_protected
  );
  function resetSelection() {
    setPage(1);
    setSelectedIds([]);
    setPanelOpen(false);
  }

  const columns = [
    {
      id: "name",
      header: "Record name",
      width: 230,
      cell: (record: DNSRecord) => (
        <button
          className="record-name-link"
          onClick={() => {
            setSelectedIds([record.id]);
            setPanelOpen(true);
          }}
        >
          {record.name}
        </button>
      ),
    },
    {
      id: "type",
      header: "Type",
      width: 80,
      cell: (record: DNSRecord) =>
        record.record_type,
    },
    {
      id: "routing",
      header: "Routing policy",
      width: 140,
      cell: (record: DNSRecord) =>
        record.routing_policy === "simple"
          ? "Simple"
          : getRoutingLabel(record.routing_policy),
    },
    {
      id: "identifier",
      header: "Differentiator",
      width: 140,
      cell: (record: DNSRecord) =>
        record.set_identifier || "-",
    },
    {
      id: "alias",
      header: "Alias",
      width: 75,
      cell: (record: DNSRecord) =>
        record.is_alias ? "Yes" : "No",
    },
    {
      id: "values",
      header: "Value/Route traffic to",
      width: 260,
      cell: (record: DNSRecord) => (
        <div className="record-table-values">
          {record.is_alias
            ? record.alias_target
            : record.values.map((value, index) => (
                <div key={index}>{value}</div>
              ))}
        </div>
      ),
    },
    {
      id: "ttl",
      header: "TTL (seconds)",
      width: 130,
      cell: (record: DNSRecord) =>
        record.is_alias ? "-" : record.ttl,
    },
    {
      id: "health",
      header: "Health check",
      width: 150,
      cell: (record: DNSRecord) =>
        record.health_check_id || "-",
    },
    {
      id: "evaluate",
      header: "Evaluate target health",
      width: 180,
      cell: () => "-",
    },
    {
      id: "id",
      header: "Record ID",
      width: 190,
      cell: (record: DNSRecord) => record.id,
    },
    {
      id: "protection",
      header: "Record protection",
      width: 170,
      cell: (record: DNSRecord) =>
        record.is_protected ? (
          <StatusIndicator type="success">
            Protected
          </StatusIndicator>
        ) : (
          "Not protected"
        ),
    },
  ];

  return (
    <div className="records-workspace">

      <div className="records-table-container">

        {records.error && (
          <Alert type="error">
            {records.error.message}
          </Alert>
        )}

        <Table
          variant="container"

          items={items}

          trackBy="id"

          loading={records.isFetching}
          loadingText="Loading records"

          selectionType="multi"
          selectedItems={selectedItems}

          onSelectionChange={({ detail }) => {
            setSelectedIds(
              detail.selectedItems.map(
                (record) => record.id
              )
            );

            setPanelOpen(
              detail.selectedItems.length === 1
            );
          }}

          resizableColumns
          stickyHeader

          columnDefinitions={columns}
          visibleColumns={visibleColumns}

          header={
            <Header
              counter={
                selectedItems.length
                  ? `(${selectedItems.length}/${records.data?.total ?? 0})`
                  : `(${records.data?.total ?? 0})`
              }

              actions={
                <SpaceBetween
                  direction="horizontal"
                  size="xs"
                >

                  <Button
                    iconName="refresh"
                    ariaLabel="Refresh records"
                    onClick={() => records.refetch()}
                  />

                  <Button
                    disabled={!selectedRecord}
                    onClick={() => setPanelOpen(true)}
                  >
                    View details
                  </Button>

                  <Button
                    disabled={!canDeleteSelected}
                    onClick={() => setDeleteVisible(true)}
                    >
                    Delete record
                    </Button>

                  <Button
                    variant="primary"
                    href={`/hosted-zones/${zoneId}/records/create`}
                  >
                    Create record
                  </Button>

                </SpaceBetween>
              }
            >
              Records
            </Header>
          }

          filter={
            <div className="record-filters">

              <div className="record-search">
                <TextFilter
                  filteringText={search}
                  filteringPlaceholder="Search records"
                  onChange={({ detail }) => {
                    setSearch(detail.filteringText);
                    resetSelection();
                  }}
                />
              </div>

              <Select
                selectedOption={{
                  label: recordType || "Type",
                  value: recordType,
                }}

                options={[
                  {
                    label: "All types",
                    value: "",
                  },
                  ...RECORD_TYPES.map((type) => ({
                    label: type.value,
                    value: type.value,
                  })),
                ]}

                onChange={({ detail }) => {
                  setRecordType(
                    detail.selectedOption.value ?? ""
                  );
                  resetSelection();
                }}
              />

              <Select
                selectedOption={{
                  label: routingPolicy
                    ? getRoutingLabel(routingPolicy)
                    : "Routing policy",
                  value: routingPolicy,
                }}

                options={[
                  {
                    label: "All routing policies",
                    value: "",
                  },
                  ...ROUTING_POLICIES,
                ]}

                onChange={({ detail }) => {
                  setRoutingPolicy(
                    detail.selectedOption.value ?? ""
                  );
                  resetSelection();
                }}
              />

            </div>
          }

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
                setSelectedIds([]);
                setPanelOpen(false);
              }}
            />
          }

          preferences={
            <CollectionPreferences
              title="Preferences"
              confirmLabel="Confirm"
              cancelLabel="Cancel"

              preferences={{
                pageSize,
                visibleContent: visibleColumns,
              }}

              onConfirm={({ detail }) => {
                setPageSize(detail.pageSize ?? 10);

                setVisibleColumns([
                ...(detail.visibleContent ?? visibleColumns),
                ]);
                resetSelection();
              }}

              pageSizePreference={{
                title: "Page size",
                options: [
                  { value: 10, label: "10 records" },
                  { value: 25, label: "25 records" },
                  { value: 50, label: "50 records" },
                  { value: 100, label: "100 records" },
                ],
              }}

              visibleContentPreference={{
                title: "Visible columns",
                options: [
                  {
                    label: "Record properties",
                    options: columns.map((column) => ({
                      id: column.id,
                      label: column.header,
                    })),
                  },
                ],
              }}
            />
          }

          empty={
            <Box textAlign="center" padding="l">
              <SpaceBetween size="m">

                <b>No records found</b>

                <Button
                  onClick={() => {
                    setSearch("");
                    setRecordType("");
                    setRoutingPolicy("");
                    resetSelection();
                  }}
                >
                  Clear filters
                </Button>

              </SpaceBetween>
            </Box>
          }
        />

      </div>

      {panelOpen && selectedRecord && (
        <RecordDetails
          key={selectedRecord.id}
          zoneId={zoneId}
          record={selectedRecord}
          onClose={() => setPanelOpen(false)}
          onNotification={onNotification}
          onViewHistory={onViewHistory}
        />
      )}
    {deleteVisible && (
    <DeleteRecordsModal
        zoneId={zoneId}
        records={selectedItems}
        visible={deleteVisible}
        onDismiss={() =>
        setDeleteVisible(false)
        }
        onSuccess={(message) => {
        setSelectedIds([]);
        setPanelOpen(false);
        setPage(1);
        onNotification(message);
        }}
    />
    )}
    </div>
  );
}