from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile, File, Form
from fastapi.responses import JSONResponse
from database import get_database
from app.schemas import ConversationRequest, MessagesRequest, AIMessageRequest
from datetime import datetime
from bson import ObjectId
from workflow.chatbot import build_compiled_graph
from workflow.title_generator import generate_title
import re
from typing import Tuple, List, Optional
import os
import uuid
import aiofiles
from services.rag_flow import process_documents


router = APIRouter(prefix="/conversation", tags=["Conversation"])

UPLOAD_DIR = "uploads/documents"
os.makedirs(UPLOAD_DIR, exist_ok=True)

def extract_text_and_sources(ai_text: str) -> Tuple[str, List[str]]:
    text = ai_text.replace('\n', ' ').strip()
    
    source_matches = re.findall(r'\[Sources?:\s*([^\]]+)\]', text, re.IGNORECASE)
    
    all_sources = []
    for match in source_matches:
        individual_sources = [s.strip() for s in match.split(',') if s.strip()]
        all_sources.extend(individual_sources)
    
    unique_sources = []
    for source in all_sources:
        if source and source not in unique_sources:
            unique_sources.append(source)
    
    clean_text = re.sub(r'\s*\[Sources?:[^\]]+\]', '', text, flags=re.IGNORECASE)
    
    clean_text = re.sub(r'\s+', ' ', clean_text).strip()
    
    return clean_text, unique_sources


def serialize_doc(doc):
    """Convert MongoDB BSON document to a clean JSON-serializable dict"""
    doc["_id"] = str(doc["_id"])
    if "user_id" in doc:
        doc["user_id"] = str(doc["user_id"])
    if "created_at" in doc and isinstance(doc["created_at"], datetime):
        doc["created_at"] = doc["created_at"].isoformat()
    if "updated_at" in doc and isinstance(doc["updated_at"], datetime):
        doc["updated_at"] = doc["updated_at"].isoformat()
    return doc

@router.post("/new-conversation")
async def new_conversation(user: ConversationRequest, db=Depends(get_database)):
    try:
        if not user.user_id or user.user_id == "":
            raise HTTPException(status_code=400, detail="User ID is required.")

        conversation = await db.conversations.insert_one({"user_id": ObjectId(user.user_id), "title": user.title, "isPinned": False,  "created_at": datetime.utcnow(), "updated_at": datetime.utcnow()})
    
        if conversation:
            filter_query = {"_id": ObjectId(user.user_id)}
            await db.users.find_one_and_update(filter_query, {"$push": {"conversation_log": conversation.inserted_id }})

        return JSONResponse(status_code=201, content={"message": "New conversation created!", "status": True})

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error occurred: {e}")

@router.get("/get-all-conversations/{user_id}")
async def get_all_conversations(user_id: str, db=Depends(get_database)):
    try:
        user_based_conversations = db.conversations.find({"user_id": ObjectId(user_id)})
        convos = await user_based_conversations.to_list(length=None)

        convos = [serialize_doc(doc) for doc in convos]

        return JSONResponse(status_code=200, content={"message": "Retrieved all documents successfully!", "status": True, "conversations": convos})

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error occurred: {e}")
    

@router.post("/get-messages/{conversation_id}")
async def get_messages(conversation_id: str, db=Depends(get_database)):
    if not conversation_id:
        raise HTTPException(status_code=400, detail="Conversation ID is required.")

    messages = db.messages.find({"conversation_id": conversation_id })

    if not messages:
        return JSONResponse(status_code=200, content={"message": "No messages found for this conversation ID", "status": True})

    fixed_messages = await messages.to_list(length=None)
    fixed_messages = [serialize_doc(doc) for doc in fixed_messages]

    return JSONResponse(status_code=200, content={"message": "Messages retrieved successfully!", "status": True, "messages": fixed_messages})

