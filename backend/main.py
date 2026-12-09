import uuid
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from db import init_db, save_run, get_run, list_runs

app = FastAPI(title="Spectrum Hackathon Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


class RunRequest(BaseModel):
    task: str
    context: dict = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/run-agent")
def run_agent(req: RunRequest):
    run_id = f"run_{uuid.uuid4().hex[:6]}"
    steps = [
        {"step": 1, "agent": "planner", "message": f"Planned task: {req.task}", "output": {}},
        {"step": 2, "agent": "executor", "message": "Generated response", "output": {}},
    ]
    result = {"summary": f"Completed task: {req.task}"}

    save_run(run_id=run_id, task=req.task, status="completed", steps=steps, result=result)
    return {
        "run_id": run_id,
        "status": "completed",
        "steps": steps,
        "result": result,
    }


@app.get("/history")
def history():
    return list_runs()


@app.get("/runs/{run_id}")
def single_run(run_id: str):
    data = get_run(run_id)
    if not data:
        raise HTTPException(status_code=404, detail="Run not found")
    return data