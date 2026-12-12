from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database import Base, engine
from app.models.hosted_zone import HostedZone
from app.routers.hosted_zones import router as zones_router
from app.models.dns_record import DNSRecord
from app.routers.dns_records import router as records_router
from app.models.user import User
from app.models.session import UserSession
from app.routers.auth import router as auth_router
from app.models.zone_tag import ZoneTag
from app.models.change_history import ChangeHistory
from app.routers.zone_tags import router as tags_router
from app.routers.change_history import router as history_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="Route53 Clone API",
    description="API for hosted zone and DNS record management",
    version="1.0.0",
    lifespan=lifespan
)
app.include_router(zones_router)
app.include_router(records_router)
app.include_router(auth_router)
app.include_router(tags_router)
app.include_router(history_router)

@app.get("/api/health")
def health_check():
    return {"status": "ok"}