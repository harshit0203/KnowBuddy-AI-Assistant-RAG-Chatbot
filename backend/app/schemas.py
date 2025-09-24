from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class SignUpRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    confirm_password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    old_password: str
    new_password: str
    confirm_password: str

class ConversationRequest(BaseModel):
    user_id: str
    title: str

class MessagesRequest(BaseModel):
    conversation_id: str
    sender: str
    text: str
    filename: str
    file_id: Optional[str] = None
    status: str = "uploaded"

class AIMessageRequest(BaseModel):
    conversation_id: str
    text: str
    uploaded_files: list
