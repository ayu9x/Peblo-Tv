"""
Peblo TV Mini — FastAPI application.

Entry point for the backend API.
Sets up CORS, routes, lifespan (DB init + seed), and static file serving.
"""
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import engine, Base
from app.seed import create_tables, seed_database
from app.routers import shows, episodes, artwork, catalog, admin, audit


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan:
    - On startup: create tables and seed data
    - On shutdown: dispose engine
    """
    # Startup
    await create_tables()
    await seed_database()
    yield
    # Shutdown
    await engine.dispose()


app = FastAPI(
    title="Peblo TV Mini API",
    description="CMS + Catalogue API for Peblo TV streaming content management",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow CMS and Viewer UIs
origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount storage directory for serving uploaded artwork
storage_path = settings.STORAGE_PATH
os.makedirs(storage_path, exist_ok=True)
app.mount("/storage", StaticFiles(directory=storage_path), name="storage")

# Register routers
app.include_router(shows.router)
app.include_router(episodes.router)
app.include_router(artwork.router)
app.include_router(catalog.router)
app.include_router(admin.router)
app.include_router(audit.router)


@app.get("/")
async def root():
    return {
        "service": "Peblo TV Mini API",
        "version": "1.0.0",
        "docs": "/docs",
    }
