@app.post("/reset-demo")
def reset_demo():
    reset_demo_data()
    return {"status": "reset"}
    @app.post("/reset-demo") + def reset_demo(): + reset_demo_data() + return {"status": "reset"}