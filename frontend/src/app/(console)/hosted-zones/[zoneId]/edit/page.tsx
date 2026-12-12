"use client";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  Header,
  SpaceBetween,
  Spinner,
  Alert,
} from "@cloudscape-design/components";

import ZoneForm from "@/components/zones/ZoneForm";

import {
  useZone,
  useUpdateZone,
  ZoneInput,
} from "@/hooks/useZones";

export default function EditHostedZonePage() {
  const { zoneId } = useParams<{ zoneId: string }>();

  const router = useRouter();

  const zone = useZone(zoneId);
  const updateZone = useUpdateZone(zoneId);

  async function handleUpdate(data: ZoneInput) {
    try {
      await updateZone.mutateAsync({
        comment: data.comment,
        tier: data.tier,
      });

      router.push(
        `/hosted-zones/${zoneId}?updated=true`
      );
    } catch {
      // ZoneForm displays the mutation error.
    }
  }

  if (zone.isPending) {
    return <Spinner size="large" />;
  }

  if (zone.error || !zone.data) {
    return (
      <Alert type="error">
        {zone.error?.message ?? "Hosted zone not found"}
      </Alert>
    );
  }

  return (
    <SpaceBetween size="l">

      <Header variant="h1">
        Edit hosted zone
      </Header>

      <ZoneForm
        zone={zone.data}
        loading={updateZone.isPending}
        error={updateZone.error?.message}
        onSubmit={handleUpdate}
        onCancel={() =>
          router.push(`/hosted-zones/${zoneId}`)
        }
      />

    </SpaceBetween>
  );
}