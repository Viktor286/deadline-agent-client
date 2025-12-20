"use client";

import { Calendar, Clock, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { SUBTASK_STATUSES } from "@/lib/constants";
import {
  useSelectedSubtask,
  useSubtaskActions,
  useUIActions,
} from "@/store/selectors";
import type { SubtaskStatus } from "@/store/types";
import { SubtaskNotes } from "./SubtaskNotes";

export function SubtaskDetailsPanel() {
  const subtask = useSelectedSubtask();
  const { updateSubtask, deleteSubtask } = useSubtaskActions();
  const { selectSubtask } = useUIActions();

  // Local state for editable fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  // Sync local state with selected subtask
  // biome-ignore lint/correctness/useExhaustiveDependencies: Only sync when subtask ID changes, not when title/description updates
  useEffect(() => {
    if (subtask) {
      setTitle(subtask.title);
      setDescription(subtask.description);
    }
  }, [subtask?.id]);

  if (!subtask) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center text-muted-foreground">
          <p>Select a subtask to view details</p>
        </div>
      </div>
    );
  }

  const handleClose = () => {
    selectSubtask(subtask.taskId, null);
  };

  const handleDelete = () => {
    if (confirm("Delete this subtask?")) {
      deleteSubtask(subtask.id);
      handleClose();
    }
  };

  const handleTitleBlur = () => {
    const trimmed = title.trim();
    if (trimmed && trimmed !== subtask.title) {
      updateSubtask(subtask.id, { title: trimmed });
    } else if (!trimmed) {
      setTitle(subtask.title); // Revert if empty
    }
  };

  const handleDescriptionBlur = () => {
    if (description !== subtask.description) {
      updateSubtask(subtask.id, { description });
    }
  };

  const handleStatusChange = (status: SubtaskStatus) => {
    updateSubtask(subtask.id, { status });
  };

  const formatDateTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="h-full bg-background">
      <div className="p-6 space-y-6">
        {/* Header with actions */}
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold">Subtask Details</h2>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              className="text-destructive hover:text-destructive/90 hover:bg-destructive/10"
              aria-label="Delete subtask"
            >
              <Trash2 className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              aria-label="Close subtask details"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Editable title */}
        <div className="space-y-2">
          <Label htmlFor="subtask-title">Title</Label>
          <Input
            id="subtask-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder="Subtask title..."
          />
        </div>

        {/* Editable description */}
        <div className="space-y-2">
          <Label htmlFor="subtask-description">Description</Label>
          <Textarea
            id="subtask-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={handleDescriptionBlur}
            placeholder="Describe the subtask..."
            className="min-h-[100px] resize-none"
          />
        </div>

        {/* Status selector */}
        <div className="space-y-2">
          <Label htmlFor="subtask-status">Status</Label>
          <Select value={subtask.status} onValueChange={handleStatusChange}>
            <SelectTrigger id="subtask-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUBTASK_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Separator />

        {/* Metadata */}
        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            <span>Created {formatDateTime(subtask.createdAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>Updated {formatDateTime(subtask.updatedAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span>Position: {subtask.position}</span>
          </div>
        </div>

        <Separator />

        {/* Notes section - expanded by default */}
        <SubtaskNotes subtaskId={subtask.id} notes={subtask.notes} />
      </div>
    </div>
  );
}
