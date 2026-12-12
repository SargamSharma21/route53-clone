"use client";

import { useState } from "react";
import { X, Copy, Check } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  Button,
  SpaceBetween,
  Alert,
} from "@cloudscape-design/components";

import { DNSRecord } from "@/types/api";
import { useUpdateRecord } from "@/hooks/useRecords";
import { getRoutingLabel } from "@/config/dns";

interface Props {
  zoneId: string;
  record: DNSRecord;
  onClose: () => void;
  onNotification: (message: string) => void;
  onViewHistory: () => void;
}

export default function RecordDetails({
  zoneId,
  record,
  onClose,
  onNotification,
  onViewHistory,
}: Props) {
  const router = useRouter();

  const updateRecord = useUpdateRecord(
    zoneId,
    record.id
  );

  const [copied, setCopied] = useState("");

  async function copyValue(
    label: string,
    value: string
  ) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);

      setTimeout(() => setCopied(""), 1500);
    } catch {
      setCopied("");
    }
  }

  async function toggleProtection() {
    try {
      await updateRecord.mutateAsync({
        is_protected: !record.is_protected,
      });

      onNotification(
        record.is_protected
          ? `Successfully removed record protection for ${record.name} (${record.record_type}). You can now modify this record.`
          : `Successfully enabled record protection for ${record.name} (${record.record_type}).`
      );
    } catch {
      // Display mutation error below.
    }
  }

  function property(
    label: string,
    value: string,
    copyable = false
  ) {
    return (
      <div className="record-property">
        <div className="record-property-label">
          {label}
        </div>

        <div className="record-property-value">
          <span>{value || "-"}</span>

          {copyable && value && (
            <button
              className="record-copy-button"
              aria-label={`Copy ${label}`}
              onClick={() => copyValue(label, value)}
            >
              {copied === label ? (
                <Check size={15} />
              ) : (
                <Copy size={15} />
              )}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <aside className="record-details-panel">

      <div className="record-panel-heading">
        <h2>Record details</h2>

        <button
          className="record-copy-button"
          aria-label="Close record details"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>

      <SpaceBetween size="s">

        <Button
          fullWidth
          disabled={
            record.is_default ||
            record.is_protected
          }
          onClick={() =>
            router.push(
              `/hosted-zones/${zoneId}/records/${record.id}/edit`
            )
          }
        >
          Edit record
        </Button>

        <Button
          fullWidth
          disabled={record.is_default}
          loading={updateRecord.isPending}
          onClick={toggleProtection}
        >
          {record.is_protected
            ? "Remove record protection"
            : "Add record protection"}
        </Button>

        <Button
          fullWidth
          onClick={onViewHistory}
        >
          View history
        </Button>

        {updateRecord.error && (
          <Alert type="error">
            {updateRecord.error.message}
          </Alert>
        )}

        <hr className="record-panel-divider" />

        {property(
          "Record name",
          record.name,
          true
        )}

        {property(
          "Record type",
          record.record_type
        )}

        {property(
          "Value/Route traffic to",
          record.is_alias
            ? record.alias_target ?? "-"
            : record.values.join("\n"),
          true
        )}

        {property(
          "Alias",
          record.is_alias ? "Yes" : "No"
        )}

        {property(
          "TTL (seconds)",
          record.is_alias
            ? "-"
            : String(record.ttl)
        )}

        {property(
          "Routing policy",
          getRoutingLabel(record.routing_policy)
        )}

        {property(
          "Differentiator",
          record.set_identifier || "-"
        )}

        {property(
          "Health check",
          record.health_check_id || "-"
        )}

        {property(
          "Record ID",
          record.id,
          true
        )}

        {property(
          "Record protection",
          record.is_protected
            ? "Protected"
            : "Not protected"
        )}

        {record.comment &&
          property("Comment", record.comment)}

        {Object.entries(record.routing_config).map(
          ([key, value]) => (
            <div key={key}>
              {property(
                key.replaceAll("_", " "),
                String(value)
              )}
            </div>
          )
        )}

      </SpaceBetween>
    </aside>
  );
}