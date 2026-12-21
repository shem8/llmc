import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TaskCard } from "../components/TaskCard";
import { type Task, type TaskStatus } from "../models/task";

const pendingTask: Task = {
  id: "a",
  title: "Write tests",
  description: "",
  status: "pending" as TaskStatus,
  createdAt: new Date().toISOString(),
  completedAt: null,
};

const completedTask: Task = {
  ...pendingTask,
  status: "completed" as TaskStatus,
  completedAt: new Date().toISOString(),
};

describe("TaskCard", () => {
  it("displays the task title as a level-three heading", () => {
    render(<TaskCard task={pendingTask} onToggle={vi.fn()} onDelete={vi.fn()} />);
    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading.textContent).toBe("Write tests");
  });

  it("renders an unchecked checkbox for a pending task", () => {
    render(<TaskCard task={pendingTask} onToggle={vi.fn()} onDelete={vi.fn()} />);
    const checkbox = screen.getByRole("checkbox");
    expect((checkbox as HTMLInputElement).checked).toBe(false);
  });

  it("renders a checked checkbox for a completed task", () => {
    render(<TaskCard task={completedTask} onToggle={vi.fn()} onDelete={vi.fn()} />);
    const checkbox = screen.getByRole("checkbox");
    expect((checkbox as HTMLInputElement).checked).toBe(true);
  });

  it("calls onToggle with the task id when the checkbox is clicked", async () => {
    const onToggle = vi.fn();
    render(<TaskCard task={pendingTask} onToggle={onToggle} onDelete={vi.fn()} />);
    const checkbox = screen.getByRole("checkbox");
    await userEvent.click(checkbox);
    expect(onToggle).toHaveBeenCalledWith("a");
  });

  it("calls onDelete with the task id when the delete button is clicked", async () => {
    const onDelete = vi.fn();
    render(<TaskCard task={pendingTask} onToggle={vi.fn()} onDelete={onDelete} />);
    const deleteButton = screen.getByRole("button");
    await userEvent.click(deleteButton);
    expect(onDelete).toHaveBeenCalledWith("a");
  });
});