@router.post("/add-message")
async def add_message(
    conversation_id: str = Form(...),
    user_id: str = Form(...),
    sender: str = Form(...),
    text: str = Form(...),
    status: str = Form("uploaded"),
    files: List[UploadFile] = File(...),
    db=Depends(get_database)
):
    """Handle multiple files in a single request"""
    try:
        if not conversation_id:
            raise HTTPException(status_code=400, detail="Conversation ID is required.")
        
        if len(files) > 2:
            raise HTTPException(status_code=400, detail="Maximum 2 files allowed per message")
        
        uploaded_files = []
        
        for i, file in enumerate(files):
            if not file.filename:
                continue
                
            try:
                allowed_extensions = ['.pdf', '.doc', '.docx', '.txt', '.csv']
                file_extension = os.path.splitext(file.filename)[1].lower()
                
                if file_extension not in allowed_extensions:
                    raise HTTPException(
                        status_code=400, 
                        detail=f"File type {file_extension} not supported for {file.filename}"
                    )
                
                uploaded_file_id = str(uuid.uuid4())
                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                random_suffix = str(uuid.uuid4())[:8]
                safe_filename = f"{timestamp}_{random_suffix}_{file.filename}"
                file_path = os.path.join(UPLOAD_DIR, safe_filename)
                
                async with aiofiles.open(file_path, 'wb') as f:
                    content = await file.read()
                    await f.write(content)
                    file_size = len(content)

                await db.uploaded_files.insert_one({
                    "_id": uploaded_file_id,
                    "user_id": user_id,
                    "conversation_id": conversation_id,
                    "original_filename": file.filename,
                    "stored_filename": safe_filename,
                    "file_path": file_path,
                    "file_size": file_size,
                    "file_type": file.content_type or "application/octet-stream",
                    "upload_date": datetime.utcnow(),
                    "status": status
                })
                
                uploaded_files.append({
                    "filename": file.filename,
                    "file_id": uploaded_file_id,
                    "file_size": file_size,
                    "file_path": file_path
                })
                
            except Exception as file_error:
                print(f"❌ Error processing file {file.filename}: {file_error}")
                continue
        
        message_data = {
            "conversation_id": conversation_id, 
            "sender": sender, 
            "text": text,
            "created_at": datetime.utcnow(),
            "has_file": len(uploaded_files) > 0,
            "file_count": len(uploaded_files)
        }
        
        if uploaded_files:
            message_data.update({
                "filenames": [f["filename"] for f in uploaded_files],
                "file_ids": [f["file_id"] for f in uploaded_files],
                "total_file_size": sum(f["file_size"] for f in uploaded_files)
            })
        
        await db.messages.insert_one(message_data)
        message_count = await db.messages.count_documents({"conversation_id": conversation_id})

        if message_count <= 1:
            title = await generate_title(text)
            if title:
                await db.conversations.find_one_and_update(
                    {"_id": ObjectId(conversation_id)},
                    {"$set": {"title": title, "updated_at": datetime.utcnow()}}
                )

        return JSONResponse(status_code=200, content={
            "message": "Message with files added successfully!",
            "status": True,
            "files_uploaded": len(uploaded_files),
            "uploaded_files": uploaded_files
        })
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Multiple files upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}") 



@router.post("/get-ai-message")
async def get_bot_message(request: AIMessageRequest, db=Depends(get_database)):
    try:
        if not request.conversation_id:
            raise HTTPException(status_code=400, detail="Conversation ID is required.")
        

        documents_processed = False
        if request.uploaded_files and len(request.uploaded_files) > 0:
            files_to_process = request.uploaded_files[:2]
            
            print(f"Processing {len(files_to_process)} documents...")
            documents_processed = await process_documents(
                files_to_process, 
                request.conversation_id, 
                db
            )

        ai_response = await build_compiled_graph(
            request.conversation_id, 
            request.text,
            request.uploaded_files if documents_processed else None
        )
        
        if not ai_response or not ai_response.get("content"):
            raise HTTPException(status_code=400, detail="Error occurred while getting AI Response.")

        full_bot_text = ai_response["content"]
        clean_text, sources = extract_text_and_sources(full_bot_text)

        await db.messages.insert_one({
            "conversation_id": request.conversation_id, 
            "sender": "bot", 
            "text": clean_text,
            "sources": sources,
            "raw_response": full_bot_text,
            "created_at": datetime.utcnow()
        })

        return JSONResponse(status_code=200, content={
                "message": "AI Chat retrieved successfully!", 
                "status": True,
                "text": full_bot_text,
                "sources": sources
        })

    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error occurred: {e}")


@router.post("/delete-conversation/{conversation_id}")
async def delete_conversation(conversation_id: str, request: Request, db=Depends(get_database)):
    data = await request.json()
    user_id = data.get("user_id")
    if not conversation_id:
        raise HTTPException(status_code=400, detail="Conversation ID is required.")

    filter_query = {"_id": ObjectId(conversation_id)}
    document = await db.conversations.find_one_and_delete(filter_query)

    await db.messages.delete_many({"conversation_id": conversation_id})
    await db.users.update_one({"_id": ObjectId(user_id)}, {"$pull": {"conversation_log": ObjectId(conversation_id)}})
    await db.uploaded_files.delete_many({"conversation_id": conversation_id})
    return JSONResponse(status_code=200, content={"message": "Conversation and its messages are deleted successfully!", "status": True})

@router.post("/pin-unpin-conversation/{conversation_id}")
async def pin_conversation(conversation_id: str, request: Request, db=Depends(get_database)):
    data = await request.json()
    isPinned = data.get("is_pinned")

    if not conversation_id:
        raise HTTPException(status_code=400, detail="Conversation ID is required.")

    filter_query = {"_id": ObjectId(conversation_id)}
    await db.conversations.find_one_and_update(filter_query, {"$set": {"isPinned": isPinned}})

    return JSONResponse(status_code=200, content={"message": "Pin status changed!", "status": True})

