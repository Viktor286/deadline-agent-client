import { TASK_STORAGE_KEY } from "./constants";

/**
 * Export task management data to a JSON file
 */
export function exportTaskData() {
  try {
    // Get data from localStorage
    const data = localStorage.getItem(TASK_STORAGE_KEY);

    if (!data) {
      throw new Error("No task data found to export");
    }

    // Parse to validate it's valid JSON
    const parsedData = JSON.parse(data);

    // Create a blob with formatted JSON
    const blob = new Blob([JSON.stringify(parsedData, null, 2)], {
      type: "application/json",
    });

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    link.download = `deadline-tasks-${timestamp}.json`;

    // Trigger download
    document.body.appendChild(link);
    link.click();

    // Cleanup
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return true;
  } catch (error) {
    console.error("Failed to export task data:", error);
    throw error;
  }
}

/**
 * Import task management data from a JSON file
 */
export function importTaskData(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;

        // Validate JSON
        const parsedData = JSON.parse(content);

        // Basic validation - check if it has expected structure
        if (!parsedData.state) {
          throw new Error(
            "Invalid file format: missing 'state' property. This doesn't appear to be a valid task export file.",
          );
        }

        // Store in localStorage
        localStorage.setItem(TASK_STORAGE_KEY, content);

        // Reload the page to apply changes
        window.location.reload();

        resolve();
      } catch (error) {
        reject(
          error instanceof Error
            ? error
            : new Error("Failed to parse import file"),
        );
      }
    };

    reader.onerror = () => {
      reject(new Error("Failed to read file"));
    };

    reader.readAsText(file);
  });
}
