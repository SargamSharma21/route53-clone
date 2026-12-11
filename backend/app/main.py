from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database import Base, engine
from app.models.hosted_zone import HostedZone
from app.routers.hosted_zones import router as zones_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Route53 Clone API",
    description="API for hosted zone and DNS record management",
    version="1.0.0",
    lifespan=lifespan
)
app.include_router(zones_router)

@app.get("/api/health")
def health_check():
    return {"status": "ok"}