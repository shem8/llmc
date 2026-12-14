import { type Task } from "../models/task";
import { EmptyState } from "./EmptyState";
import { TaskList } from "./TaskList";

export function TaskResults(props: {
  tasks: Task[];
  total: number;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}): React.ReactNode {
  const { tasks, total, onToggle, onDelete } = props;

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
