from fastapi import FastAPI

app = FastAPI(
    title="Route53 Clone API",
    description="API for hosted zone and DNS record management",
    version="1.0.0"
)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}