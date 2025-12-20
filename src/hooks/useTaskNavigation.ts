import { useCallback, useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { sortByPosition } from "@/lib/taskUtils";
import { useTaskStore } from "@/store/useTaskStore";

export function useTaskNavigation() {
  const tasks = useTaskStore(
    useShallow((state) => sortByPosition(state.tasks)),
  );
  const selectedTaskId = useTaskStore((state) => state.selectedTaskId);
  const selectTask = useTaskStore((state) => state.selectTask);

  const navigateToTask = useCallback(
    (direction: "next" | "prev") => {
      if (tasks.length === 0) return;

      const currentIndex = selectedTaskId
        ? tasks.findIndex((t) => t.id === selectedTaskId)
        : -1;

      let newIndex: number;

      if (currentIndex === -1) {
        // No task selected - select first task
        newIndex = 0;
      } else if (direction === "next") {
        // Move to next task (wrap to start if at end)
        newIndex = currentIndex + 1 >= tasks.length ? 0 : currentIndex + 1;
      } else {
        // Move to previous task (wrap to end if at start)
        newIndex = currentIndex - 1 < 0 ? tasks.length - 1 : currentIndex - 1;
      }

      selectTask(tasks[newIndex].id);

      // Scroll task into view
      setTimeout(() => {
        const element = document.querySelector(
          `[data-task-id="${tasks[newIndex].id}"]`,
        );
        element?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 0);
    },
    [tasks, selectedTaskId, selectTask],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ignore if typing in input/textarea or if modifiers are pressed
      const target = event.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      switch (event.key) {
        case "ArrowDown":
        case "j":
          event.preventDefault();
          navigateToTask("next");
          break;
        case "ArrowUp":
        case "k":
          event.preventDefault();
          navigateToTask("prev");
          break;
        case "Escape":
          event.preventDefault();
          selectTask(null);
          break;
      }
    },
    [navigateToTask, selectTask],
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return {
    navigateToTask,
  };
}
