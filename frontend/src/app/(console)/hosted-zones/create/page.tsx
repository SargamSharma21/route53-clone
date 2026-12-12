"use client";

import { useRouter } from "next/navigation";

import {
  Header,
  SpaceBetween,
} from "@cloudscape-design/components";

import ZoneForm from "@/components/zones/ZoneForm";

import {
  useCreateZone,
  ZoneInput,
} from "@/hooks/useZones";

export default function CreateHostedZonePage() {
  const router = useRouter();
  const createZone = useCreateZone();

  async function handleCreate(data: ZoneInput) {
    try {
      const zone = await createZone.mutateAsync(data);

      router.push(
        `/hosted-zones/${zone.id}?created=true`
      );
    } catch {
      // ZoneForm displays the mutation error.
    }
  }

  return (
    <SpaceBetween size="l">

      <Header variant="h1">
        Create hosted zone
      </Header>

      <ZoneForm
        loading={createZone.isPending}
        error={createZone.error?.message}
        onSubmit={handleCreate}
        onCancel={() => router.push("/hosted-zones")}
      />

    </SpaceBetween>
  );
}