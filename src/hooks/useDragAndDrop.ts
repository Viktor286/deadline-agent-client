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

export function useDragAndDrop() {
  const tasks = useTaskStore(
    useShallow((state) => sortByPosition(state.tasks)),
  );
  const reorderTask = useTaskStore((state) => state.reorderTask);

  // Configure sensors for both mouse/touch and keyboard drag
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement required to start drag (prevents accidental drags)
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

    const oldIndex = tasks.findIndex((t) => t.id === active.id);
    const newIndex = tasks.findIndex((t) => t.id === over.id);

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    // Calculate new position based on neighbors
    const newPosition = calculateNewPosition(tasks, oldIndex, newIndex);

    // Update task position in store
    reorderTask(active.id as string, newPosition);
  };

  return {
    sensors,
    handleDragEnd,
    taskIds: tasks.map((t) => t.id),
  };
}
