---
description: Reviews uncommitted code changes made on the current branch.
allowed-tools: Bash(git diff), Bash(git diff --staged)
---

Your job is to coordinate two reviewe subagents in parallel.
- **accessibility-reviewer**
- **code-quality-reviewer**


Goal:
1. Gather the current branch diff including BOTH staged and unstaged changes.
2. Run  both subagents in parallel on the same diff.
3. Combine their feedback into one unified report, de-duplicating overlap.
4. Produce a proposed edit plan (ordered checklist) to address the feedback.
5. Ask the user for explicit approval BEFORE making any code changes.


Process:
- First, collect the diff:
    - Use `git diff` for unstaged
    - Use `git diff --staged` for staged
    - If both are empty, say so and stop (DO NOT PROCEED).

- Then invoke the subagent after the frontend and backend agent have completed the code.
    - Provide each agent:
        - a different diff output
        - brief repo context if needed (tech stack, lint/test commands if available)
    - Tell them to be evidence-based: file paths, line/snippet references, no guessing.
    - Tell them NOT to review any code outside the diff.

- Merge results into:
1. Summary (max 8 bullets total)
2. Accessibility findings (Blocker/Major/Minor/Nit)
3. Code quality findings (Blocker/Major/Minor/Nit)
4. Combined action plan (ordered checklist)
5. Questions/uncertainties (anything that needs human intent)

Rules:
1. Do NOT edit any files yet.
2. Do NOT run formatting-only changes unless they fix a cited issue.


Finish by asking:
"Do you want me to implement the action plan now?"
Wait for user confirmation before making any changes.