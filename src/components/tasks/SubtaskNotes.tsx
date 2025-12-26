"use client";

import { Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useSubtaskActions } from "@/hooks/useAppActions";
import { formatDateTime } from "@/lib/taskUtils";
import type { SubtaskNote } from "@/store/types";

interface SubtaskNotesProps {
  subtaskId: string;
  notes: SubtaskNote[];
}

export function SubtaskNotes({ subtaskId, notes }: SubtaskNotesProps) {
  const [noteContent, setNoteContent] = useState("");
  const { addSubtaskNote, deleteSubtaskNote } = useSubtaskActions();

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedContent = noteContent.trim();

    if (!trimmedContent) {
      return;
    }

    addSubtaskNote(subtaskId, trimmedContent);
    setNoteContent("");
  };

  const handleDeleteNote = (noteId: string) => {
    if (confirm("Delete this note?")) {
      deleteSubtaskNote(subtaskId, noteId);
    }
  };

  return (
    <div className="space-y-3">
      <Separator />

      {/* Notes list */}
      {notes.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-xs font-semibold text-muted-foreground">
            Notes ({notes.length})
          </h5>
          {notes.map((note) => (
            <div
              key={note.id}
              data-testid="note-item"
              className="bg-muted/50 rounded-md p-2 group relative"
            >
              <p className="text-sm whitespace-pre-wrap pr-8">{note.content}</p>
              <p
                className="text-xs text-muted-foreground mt-1"
                data-testid="note-timestamp"
              >
                {formatDateTime(note.createdAt)}
              </p>
              <button
                type="button"
                onClick={() => handleDeleteNote(note.id)}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive/90"
                aria-label="Delete note"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add note form */}
      <form onSubmit={handleAddNote} className="space-y-2">
        <Textarea
          id="note-input"
          value={noteContent}
          onChange={(e) => setNoteContent(e.target.value)}
          placeholder="Add a note..."
          className="min-h-[60px] text-sm resize-none"
        />
        <Button
          type="submit"
          size="sm"
          className="w-full"
          disabled={!noteContent.trim()}
        >
          <Send className="mr-2 h-3 w-3" />
          Add Note
        </Button>
      </form>
    </div>
  );
}
