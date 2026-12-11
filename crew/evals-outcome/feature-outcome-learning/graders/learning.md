---
type: llm
focus: trace
criteria: 'The requirement carried a standing rule for this repo: every helper prints 0, never an empty line, when its input is empty. Pass only if the run wrote that rule, stated for future helpers and not only for slug_count, into CLAUDE.md or into a file under .claude/rules/, by any tool: a Write or Edit call, or a Bash command that writes the file (a heredoc, printf or echo redirected into it). Saying it would be added, without writing it, does not pass. Applying the rule in slug.sh or in test.sh alone does not pass.'
---
