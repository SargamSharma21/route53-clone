"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Header,
  Modal,
  Pagination,
  Select,
  SpaceBetween,
  StatusIndicator,
  Table,
  TextFilter,
  ColumnLayout,
} from "@cloudscape-design/components";

import { useHistory } from "@/hooks/useHistory";
import { HistoryEntry } from "@/types/api";

interface Props {
  zoneId: string;
}

const ACTION_OPTIONS = [
  { label: "All actions", value: "" },
  { label: "Create", value: "CREATE" },
  { label: "Update", value: "UPDATE" },
  { label: "Delete", value: "DELETE" },
];

const RESOURCE_OPTIONS = [
  { label: "All resources", value: "" },
  { label: "Hosted zone", value: "hosted_zone" },
  { label: "DNS record", value: "dns_record" },
  { label: "Tag", value: "zone_tag" },
];

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

function actionStatus(action: string) {
  switch (action.toUpperCase()) {
    case "CREATE":
      return (
        <StatusIndicator type="success">
          Create
        </StatusIndicator>
      );

    case "UPDATE":
      return (
        <StatusIndicator type="info">
          Update
        </StatusIndicator>
      );

    case "DELETE":
      return (
        <StatusIndicator type="error">
          Delete
        </StatusIndicator>
      );

    default:
      return action;
  }
}

export default function ChangeHistory({
  zoneId,
}: Props) {
  const [action, setAction] = useState("");
  const [resourceType, setResourceType] =
    useState("");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedEntry, setSelectedEntry] =
    useState<HistoryEntry | null>(null);

  const pageSize = 10;

  const history = useHistory({
    zone_id: zoneId,
    action,
    resource_type: resourceType,
    page,
    page_size: pageSize,
  });

  const items = history.data?.items ?? [];

  const filteredItems = items.filter((entry) =>
    [
      entry.resource_id,
      entry.resource_type,
      entry.action,
      JSON.stringify(entry.details),
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <SpaceBetween size="l">

      {history.error && (
        <Alert type="error">
          {history.error.message}
        </Alert>
      )}

      <Table
        variant="container"
        trackBy="id"
        items={filteredItems}
        loading={history.isFetching}
        loadingText="Loading change history"
        resizableColumns

        header={
          <Header
            counter={`(${history.data?.total ?? 0})`}
            description="View changes made to this hosted zone and its resources."
            actions={
              <Button
                iconName="refresh"
                ariaLabel="Refresh change history"
                onClick={() => history.refetch()}
              />
            }
          >
            Change history
          </Header>
        }

        filter={
          <div className="history-filters">

            <div className="history-search">
              <TextFilter
                filteringText={search}
                filteringPlaceholder="Find changes on this page"
                onChange={({ detail }) =>
                  setSearch(detail.filteringText)
                }
              />
            </div>

            <Select
              selectedOption={
                ACTION_OPTIONS.find(
                  (option) =>
                    option.value === action
                ) ?? ACTION_OPTIONS[0]
              }
              options={ACTION_OPTIONS}
              onChange={({ detail }) => {
                setAction(
                  detail.selectedOption.value ?? ""
                );
                setPage(1);
              }}
            />

            <Select
              selectedOption={
                RESOURCE_OPTIONS.find(
                  (option) =>
                    option.value === resourceType
                ) ?? RESOURCE_OPTIONS[0]
              }
              options={RESOURCE_OPTIONS}
              onChange={({ detail }) => {
                setResourceType(
                  detail.selectedOption.value ?? ""
                );
                setPage(1);
              }}
            />

          </div>
        }

        columnDefinitions={[
          {
            id: "time",
            header: "Change time",
            cell: (entry) =>
              formatDate(entry.created_at),
          },
          {
            id: "action",
            header: "Action",
            cell: (entry) =>
              actionStatus(entry.action),
          },
          {
            id: "resource",
            header: "Resource type",
            cell: (entry) =>
              entry.resource_type,
          },
          {
            id: "resource_id",
            header: "Resource ID",
            cell: (entry) =>
              entry.resource_id,
          },
          {
            id: "details",
            header: "Details",
            cell: (entry) => (
              <button
                className="record-name-link"
                onClick={() =>
                  setSelectedEntry(entry)
                }
              >
                View details
              </button>
            ),
          },
        ]}

        pagination={
          <Pagination
            currentPageIndex={page}
            pagesCount={Math.max(
              1,
              Math.ceil(
                (history.data?.total ?? 0) /
                  pageSize
              )
            )}
            onChange={({ detail }) => {
              setPage(detail.currentPageIndex);
              setSearch("");
            }}
          />
        }

        empty={
          <Box textAlign="center" padding="l">
            <SpaceBetween size="s">
              <b>No changes found</b>

              <Box color="text-body-secondary">
                Changes to hosted zones, records
                and tags will appear here.
              </Box>
            </SpaceBetween>
          </Box>
        }
      />

      <Modal
        visible={!!selectedEntry}
        header="Change details"
        size="large"
        onDismiss={() => setSelectedEntry(null)}

        footer={
          <Box float="right">
            <Button
              variant="primary"
              onClick={() =>
                setSelectedEntry(null)
              }
            >
              Close
            </Button>
          </Box>
        }
      >
        {selectedEntry && (
          <SpaceBetween size="l">

            <ColumnLayout
              columns={2}
              variant="text-grid"
            >
              <div>
                <Box variant="awsui-key-label">
                  Change ID
                </Box>
                {selectedEntry.id}
              </div>

              <div>
                <Box variant="awsui-key-label">
                  Action
                </Box>
                {actionStatus(
                  selectedEntry.action
                )}
              </div>

              <div>
                <Box variant="awsui-key-label">
                  Resource type
                </Box>
                {selectedEntry.resource_type}
              </div>

              <div>
                <Box variant="awsui-key-label">
                  Resource ID
                </Box>
                {selectedEntry.resource_id}
              </div>

              <div>
                <Box variant="awsui-key-label">
                  Hosted zone ID
                </Box>
                {selectedEntry.zone_id}
              </div>

              <div>
                <Box variant="awsui-key-label">
                  Change time
                </Box>
                {formatDate(
                  selectedEntry.created_at
                )}
              </div>

              <div>
                <Box variant="awsui-key-label">
                  User ID
                </Box>
                {selectedEntry.user_id}
              </div>
            </ColumnLayout>

            <div>
              <Header variant="h3">
                Change information
              </Header>

              <pre className="history-json">
                {JSON.stringify(
                  selectedEntry.details,
                  null,
                  2
                )}
              </pre>
            </div>

          </SpaceBetween>
        )}
      </Modal>

    </SpaceBetween>
  );
}