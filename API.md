# API Contract (Frontend <-> Backend <-> Agent)

Base URL (local): http://localhost:8000

## 1. GET /health
Checks if the backend server is running.

Response:
{
  "status": "ok"
}

## 2. POST /run-agent
Sends a task to the agent workflow and saves the run.

Request:
{
  "task": "Summarize meeting notes and create action items",
  "context": {}
}

Response:
{
  "run_id": "run_001",
  "status": "completed",
  "steps": [
    {
      "step": 1,
      "agent": "planner",
      "message": "Planned the steps",
      "output": {}
    }
  ],
  "result": {
    "summary": "Example output"
  }
}

## 3. GET /history
Returns past runs from the database.

Response:
[
  {
    "run_id": "run_001",
    "task": "Summarize meeting notes and create action items",
    "status": "completed"
  }
]
