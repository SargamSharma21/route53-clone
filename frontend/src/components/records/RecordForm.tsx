"use client";

import {
  Button,
  Checkbox,
  ColumnLayout,
  ExpandableSection,
  FormField,
  Input,
  Select,
  SpaceBetween,
  Textarea,
  Toggle,
} from "@cloudscape-design/components";

import { RecordInput } from "@/hooks/useRecords";

import {
  RECORD_TYPES,
  ROUTING_POLICIES,
  RECORD_EXAMPLES,
  TTL_PRESETS,
} from "@/config/dns";

export interface RecordDraft {
  name: string;
  record_type: string;
  valuesText: string;
  ttl: string;
  routing_policy: string;
  routing_config: Record<string, unknown>;
  set_identifier: string;
  is_protected: boolean;
  comment: string;
  is_alias: boolean;
  alias_target: string;
  health_check_id: string;
}

export function emptyRecord(): RecordDraft {
  return {
    name: "",
    record_type: "A",
    valuesText: "",
    ttl: "300",
    routing_policy: "simple",
    routing_config: {},
    set_identifier: "",
    is_protected: false,
    comment: "",
    is_alias: false,
    alias_target: "",
    health_check_id: "",
  };
}

export function toRecordInput(
  draft: RecordDraft
): RecordInput {
  const ttl = Number(draft.ttl);

  if (
    !draft.is_alias &&
    (
      !draft.ttl.trim() ||
      !Number.isInteger(ttl) ||
      ttl < 0 ||
      ttl > 2147483647
    )
  ) {
    throw new Error("Enter a valid TTL in seconds.");
  }

  const values = draft.is_alias
    ? []
    : draft.valuesText
        .split("\n")
        .map((value) => value.trim())
        .filter(Boolean);

  if (!draft.is_alias && values.length === 0) {
    throw new Error("Enter at least one record value.");
  }

  if (draft.is_alias && !draft.alias_target.trim()) {
    throw new Error("Enter an alias target.");
  }

  if (
    draft.routing_policy !== "simple" &&
    !draft.set_identifier.trim()
  ) {
    throw new Error("Enter a record differentiator.");
  }

  return {
    name: draft.name.trim(),
    record_type: draft.record_type,
    values,
    ttl: draft.is_alias ? 300 : ttl,
    routing_policy: draft.routing_policy,
    routing_config:
      draft.routing_policy === "simple"
        ? {}
        : draft.routing_config,
    set_identifier:
      draft.routing_policy === "simple"
        ? ""
        : draft.set_identifier.trim(),
    is_protected: draft.is_protected,
    comment: draft.comment.trim(),
    is_alias: draft.is_alias,
    alias_target: draft.is_alias
      ? draft.alias_target.trim()
      : null,
    health_check_id:
      draft.health_check_id.trim() || null,
  };
}

interface Props {
  domainName: string;
  draft: RecordDraft;
  onChange: (draft: RecordDraft) => void;
  index?: number;
  editing?: boolean;
  onRemove?: () => void;
}

