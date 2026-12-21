import type * as React from "react";
import { type Task } from "../models/task";
import { EmptyState } from "./EmptyState";
import { TaskList } from "./TaskList";

export function TaskResults({
  tasks,
  total,
  onToggle,
  onDelete,
}: {
  tasks: Task[];
  total: number;
  onToggle: (taskId: string) => void;
  onDelete: (taskId: string) => void;
}): React.ReactNode {
  if (total === 0) {
    return (
      <EmptyState title="No tasks yet" message="Add your first task to get started." />
    );
  }

  if (tasks.length === 0) {
    return (
      <EmptyState
        title="No matching tasks"
        message="Try a different search or filter."
      />
    );
  }

  return <TaskList tasks={tasks} onToggle={onToggle} onDelete={onDelete} />;
}
