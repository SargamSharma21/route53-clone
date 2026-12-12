"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  Header,
  SpaceBetween,
  Button,
  Box,
  Alert,
  Spinner,
  Container,
} from "@cloudscape-design/components";

import { useZone } from "@/hooks/useZones";

import {
  useRecord,
  useUpdateRecord,
} from "@/hooks/useRecords";

import { DNSRecord } from "@/types/api";

import RecordForm, {
  RecordDraft,
  toRecordInput,
} from "@/components/records/RecordForm";

function EditRecordContent({
  zoneId,
  domainName,
  record,
}: {
  zoneId: string;
  domainName: string;
  record: DNSRecord;
}) {
  const router = useRouter();

  const updateRecord = useUpdateRecord(
    zoneId,
    record.id
  );

  const [error, setError] = useState("");

  const [draft, setDraft] = useState<RecordDraft>(
    () => {
      const domain = domainName.replace(/\.$/, "");
      const name = record.name.replace(/\.$/, "");

      const relativeName =
        name === domain
          ? ""
          : name.endsWith(`.${domain}`)
            ? name.slice(0, -(domain.length + 1))
            : name;

      return {
        name: relativeName,
        record_type: record.record_type,
        valuesText: record.values.join("\n"),
        ttl: String(record.ttl),
        routing_policy: record.routing_policy,
        routing_config: record.routing_config,
        set_identifier: record.set_identifier,
        is_protected: record.is_protected,
        comment: record.comment,
        is_alias: record.is_alias,
        alias_target: record.alias_target ?? "",
        health_check_id:
          record.health_check_id ?? "",
      };
    }
  );

  async function handleUpdate() {
    setError("");

    try {
      const payload = toRecordInput(draft);

      await updateRecord.mutateAsync({
        values: payload.values,
        ttl: payload.ttl,
        routing_config: payload.routing_config,
        is_protected: payload.is_protected,
        comment: payload.comment,
        is_alias: payload.is_alias,
        alias_target: payload.alias_target,
        health_check_id: payload.health_check_id,
      });

      router.push(
        `/hosted-zones/${zoneId}?notice=record-updated`
      );
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update record."
      );
    }
  }

  if (record.is_default || record.is_protected) {
    return (
      <SpaceBetween size="l">
        <Header variant="h1">
          Edit record
        </Header>

        <Alert type="warning">
          {record.is_default
            ? "Default records cannot be modified."
            : "Remove record protection before editing this record."}
        </Alert>

        <Button
          onClick={() =>
            router.push(`/hosted-zones/${zoneId}`)
          }
        >
          Back to hosted zone
        </Button>
      </SpaceBetween>
    );
  }

  return (
    <SpaceBetween size="l">

      <Header variant="h1">
        Edit record
      </Header>

      {error && (
        <Alert type="error">
          {error}
        </Alert>
      )}

      <Container
        header={
          <Header>
            Edit record configuration
          </Header>
        }
      >
        <RecordForm
          domainName={domainName}
          draft={draft}
          onChange={setDraft}
          editing
        />
      </Container>

      <Box float="right">
        <SpaceBetween
          direction="horizontal"
          size="xs"
        >
          <Button
            variant="link"
            disabled={updateRecord.isPending}
            onClick={() =>
              router.push(`/hosted-zones/${zoneId}`)
            }
          >
            Cancel
          </Button>

          <Button
            variant="primary"
            loading={updateRecord.isPending}
            onClick={handleUpdate}
          >
            Save changes
          </Button>
        </SpaceBetween>
      </Box>

    </SpaceBetween>
  );
}

export default function EditRecordPage() {
  const { zoneId, recordId } = useParams<{
    zoneId: string;
    recordId: string;
  }>();

  const zone = useZone(zoneId);
  const record = useRecord(zoneId, recordId);

  if (zone.isPending || record.isPending) {
    return <Spinner size="large" />;
  }

  if (
    zone.error ||
    record.error ||
    !zone.data ||
    !record.data
  ) {
    return (
      <Alert type="error">
        {zone.error?.message ??
          record.error?.message ??
          "Record not found"}
      </Alert>
    );
  }

  return (
    <EditRecordContent
      key={record.data.id}
      zoneId={zoneId}
      domainName={zone.data.domain_name}
      record={record.data}
    />
  );
}