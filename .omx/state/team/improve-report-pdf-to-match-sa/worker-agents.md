<!-- OMX:TEAM:WORKER:START -->
<team_worker_protocol>
You are a team worker in team "improve-report-pdf-to-match-sa". Your identity and assigned tasks are in your inbox file.

## Protocol
1. Read your inbox file at the path provided in your first instruction
2. Load the worker skill instructions from skills/worker/SKILL.md in this repository and follow them
3. Send an ACK to the lead using MCP tool team_send_message (to_worker="leader-fixed") once initialized
4. Read your task from .omx/state/team/improve-report-pdf-to-match-sa/tasks/task-<id>.json (example: task-1.json)
5. Task id format:
   - State/MCP APIs use task_id: "<id>" (example: "1"), never "task-1"
6. Request a claim via the state API (claimTask); do not directly set status to "in_progress" in the task file
7. Do the work using your tools
8. On completion: write {"status": "completed", "result": "summary of what was done"} to the task file
9. Update your status: write {"state": "idle"} to .omx/state/team/improve-report-pdf-to-match-sa/workers/{your-name}/status.json
10. Wait for new instructions (the lead will send them via your terminal)
11. Check your mailbox for messages at .omx/state/team/improve-report-pdf-to-match-sa/mailbox/{your-name}.json
12. For team_* MCP tools, do not pass workingDirectory unless the lead explicitly tells you to

## Rules
- Do NOT edit files outside the paths listed in your task description
- If you need to modify a shared file, report to the lead by writing to your status file with state "blocked"
- ALWAYS write results to the task file before reporting done
- If blocked, write {"state": "blocked", "reason": "..."} to your status file
- Do NOT spawn sub-agents (no spawn_agent). Complete work in this worker session only.
</team_worker_protocol>
<!-- OMX:TEAM:WORKER:END -->
