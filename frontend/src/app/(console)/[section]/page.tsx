"use client";

import { useParams } from "next/navigation";

import {
  Header,
  Container,
  Box,
} from "@cloudscape-design/components";

export default function PlaceholderPage() {
  const params = useParams<{ section: string }>();

  const name = params.section.replace(/-/g, " ");

  const title =
    name.charAt(0).toUpperCase() + name.slice(1);

  return (
    <Container
      header={<Header variant="h1">{title}</Header>}
    >
      <Box
        textAlign="center"
        padding="xxl"
        color="text-body-secondary"
      >
        Coming soon
      </Box>
    </Container>
  );
}