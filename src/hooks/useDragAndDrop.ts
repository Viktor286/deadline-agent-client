import {
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useTaskActions } from "@/hooks/useAppActions";
import { calculateNewPosition } from "@/lib/taskUtils";
import { useTasks } from "@/store/selectors";

export function useDragAndDrop() {
  const tasks = useTasks();
  const { reorderTask } = useTaskActions();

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
