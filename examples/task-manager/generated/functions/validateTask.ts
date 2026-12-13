export function validateTask(title: string): string | null {
  if (title.trim().length === 0) {
    return "Title is required";
  }
  if (title.trim().length > 100) {
    return "Title must be 100 characters or fewer";
  }
  return null;
}
