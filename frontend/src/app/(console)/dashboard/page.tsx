"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Container,
  Header,
  Input,
  Link,
  Pagination,
  SpaceBetween,
  Table,
  TextFilter,
} from "@cloudscape-design/components";

export default function DashboardPage() {
  const [domain, setDomain] = useState("");
  const [domainMessage, setDomainMessage] =
    useState("");

  const [search, setSearch] = useState("");

  function checkDomain() {
    setDomainMessage(
      "Domain registration is not available in this simulated Route 53 console."
    );
  }

  const resources = [
    {
      label: "Documentation",
      href: "https://docs.aws.amazon.com/route53/",
    },
    {
      label: "API reference",
      href: "https://docs.aws.amazon.com/Route53/latest/APIReference/",
    },
    {
      label: "FAQs",
      href: "https://aws.amazon.com/route53/faqs/",
    },
    {
      label: "Forum - DNS and health checks",
      href: "https://repost.aws/tags/TA8k1L9f3YQOeGxN9vD3Jf4A",
    },
    {
      label: "Forum - Domain name registration",
      href: "https://repost.aws/",
    },
    {
      label: "Request a limit increase",
      href: "https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/DNSLimitations.html",
    },
  ];

  return (
    <SpaceBetween size="l">

      <Header variant="h1">
        Route 53 Dashboard
      </Header>

      <Container>
        <div className="dashboard-services">

          <div className="dashboard-service">
            <Header variant="h3">
              DNS management
            </Header>

            <p>
              A hosted zone tells Route 53 how
              to respond to DNS queries for a
              domain such as example.com.
            </p>

            <Button href="/hosted-zones/create">
              Create hosted zone
            </Button>
          </div>

          <div className="dashboard-service">
            <Header variant="h3">
              Availability monitoring
            </Header>

            <p>
              Health checks monitor your
              applications and web resources,
              and direct DNS queries to healthy
              resources.
            </p>

            <Button href="/health-checks">
              Create health check
            </Button>
          </div>

          <div className="dashboard-service">
            <Header variant="h3">
              Traffic management
            </Header>

            <p>
              A visual tool that lets you
              easily create policies for
              multiple endpoints in complex
              configurations.
            </p>

            <Button href="/traffic-policies">
              Create policy
            </Button>
          </div>

          <div className="dashboard-service">
            <Header variant="h3">
              Domain registration
            </Header>

            <div className="dashboard-domain-count">
              —
            </div>

            <Box color="text-body-secondary">
              Domains
            </Box>
          </div>

        </div>
      </Container>

      {/* Register domain */}

      <Container
        header={
          <Header variant="h2">
            Register domain
          </Header>
        }
      >
        <SpaceBetween size="xs">

          <div>
            Find and register an available
            domain, or{" "}
            <Link href="/registered-domains">
              transfer your existing domains
            </Link>{" "}
            to Route 53.
          </div>

          <Input
            value={domain}
            placeholder="Enter a domain name"
            onChange={({ detail }) => {
              setDomain(detail.value);
              setDomainMessage("");
            }}
          />

          <Box
            variant="small"
            color="text-body-secondary"
          >
            Each label (each part between dots)
            can be up to 63 characters long
            and must start with a-z or 0-9.
            Maximum length: 255 characters,
            including dots.
          </Box>

          <div>
            <Button
              disabled={!domain.trim()}
              onClick={checkDomain}
            >
              Check
            </Button>
          </div>

          {domainMessage && (
            <Alert
              type="info"
              dismissible
              onDismiss={() =>
                setDomainMessage("")
              }
            >
              {domainMessage}
            </Alert>
          )}

        </SpaceBetween>
      </Container>

      {/* Notifications */}

      <Table<{
        resource: string;
        status: string;
        lastUpdate: string;
      }>
        variant="container"
        items={[]}

        header={
          <Header
            actions={
              <Button
                iconName="refresh"
                ariaLabel="Refresh notifications"
                onClick={() => setSearch("")}
              />
            }
          >
            Notifications
          </Header>
        }

        filter={
          <TextFilter
            filteringText={search}
            filteringPlaceholder="Filter notifications"
            onChange={({ detail }) =>
              setSearch(detail.filteringText)
            }
          />
        }

        pagination={
          <Pagination
            currentPageIndex={1}
            pagesCount={1}
          />
        }

        columnDefinitions={[
          {
            id: "resource",
            header: "Resource",
            cell: (item) => item.resource,
          },
          {
            id: "status",
            header: "Status",
            cell: (item) => item.status,
          },
          {
            id: "lastUpdate",
            header: "Last update",
            cell: (item) => item.lastUpdate,
          },
        ]}

        empty={
          <Box textAlign="center" padding="l">
            No notifications to display
          </Box>
        }
      />

      {/* More resources */}

      <Container
        header={
          <Header variant="h2">
            More resources
          </Header>
        }
      >
        <div className="dashboard-resources">
          {resources.map((resource) => (
            <div
              className="dashboard-resource"
              key={resource.label}
            >
              <Link
                href={resource.href}
                external
              >
                {resource.label}
              </Link>
            </div>
          ))}
        </div>
      </Container>

      {/* Service health */}

      <Container
        header={
          <Header variant="h2">
            Service health
          </Header>
        }
      >
        To view the current status of Route 53,
        see the{" "}
        <Link
          href="https://health.aws.amazon.com/health/status"
          external
        >
          AWS Service Health Dashboard
        </Link>
        .
      </Container>

    </SpaceBetween>
  );
}