"use client";

import { useState } from "react";

import {
  Container,
  Header,
  FormField,
  Input,
  Textarea,
  RadioGroup,
  SpaceBetween,
  Button,
  Alert,
  Box,
} from "@cloudscape-design/components";

import { ZoneInput } from "@/hooks/useZones";
import { HostedZone } from "@/types/api";

interface ZoneFormProps {
  zone?: HostedZone;
  loading: boolean;
  error?: string;
  onSubmit: (data: ZoneInput) => void;
  onCancel: () => void;
}

export default function ZoneForm({
  zone,
  loading,
  error,
  onSubmit,
  onCancel,
}: ZoneFormProps) {
  const editing = Boolean(zone);

  const [domain, setDomain] = useState(
    zone?.domain_name ?? ""
  );

  const [comment, setComment] = useState(
    zone?.comment ?? ""
  );

  const [type, setType] = useState<"public" | "private">(
    zone?.zone_type ?? "public"
  );

  const [tier, setTier] = useState<"standard" | "advanced">(
    zone?.tier ?? "standard"
  );

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    onSubmit({
      domain_name: domain.trim(),
      comment,
      zone_type: type,
      tier,
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <SpaceBetween size="l">

        {error && (
          <Alert type="error">{error}</Alert>
        )}

        <Container
          header={
            <Header variant="h2">
              Hosted zone configuration
            </Header>
          }
        >
          <SpaceBetween size="l">

            <FormField
              label="Domain name"
              description="Enter the name of the domain that you want to route traffic for."
              constraintText="For example, example.com"
            >
              <Input
                value={domain}
                disabled={editing}
                placeholder="example.com"
                onChange={({ detail }) =>
                  setDomain(detail.value)
                }
              />
            </FormField>

            <FormField
              label={
                <>
                  Description <i>- optional</i>
                </>
              }
              constraintText={`${comment.length}/256 characters`}
            >
              <Textarea
                value={comment}
                rows={3}
                onChange={({ detail }) =>
                  setComment(detail.value.slice(0, 256))
                }
              />
            </FormField>

            <FormField
              label="Type"
              description="Choose the type of hosted zone."
            >
              <RadioGroup
                value={type}
                onChange={({ detail }) =>
                  setType(detail.value as "public" | "private")
                }
                items={[
                  {
                    value: "public",
                    label: "Public hosted zone",
                    description:
                      "Route traffic on the internet.",
                    disabled: editing,
                  },
                  {
                    value: "private",
                    label: "Private hosted zone",
                    description:
                      "Route traffic within an Amazon VPC.",
                    disabled: editing,
                  },
                ]}
              />
            </FormField>

          </SpaceBetween>
        </Container>

        <Container
          header={
            <Header variant="h2">
              Hosted zone tier
            </Header>
          }
        >
          <RadioGroup
            value={tier}
            onChange={({ detail }) =>
              setTier(
                detail.value as "standard" | "advanced"
              )
            }
            items={[
              {
                value: "standard",
                label: "Standard",
                description:
                  "Standard DNS management capabilities.",
              },
              {
                value: "advanced",
                label: "Advanced",
                description:
                  "Additional DNS management capabilities.",
              },
            ]}
          />
        </Container>

        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">

            <Button
              variant="link"
              formAction="none"
              disabled={loading}
              onClick={onCancel}
            >
              Cancel
            </Button>

            <Button
              variant="primary"
              formAction="submit"
              loading={loading}
              disabled={!domain.trim()}
            >
              {editing ? "Save changes" : "Create hosted zone"}
            </Button>

          </SpaceBetween>
        </Box>

      </SpaceBetween>
    </form>
  );
}