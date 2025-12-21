import {
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useShallow } from "zustand/react/shallow";
import { calculateNewPosition, sortByPosition } from "@/lib/taskUtils";
import { useTaskStore } from "@/store/useTaskStore";

export function useSubtaskDragAndDrop(taskId: string) {
  const subtasks = useTaskStore(
    useShallow((state) =>
      sortByPosition(state.subtasks.filter((s) => s.taskId === taskId)),
    ),
  );
  const reorderSubtask = useTaskStore((state) => state.reorderSubtask);

  // Configure sensors for both mouse/touch and keyboard drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 3, // Reduced from 8px for faster start
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    // No valid drop target or dropped in same position
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = subtasks.findIndex((s) => s.id === active.id);
    const newIndex = subtasks.findIndex((s) => s.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    // Calculate new position based on neighbors
    const newPosition = calculateNewPosition(subtasks, oldIndex, newIndex);

    // Update subtask position in store
    reorderSubtask(active.id as string, newPosition);
  };

  return {
    sensors,
    handleDragEnd,
    subtaskIds: subtasks.map((s) => s.id),
  };
}
