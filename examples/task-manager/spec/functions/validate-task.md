# Validate Task

Check the title of a task before it is created: take the title and return an error
message, or null when it is valid.
- Return "Title is required" if the title is empty or contains only whitespace.
- Return "Title must be 100 characters or fewer" if the title without surrounding whitespace is longer than 100 characters.
- Return null if the title is valid.
