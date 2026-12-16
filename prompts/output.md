# Output format

Respond with one JSON object and nothing else.
On success: {"status":"success","code":"<complete file source>"}
If the specification is ambiguous in that sense: {"status":"error","diagnostics":[{"code":"AMBIGUOUS_SPEC","message":"<what is undefined>"}]}
The `code` string is the raw file content with normal line breaks and indentation. Do not wrap it in Markdown fences.