export default function RecordForm({
  domainName,
  draft,
  onChange,
  index = 0,
  editing = false,
  onRemove,
}: Props) {
  function update(
    changes: Partial<RecordDraft>
  ) {
    onChange({
      ...draft,
      ...changes,
    });
  }

  function updateConfig(
    key: string,
    value: unknown
  ) {
    update({
      routing_config: {
        ...draft.routing_config,
        [key]: value,
      },
    });
  }

  function changePolicy(policy: string) {
    let config: Record<string, unknown> = {};

    switch (policy) {
      case "weighted":
        config = { weight: 100 };
        break;

      case "failover":
        config = { role: "primary" };
        break;

      case "geoproximity":
        config = { location: "", bias: 0 };
        break;

      case "latency":
        config = { region: "" };
        break;

      case "geolocation":
        config = { location: "" };
        break;

      case "ip_based":
        config = {
          cidr_collection: "",
          location: "",
        };
        break;
    }

    update({
      routing_policy: policy,
      routing_config: config,
      set_identifier:
        policy === "simple"
          ? ""
          : draft.set_identifier,
      ...(policy === "multivalue"
        ? {
            is_alias: false,
            alias_target: "",
          }
        : {}),
    });
  }

  function configInput(
    label: string,
    key: string,
    placeholder = ""
  ) {
    return (
      <FormField label={label}>
        <Input
          value={String(
            draft.routing_config[key] ?? ""
          )}
          placeholder={placeholder}
          onChange={({ detail }) =>
            updateConfig(key, detail.value)
          }
        />
      </FormField>
    );
  }

  function renderRoutingConfiguration() {
    switch (draft.routing_policy) {
      case "weighted":
        return (
          <FormField
            label="Weight"
            constraintText="Enter an integer from 0 to 255."
          >
            <Input
              type="number"
              value={String(
                draft.routing_config.weight ?? 100
              )}
              onChange={({ detail }) =>
                updateConfig(
                  "weight",
                  Number(detail.value)
                )
              }
            />
          </FormField>
        );

      case "latency":
        return configInput(
          "Region",
          "region",
          "ap-south-1"
        );

      case "failover":
        return (
          <FormField label="Failover record type">
            <Select
              selectedOption={{
                label:
                  draft.routing_config.role === "secondary"
                    ? "Secondary"
                    : "Primary",
                value: String(
                  draft.routing_config.role ?? "primary"
                ),
              }}
              options={[
                {
                  label: "Primary",
                  value: "primary",
                },
                {
                  label: "Secondary",
                  value: "secondary",
                },
              ]}
              onChange={({ detail }) =>
                updateConfig(
                  "role",
                  detail.selectedOption.value
                )
              }
            />
          </FormField>
        );

      case "geolocation":
        return configInput(
          "Location",
          "location",
          "IN"
        );

      case "geoproximity":
        return (
          <ColumnLayout columns={2}>
            {configInput(
              "Location",
              "location",
              "ap-south-1"
            )}

            <FormField
              label="Bias"
              constraintText="Enter an integer from -99 to 99."
            >
              <Input
                type="number"
                value={String(
                  draft.routing_config.bias ?? 0
                )}
                onChange={({ detail }) =>
                  updateConfig(
                    "bias",
                    Number(detail.value)
                  )
                }
              />
            </FormField>
          </ColumnLayout>
        );

      case "ip_based":
        return (
          <ColumnLayout columns={2}>
            {configInput(
              "CIDR collection",
              "cidr_collection"
            )}

            {configInput(
              "Location",
              "location"
            )}
          </ColumnLayout>
        );

      default:
        return null;
    }
  }

  const aliasAllowed =
    ["A", "AAAA"].includes(draft.record_type) &&
    draft.routing_policy !== "multivalue";

  return (
    <ExpandableSection
      variant="container"
      defaultExpanded
      headerText={
        editing
          ? "Record configuration"
          : `Record ${index + 1}`
      }
      headerActions={
        onRemove ? (
          <Button
            formAction="none"
            onClick={onRemove}
          >
            Remove
          </Button>
        ) : undefined
      }
    >
      <SpaceBetween size="l">

        {/* Record name and type */}

        <ColumnLayout columns={2}>
          <FormField
            label="Record name"
            constraintText="Leave blank to create a record for the root domain."
          >
            <div className="dns-name-input">
              <div className="dns-name-field">
                <Input
                  value={draft.name}
                  disabled={editing}
                  placeholder="www"
                  onChange={({ detail }) =>
                    update({
                      name: detail.value,
                    })
                  }
                />
              </div>

              <span className="dns-domain-suffix">
                .{domainName.replace(/\.$/, "")}
              </span>
            </div>
          </FormField>

          <FormField label="Record type">
            <Select
              disabled={editing}
              selectedOption={
                RECORD_TYPES.find(
                  (type) =>
                    type.value === draft.record_type
                ) ?? RECORD_TYPES[0]
              }
              options={RECORD_TYPES}
              onChange={({ detail }) => {
                const type =
                  detail.selectedOption.value ?? "A";

                update({
                  record_type: type,
                  ...(type !== "A" && type !== "AAAA"
                    ? {
                        is_alias: false,
                        alias_target: "",
                      }
                    : {}),
                });
              }}
            />
          </FormField>
        </ColumnLayout>

        {/* Alias toggle */}

        <Toggle
          checked={draft.is_alias}
          disabled={!aliasAllowed}
          onChange={({ detail }) =>
            update({
              is_alias: detail.checked,
            })
          }
        >
          Alias
        </Toggle>

        {/* Value or alias target */}

        {draft.is_alias ? (
          <FormField
            label="Route traffic to"
            description="Specify the DNS name of the target resource."
            constraintText="Alias routing is simulated in this application."
          >
            <Input
              value={draft.alias_target}
              placeholder="target.example.com"
              onChange={({ detail }) =>
                update({
                  alias_target: detail.value,
                })
              }
            />
          </FormField>
        ) : (
          <FormField
            label="Value"
            description="Enter one value per line."
          >
            <Textarea
              rows={4}
              value={draft.valuesText}
              placeholder={
                RECORD_EXAMPLES[draft.record_type]
              }
              onChange={({ detail }) =>
                update({
                  valuesText: detail.value,
                })
              }
            />
          </FormField>
        )}

        {/* TTL and routing policy */}

        <ColumnLayout columns={2}>
          {!draft.is_alias && (
            <FormField
              label="TTL (seconds)"
              constraintText="Recommended values: 60 to 172800 seconds."
            >
              <div className="dns-ttl-controls">
                <div className="dns-ttl-input">
                  <Input
                    type="number"
                    value={draft.ttl}
                    onChange={({ detail }) =>
                      update({
                        ttl: detail.value,
                      })
                    }
                  />
                </div>

                {TTL_PRESETS.map((preset) => (
                  <Button
                    key={preset.value}
                    formAction="none"
                    onClick={() =>
                      update({
                        ttl: String(preset.value),
                      })
                    }
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </FormField>
          )}

          <FormField label="Routing policy">
            <Select
              disabled={editing}
              selectedOption={
                ROUTING_POLICIES.find(
                  (policy) =>
                    policy.value === draft.routing_policy
                ) ?? ROUTING_POLICIES[0]
              }
              options={ROUTING_POLICIES}
              onChange={({ detail }) =>
                changePolicy(
                  detail.selectedOption.value ??
                    "simple"
                )
              }
            />
          </FormField>
        </ColumnLayout>

        {/* Dynamic routing configuration */}

        {renderRoutingConfiguration()}

        {draft.routing_policy !== "simple" && (
          <FormField
            label="Record differentiator"
            description="A unique identifier for this record."
          >
            <Input
              value={draft.set_identifier}
              disabled={editing}
              placeholder="record-1"
              onChange={({ detail }) =>
                update({
                  set_identifier: detail.value,
                })
              }
            />
          </FormField>
        )}

        {/* Health check */}

        <FormField
          label="Health check ID - optional"
          description="Associate a simulated health check."
        >
          <Input
            value={draft.health_check_id}
            onChange={({ detail }) =>
              update({
                health_check_id: detail.value,
              })
            }
          />
        </FormField>

        {/* Record protection */}

        <FormField label="Record protection">
          <Checkbox
            checked={draft.is_protected}
            onChange={({ detail }) =>
              update({
                is_protected: detail.checked,
              })
            }
            description="Remove record protection before modifying or deleting a protected record."
          >
            Enable record protection
          </Checkbox>
        </FormField>

        {draft.is_protected && (
          <FormField
            label="Comment - optional"
            description="Explain why this record is protected."
            constraintText={`${draft.comment.length}/256 characters`}
          >
            <Textarea
              rows={3}
              value={draft.comment}
              onChange={({ detail }) =>
                update({
                  comment: detail.value.slice(0, 256),
                })
              }
            />
          </FormField>
        )}

      </SpaceBetween>
    </ExpandableSection>
  );
}