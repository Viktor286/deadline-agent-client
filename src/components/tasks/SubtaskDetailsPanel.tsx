"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useTerminalStore } from "@/modules/terminal-module/store/useTerminalStore";
import {
  useSelectedSubtask,
  useSubtaskActions,
  useSubtasksByTask,
  useUIActions,
} from "@/store/selectors";
import type { SubtaskStatus } from "@/store/types";
import { DiagramContainer } from "./DiagramContainer";
import { SubtaskNotes } from "./SubtaskNotes";

export function SubtaskDetailsPanel() {
  const subtask = useSelectedSubtask();
  const { updateSubtask, deleteSubtask } = useSubtaskActions();
  const { selectSubtask } = useUIActions();

  // Get all subtasks for the current task to render all TerminalModules
  const allSubtasks = useSubtasksByTask(subtask?.taskId ?? "");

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
      // Find and destroy all terminal sessions associated with this subtask
      const store = useTerminalStore.getState();
      const subtaskSessions = store.getTerminalsForSubtask(subtask.id);

      subtaskSessions.forEach((session) => {
        store.sendMessage({
          type: "destroy_session",
          sessionId: session.sessionId,
        });
      });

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

  const _formatDateTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="h-full">
      <div className="p-4 space-y-4">
        {/* Header: Title + Delete */}
        <div className="flex items-center gap-2">
          <Input
            id="subtask-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder="Subtask title..."
            className="text-lg font-semibold h-10"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            className="text-destructive hover:text-destructive/90 hover:bg-destructive/10 shrink-0"
            aria-label="Delete subtask"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Description + Status Row */}
        <div className="flex gap-2">
          <Textarea
            id="subtask-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={handleDescriptionBlur}
            placeholder="Description..."
            className="min-h-[60px] h-[60px] py-2 resize-none flex-1"
          />
          <div className="w-1/3 shrink-0">
            <Select value={subtask.status} onValueChange={handleStatusChange}>
              <SelectTrigger id="subtask-status" className="h-10">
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
        </div>

        <Separator />

        {/* Diagram Area - Render all subtasks' TerminalModules, show only selected */}
        {allSubtasks.map((st) => (
          <div
            key={st.id}
            style={{
              display: st.id === subtask.id ? "block" : "none",
            }}
          >
            <DiagramContainer subtaskId={st.id} />
          </div>
        ))}

        <Separator />

        {/* Notes section - expanded by default */}
        <SubtaskNotes subtaskId={subtask.id} notes={subtask.notes} />
      </div>
    </div>
  );
}
