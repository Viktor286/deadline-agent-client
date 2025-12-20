'use client';

import {SubtaskItem} from './SubtaskItem';
import {SubtaskForm} from './SubtaskForm';
import {useSubtasksByTask} from '@/store/selectors';
import {Progress} from '@/components/ui/progress';
import {calculateTaskProgress} from '@/lib/taskUtils';

interface SubtaskListProps {
    taskId: string;
}

export function SubtaskList({taskId}: SubtaskListProps) {
    const subtasks = useSubtasksByTask(taskId);
    const progress = calculateTaskProgress(subtasks);
    const doneCount = subtasks.filter((s) => s.status === 'done').length;

    return (
        <div className="space-y-4">
            {/* Header with progress */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                        Subtasks ({doneCount}/{subtasks.length})
                    </h3>
                    {subtasks.length > 0 && (
                        <span className="text-xs text-muted-foreground">{progress}% complete</span>
                    )}
                </div>
                {subtasks.length > 0 && (
                    <Progress value={progress} className="h-2"/>
                )}
            </div>

            {/* Add subtask form */}
            <SubtaskForm taskId={taskId}/>

            {/* Subtasks list */}
            {subtasks.length > 0 && (
                <div className="space-y-2">
                    {subtasks.map((subtask) => (
                        <SubtaskItem key={subtask.id} subtask={subtask}/>
                    ))}
                </div>
            )}
        </div>
    );
}
