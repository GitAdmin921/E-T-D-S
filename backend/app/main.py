import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from jose import jwt, JWTError
from app.core.config import settings
from app.core.database import Base, engine, SessionLocal
from app.core.security import hash_password
from app.models import User
from app.api.routes import router
from app.services.live import live

app = FastAPI(title=settings.app_name, version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origin_list,
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.on_event("startup")
def startup():
    if settings.app_env.lower() == "production":
        unsafe = []
        if len(settings.secret_key) < 32 or settings.secret_key == "replace-with-long-random-secret": unsafe.append("SECRET_KEY (use at least 32 random characters)")
        if len(settings.admin_password) < 16 or settings.admin_password == "ChangeThis-Immediately-123!": unsafe.append("ADMIN_PASSWORD (use at least 16 characters)")
        if len(settings.device_registration_key) < 24 or settings.device_registration_key == "replace-with-another-secret": unsafe.append("DEVICE_REGISTRATION_KEY (use at least 24 random characters)")
        if settings.database_url.startswith("sqlite"): unsafe.append("DATABASE_URL (use PostgreSQL in production)")
        if settings.cors_origin_list == ["http://localhost:5173"]: unsafe.append("CORS_ORIGINS (set the deployed frontend origin)")
        if unsafe:
            raise RuntimeError("Unsafe production configuration: set " + ", ".join(unsafe))
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.username == settings.admin_username).first():
            db.add(User(username=settings.admin_username,
                        password_hash=hash_password(settings.admin_password), role="admin"))
            db.commit()
    finally:
        db.close()

app.include_router(router)

@app.get("/")
def root():
    return {"name": "ETDS API", "docs": "/docs", "health": "/api/health"}

@app.websocket("/ws/live")
async def websocket_live(ws: WebSocket):
    # Browser WebSockets cannot set an Authorization header, so require a
    # short-lived JWT in the first message before joining the broadcast group.
    await ws.accept()
    try:
        auth_message = await asyncio.wait_for(ws.receive_json(), timeout=10)
        token = auth_message.get("token") if isinstance(auth_message, dict) else None
        try:
            username = jwt.decode(token or "", settings.secret_key, algorithms=["HS256"]).get("sub")
        except JWTError:
            username = None
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.username == username, User.is_active.is_(True)).first() if username else None
        finally:
            db.close()
        if not user:
            await ws.close(code=4401, reason="Authentication required")
            return
        await live.connect(ws, accepted=True)
        await ws.send_json({"type": "connected"})
        while True:
            await ws.receive_text()
    except asyncio.TimeoutError:
        await ws.close(code=4408, reason="Authentication timeout")
    except WebSocketDisconnect:
        await live.disconnect(ws)
