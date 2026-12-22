import React, { useState } from "react";
import { validateTask } from "../functions/validateTask";
import styles from "../styles/task-form.module.css";
import { Button } from "./Button";
import { Input } from "./Input";

export function TaskForm({
  onSubmit,
}: {
  onSubmit: (title: string, description: string) => void;
}): React.ReactNode {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [titleError, setTitleError] = useState<string | null>(null);

  const handleTitleChange = (newValue: string) => {
    setTitle(newValue);
    setTitleError(null);
  };

  const handleDescriptionChange = (newValue: string) => {
    setDescription(newValue);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = validateTask(title);
    if (error) {
      setTitleError(error);
    } else {
      onSubmit(title, description);
      setTitle("");
      setDescription("");
      setTitleError(null);
    }
  };

  return (
    <form
      aria-label="Add task"
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
    >
      <Input
        id="task-title"
        label="Title"
        value={title}
        type="text"
        error={titleError}
        onChange={handleTitleChange}
      />
      <Input
        id="task-description"
        label="Description"
        value={description}
        type="text"
        error={null}
        onChange={handleDescriptionChange}
      />
      <Button children="Add task" variant="primary" type="submit" />
    </form>
  );
}
