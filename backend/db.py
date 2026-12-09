import json
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "hackathon.db"


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS runs (
                run_id TEXT PRIMARY KEY,
                task TEXT NOT NULL,
                status TEXT NOT NULL,
                steps_json TEXT NOT NULL,
                result_json TEXT NOT NULL
            )
            """
        )


def save_run(run_id: str, task: str, status: str, steps: list, result: dict):
    with get_conn() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO runs (run_id, task, status, steps_json, result_json)
            VALUES (?, ?, ?, ?, ?)
            """,
            (run_id, task, status, json.dumps(steps), json.dumps(result)),
        )


def get_run(run_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM runs WHERE run_id = ?", (run_id,)).fetchone()
        if not row:
            return None
        return {
            "run_id": row["run_id"],
            "task": row["task"],
            "status": row["status"],
            "steps": json.loads(row["steps_json"]),
            "result": json.loads(row["result_json"]),
        }


def list_runs():
    with get_conn() as conn:
        rows = conn.execute("SELECT run_id, task, status FROM runs ORDER BY rowid DESC").fetchall()
        return [dict(r) for r in rows]