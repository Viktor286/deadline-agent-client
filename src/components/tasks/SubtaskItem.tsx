"use client";

import { Check, ChevronDown, ChevronRight, Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { SUBTASK_STATUS_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useSubtaskActions } from "@/store/selectors";
import type { Subtask } from "@/store/types";
import { SubtaskNotes } from "./SubtaskNotes";

interface SubtaskItemProps {
  subtask: Subtask;
}

export function SubtaskItem({ subtask }: SubtaskItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const { updateSubtask, deleteSubtask } = useSubtaskActions();

  const isDone = subtask.status === "done";

  const handleToggleStatus = () => {
    updateSubtask(subtask.id, {
      status: isDone ? "planned" : "done",
    });
  };

  const handleDelete = () => {
    if (confirm("Delete this subtask?")) {
      deleteSubtask(subtask.id);
    }
  };

  const handleCopyTitle = async () => {
    try {
      await navigator.clipboard.writeText(subtask.title);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  return (
    <Card>
      <CardContent className="px-3">
        {/* Main row */}
        <div className="flex items-stretch gap-3">
          {/* Checkbox */}
          <div className="flex items-center justify-center px-1">
            <Checkbox
              checked={isDone}
              onCheckedChange={handleToggleStatus}
              className="h-6 w-6"
            />
          </div>

          {/* Expand/collapse button */}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center justify-center text-muted-foreground hover:text-foreground border-gray-800 border-1 rounded h-16 w-8 hover:bg-gray-800"
            aria-label={isExpanded ? "Collapse" : "Expand"}
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="space-y-1">
              <Badge
                variant={
                  subtask.status === "in_progress"
                    ? "outline"
                    : SUBTASK_STATUS_COLORS[subtask.status]
                }
                className={cn(
                  "text-xs",
                  subtask.status === "in_progress" &&
                    "bg-progress/10 text-progress border-progress/20",
                )}
              >
                {subtask.status.replace("_", " ")}
              </Badge>
              <div className="flex items-center gap-2">
                <h3
                  className={cn(
                    "font-medium text-lg flex-1",
                    isDone && "line-through text-muted-foreground",
                  )}
                >
                  {subtask.title}
                </h3>
                <button
                  type="button"
                  onClick={handleCopyTitle}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Copy title"
                >
                  {isCopied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Expanded content */}
            {isExpanded && (
              <div className="mt-3 space-y-3">
                {subtask.description && (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {subtask.description}
                  </p>
                )}
                <SubtaskNotes subtaskId={subtask.id} notes={subtask.notes} />
              </div>
            )}
          </div>

          {/* Delete button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            className="h-8 w-8 text-destructive hover:text-destructive/90 self-start mt-1"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
