from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import connect_to_mongo, close_mongo_connection
from routes import signup, login, password_reset, conversation, actions, settings, dashboard

app = FastAPI(
    title="KnowBuddy API",
    description="Backend for the KnowBuddy RAG Chatbot",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(signup.router)
app.include_router(login.router)
app.include_router(password_reset.router)
app.include_router(conversation.router)
app.include_router(actions.router)
app.include_router(settings.router)
app.include_router(dashboard.router)

@app.on_event("startup")
async def startup_db_client():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_db_client():
    await close_mongo_connection()

@app.get("/")
async def root():
    return {"message": "Welcome to the KnowBuddy FastAPI backend!"}
