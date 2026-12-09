@app.get("/activity")
def activity():
    return get_recent_activity()
    @app.get("/dashboard")
def dashboard():
    return get_dashboard_summary()