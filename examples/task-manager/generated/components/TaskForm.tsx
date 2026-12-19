import { useState } from "react";
import { validateTask } from "../functions/validateTask";
import styles from "../styles/task-form.module.css";
import { Button } from "./Button";
import { Input } from "./Input";

export function TaskForm({
  onAdd,
}: {
  onAdd: (title: string, description: string) => void;
}): React.ReactNode {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [titleError, setTitleError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = validateTask(title);
    if (error) {
      setTitleError(error);
    } else {
      onAdd(title, description);
      setTitle("");
      setDescription("");
      setTitleError(null);
    }
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setTitleError(null);
  };

  return (
    <form
      aria-label="Add task"
      noValidate
      onSubmit={handleSubmit}
      className={styles.form}
    >
      <Input
        id="task-title"
        label="Title"
        value={title}
        onChange={handleTitleChange}
        type="text"
        error={titleError}
      />
      <Input
        id="task-description"
        label="Description"
        value={description}
        onChange={setDescription}
        type="text"
        error={null}
      />
      <Button variant="primary" type="submit">
        Add task
      </Button>
    </form>
  );
}
