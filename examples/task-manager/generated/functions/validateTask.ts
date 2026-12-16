export function validateTask(title: string): string | null {
  const trimmedTitle = title.trim();

  if (trimmedTitle.length === 0) {
    return "Title is required";
  }

  if (trimmedTitle.length > 100) {
    return "Title must be 100 characters or fewer";
  }

  return null;
}
