"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  FormField,
  Header,
  Input,
  Modal,
  SpaceBetween,
  Table,
  TextFilter,
} from "@cloudscape-design/components";

import { ZoneTag } from "@/types/api";

import {
  useTags,
  useCreateTag,
  useUpdateTag,
  useDeleteTag,
} from "@/hooks/useTags";

interface Props {
  zoneId: string;
  onNotification: (message: string) => void;
}

export default function ZoneTags({
  zoneId,
  onNotification,
}: Props) {
  const tags = useTags(zoneId);

  const createTag = useCreateTag(zoneId);
  const updateTag = useUpdateTag(zoneId);
  const deleteTag = useDeleteTag(zoneId);

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [formVisible, setFormVisible] =
    useState(false);

  const [deleteVisible, setDeleteVisible] =
    useState(false);

  const [editingTag, setEditingTag] =
    useState<ZoneTag | null>(null);

  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const items = tags.data ?? [];

  const filteredItems = items.filter((tag) =>
    `${tag.key} ${tag.value}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const selectedTag = filteredItems.find(
    (tag) => tag.id === selectedId
  );

  const saving =
    createTag.isPending || updateTag.isPending;

  function openCreate() {
    setEditingTag(null);
    setKey("");
    setValue("");
    setError("");
    setFormVisible(true);
  }

  function openEdit() {
    if (!selectedTag) return;

    setEditingTag(selectedTag);
    setKey(selectedTag.key);
    setValue(selectedTag.value);
    setError("");
    setFormVisible(true);
  }

  async function handleSave() {
    if (saving) return;

    setError("");

    if (!key.trim()) {
      setError("Tag key is required.");
      return;
    }

    try {
      if (editingTag) {
        await updateTag.mutateAsync({
          tagId: editingTag.id,
          value,
        });

        onNotification(
          "The tag was successfully updated."
        );
      } else {
        await createTag.mutateAsync({
          key: key.trim(),
          value,
        });

        onNotification(
          "The tag was successfully created."
        );
      }

      setFormVisible(false);
      setSelectedId(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to save tag."
      );
    }
  }

  async function handleDelete() {
    if (!selectedTag || deleteTag.isPending) {
      return;
    }

    try {
      await deleteTag.mutateAsync(
        selectedTag.id
      );

      setDeleteVisible(false);
      setSelectedId(null);

      onNotification(
        "The tag was successfully deleted."
      );
    } catch {
      // Error displayed in the delete modal.
    }
  }

  return (
    <SpaceBetween size="l">

      {tags.error && (
        <Alert type="error">
          {tags.error.message}
        </Alert>
      )}

      <Table
        variant="container"
        trackBy="id"
        items={filteredItems}
        loading={tags.isFetching}
        loadingText="Loading tags"
        selectionType="single"

        selectedItems={
          selectedTag ? [selectedTag] : []
        }

        onSelectionChange={({ detail }) =>
          setSelectedId(
            detail.selectedItems[0]?.id ?? null
          )
        }

        header={
          <Header
            counter={`(${items.length})`}
            description="Tags help you identify and organize your hosted zones."
            actions={
              <SpaceBetween
                direction="horizontal"
                size="xs"
              >
                <Button
                  iconName="refresh"
                  ariaLabel="Refresh tags"
                  onClick={() => tags.refetch()}
                />

                <Button
                  disabled={!selectedTag}
                  onClick={() => {
                    deleteTag.reset();
                    setDeleteVisible(true);
                  }}
                >
                  Delete
                </Button>

                <Button
                  disabled={!selectedTag}
                  onClick={openEdit}
                >
                  Edit
                </Button>

                <Button
                  variant="primary"
                  onClick={openCreate}
                >
                  Add tag
                </Button>
              </SpaceBetween>
            }
          >
            Tags
          </Header>
        }

        filter={
          <TextFilter
            filteringText={search}
            filteringPlaceholder="Find tags"
            onChange={({ detail }) => {
              setSearch(detail.filteringText);
              setSelectedId(null);
            }}
          />
        }

        columnDefinitions={[
          {
            id: "key",
            header: "Key",
            cell: (tag) => tag.key,
          },
          {
            id: "value",
            header: "Value",
            cell: (tag) => tag.value || "-",
          },
        ]}

        empty={
          <Box
            textAlign="center"
            padding="l"
          >
            <SpaceBetween size="s">
              <b>
                {search
                  ? "No matching tags"
                  : "No tags"}
              </b>

              {!search && (
                <>
                  <Box color="text-body-secondary">
                    This hosted zone has no tags.
                  </Box>

                  <Button onClick={openCreate}>
                    Add tag
                  </Button>
                </>
              )}
            </SpaceBetween>
          </Box>
        }
      />

      {/* Create and edit tag modal */}

      <Modal
        visible={formVisible}
        header={
          editingTag ? "Edit tag" : "Add tag"
        }
        onDismiss={() => {
          if (!saving) setFormVisible(false);
        }}

        footer={
          <Box float="right">
            <SpaceBetween
              direction="horizontal"
              size="xs"
            >
              <Button
                variant="link"
                disabled={saving}
                onClick={() =>
                  setFormVisible(false)
                }
              >
                Cancel
              </Button>

              <Button
                variant="primary"
                loading={saving}
                disabled={!key.trim()}
                onClick={handleSave}
              >
                {editingTag
                  ? "Save changes"
                  : "Add tag"}
              </Button>
            </SpaceBetween>
          </Box>
        }
      >
        <SpaceBetween size="m">

          {error && (
            <Alert type="error">
              {error}
            </Alert>
          )}

          <FormField
            label="Key"
            constraintText="Tag keys must be unique within this hosted zone."
          >
            <Input
              value={key}
              disabled={!!editingTag || saving}
              placeholder="Environment"
              onChange={({ detail }) =>
                setKey(detail.value)
              }
            />
          </FormField>

          <FormField label="Value">
            <Input
              value={value}
              disabled={saving}
              placeholder="Production"
              onChange={({ detail }) =>
                setValue(detail.value)
              }
            />
          </FormField>

        </SpaceBetween>
      </Modal>

      {/* Delete tag confirmation modal */}

      <Modal
        visible={deleteVisible}
        header="Delete tag"
        onDismiss={() => {
          if (!deleteTag.isPending) {
            setDeleteVisible(false);
          }
        }}

        footer={
          <Box float="right">
            <SpaceBetween
              direction="horizontal"
              size="xs"
            >
              <Button
                variant="link"
                disabled={deleteTag.isPending}
                onClick={() =>
                  setDeleteVisible(false)
                }
              >
                Cancel
              </Button>

              <Button
                variant="primary"
                loading={deleteTag.isPending}
                disabled={!selectedTag}
                onClick={handleDelete}
              >
                Delete
              </Button>
            </SpaceBetween>
          </Box>
        }
      >
        <SpaceBetween size="m">

          <p>
            Are you sure you want to delete
            the tag{" "}
            <strong>
              {selectedTag?.key}
            </strong>
            ?
          </p>

          <Alert type="warning">
            This action cannot be undone.
          </Alert>

          {deleteTag.error && (
            <Alert type="error">
              {deleteTag.error.message}
            </Alert>
          )}

        </SpaceBetween>
      </Modal>

    </SpaceBetween>
  );
}