"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSubtaskActions } from "@/hooks/useAppActions";
import { SUBTASK_STATUSES } from "@/lib/constants";
import type { SubtaskStatus } from "@/store/types";

interface SubtaskFormProps {
  taskId: string;
}

export function SubtaskForm({ taskId }: SubtaskFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<SubtaskStatus>("planned");
  const { addSubtask } = useSubtaskActions();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      return;
    }

    addSubtask(taskId, {
      title: trimmedTitle,
      description: description.trim(),
      status,
      startedAt: Date.now(),
    });

    // Reset form
    setTitle("");
    setDescription("");
    setStatus("planned");
    setIsOpen(false);
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        variant="outline"
        className="w-full py-10"
      >
        <Plus className="mr-2 h-4 w-4" />
        Add Subtask
      </Button>
    );
  }

  return (
    <Card className="py-[2px]">
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="space-y-2">
            <Label htmlFor="subtask-title">Title *</Label>
            <Input
              id="subtask-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Subtask title"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subtask-description">Description</Label>
            <Textarea
              id="subtask-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add details about this subtask..."
              className="min-h-[80px] resize-none"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subtask-status">Status</Label>
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as SubtaskStatus)}
            >
              <SelectTrigger id="subtask-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SUBTASK_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <Button
              data-testid="submit-subtask"
              type="submit"
              className="flex-1"
            >
              Add Subtask
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsOpen(false);
                setTitle("");
                setDescription("");
                setStatus("planned");
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
