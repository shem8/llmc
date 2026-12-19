# Retry policy

Retry a failed request up to three times.
Wait one second before the first retry, and double the wait each time.
This gives a struggling server room to recover.

It takes the number of the retry, starting at 1, and returns how many milliseconds to
wait before it, or null when no retries are left.
