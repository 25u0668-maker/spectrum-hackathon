external = run_external_agent(req.task, req.context)
    if external:
        save_run(run_id=run_id, task=req.task, status="completed", steps=external.get("steps", []), result=external.get("result", {}))
        return {"run_id": run_id, "status": "completed", "steps": external.get("steps", []), "result": external.get("result", {})}