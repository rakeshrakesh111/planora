from fastapi import FastAPI

app = FastAPI(title="PLANORA API", version="0.1.0")

@app.get("/health")
def health_check():
    return {"status": "ok", "app": "PLANORA"}
