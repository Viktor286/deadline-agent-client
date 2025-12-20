"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { exportTaskData, importTaskData } from "@/lib/exportImport";

export function ExportImportMenu() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleExport = () => {
    try {
      exportTaskData();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Failed to export data. Please try again.",
      );
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Confirm before importing (will overwrite current data)
    const confirmed = confirm(
      "Importing will replace all current tasks and projects. Are you sure you want to continue?",
    );

    if (!confirmed) {
      // Reset file input
      event.target.value = "";
      return;
    }

    setIsImporting(true);

    try {
      await importTaskData(file);
      // Page will reload after successful import
    } catch (error) {
      setIsImporting(false);
      // Reset file input
      event.target.value = "";

      alert(
        error instanceof Error
          ? error.message
          : "Failed to import data. Please check the file and try again.",
      );
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={handleExport}
        className="gap-2"
      >
        <Download className="h-4 w-4" />
        Export
      </Button>

      <Button
        variant="outline"
        size="sm"
        onClick={handleImportClick}
        disabled={isImporting}
        className="gap-2"
      >
        <Upload className="h-4 w-4" />
        {isImporting ? "Importing..." : "Import"}
      </Button>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Import task data file"
      />
    </div>
  );
}
