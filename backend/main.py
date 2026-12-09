@app.get("/activity")
def activity():
    return get_recent_activity()