from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse, FileResponse
from database import get_database
from datetime import datetime, timezone
from bson import ObjectId
import asyncio


router = APIRouter(prefix="/dashboard", tags=['Dashboard'])

@router.post("/dashboard-data/{user_id}")
async def dashboard_data(user_id: str, db=Depends(get_database)):
    try:
        if not user_id:
            raise HTTPException(status_code=400, detail="User ID is required.")
        
        user_exists = await db.users.find_one({"_id": ObjectId(user_id)})
        if not user_exists:
            raise HTTPException(status_code=404, detail="User not found")
        
        
        now_utc = datetime.now(timezone.utc)
        today_start = now_utc.replace(hour=0, minute=0, second=0, microsecond=0)
        today_end = now_utc.replace(hour=23, minute=59, second=59, microsecond=999999)
        
        async def get_recent_documents():
            try:
                documents = []
                cursor = db.uploaded_files.find(
                    {"user_id": user_id},
                    {
                        "original_filename": 1,
                        "upload_date": 1,
                        "file_size": 1,
                        "file_type": 1,
                        "conversation_id": 1,
                        "_id": 1
                    }
                ).sort("upload_date", -1).limit(15)
                
                async for doc in cursor:                    
                    upload_date = doc.get("upload_date")
                    time_ago = calculate_time_ago(upload_date)
                    
                    filename = doc.get("original_filename", "Unknown File")
                    file_extension = filename.split('.')[-1].lower() if '.' in filename else 'unknown'
                    
                    documents.append({
                        "id": str(doc.get("_id")),
                        "name": filename,
                        "when": time_ago,
                        "type": file_extension,
                        "size": doc.get("file_size", 0),
                        "conversation_id": doc.get("conversation_id", ""),
                        "upload_date": upload_date.isoformat() if upload_date else None
                    })
                
                return documents
            except Exception as e:
                print(f"❌ Error fetching recent documents: {e}")
                return []
        
        def calculate_time_ago(upload_date):
            if not upload_date:
                return "Unknown"
            
            try:
                if upload_date.tzinfo is not None:
                    time_diff = now_utc - upload_date
                else:
                    upload_date = upload_date.replace(tzinfo=timezone.utc)
                    time_diff = now_utc - upload_date
                
                if time_diff.days > 0:
                    return f"{time_diff.days}d ago"
                elif time_diff.seconds > 3600:
                    hours = time_diff.seconds // 3600
                    return f"{hours}h ago"
                elif time_diff.seconds > 60:
                    minutes = time_diff.seconds // 60
                    return f"{minutes}m ago"
                else:
                    return "Just now"
            except Exception as e:
                print(f"Error calculating time ago: {e}")
                return "Unknown"
        
        
        await db.uploaded_files.find_one({}, {"user_id": 1})
        
        recent_documents_task = get_recent_documents()
        
        today_conversations_task = db.conversations.count_documents({
            "user_id": ObjectId(user_id),
            "created_at": {"$gte": today_start, "$lte": today_end}
        })
        
        today_documents_task = db.uploaded_files.count_documents({
            "user_id": user_id,
            "upload_date": {"$gte": today_start, "$lte": today_end}
        })
        
        total_conversations_task = db.conversations.count_documents({"user_id": ObjectId(user_id)})
        total_documents_task = db.uploaded_files.count_documents({"user_id": user_id})
        
        today_messages_task = db.messages.count_documents({
            "user_id": user_id,
            "timestamp": {"$gte": today_start, "$lte": today_end}
        })
        
        results = await asyncio.gather(
            recent_documents_task,
            today_conversations_task,
            today_documents_task,
            total_conversations_task,
            total_documents_task,
            today_messages_task,
            return_exceptions=True
        )
        
        recent_documents, today_conversations_count, today_documents_count, total_conversations, total_documents, today_messages_count = results
        
        if isinstance(recent_documents, Exception):
            recent_documents = []
        
        today_conversations_count = int(today_conversations_count) if not isinstance(today_conversations_count, Exception) else 0
        today_documents_count = int(today_documents_count) if not isinstance(today_documents_count, Exception) else 0
        total_conversations = int(total_conversations) if not isinstance(total_conversations, Exception) else 0
        total_documents = int(total_documents) if not isinstance(total_documents, Exception) else 0
        today_messages_count = int(today_messages_count) if not isinstance(today_messages_count, Exception) else 0
        
        conversation_percentage = min((today_conversations_count / 25) * 100, 100) if today_conversations_count else 0
        document_percentage = min((today_documents_count / 20) * 100, 100) if today_documents_count else 0
        
        
        return JSONResponse(status_code=200, content={
            "message": "Dashboard data retrieved successfully",
            "status": True,
            "data": {
                "recent_documents": recent_documents,
                "today_usage": {
                    "conversations": {
                        "count": today_conversations_count,
                        "percentage": round(conversation_percentage, 1),
                        "total_all_time": total_conversations
                    },
                    "documents": {
                        "count": today_documents_count,
                        "percentage": round(document_percentage, 1),
                        "total_all_time": total_documents
                    },
                    "messages": {
                        "count": today_messages_count
                    }
                },
                "summary": {
                    "total_conversations": total_conversations,
                    "total_documents": total_documents,
                    "recent_documents_count": len(recent_documents)
                }
            },
            "metadata": {
                "date_range": {
                    "today_start": today_start.isoformat(),
                    "today_end": today_end.isoformat(),
                    "timezone": "UTC"
                },
                "generated_at": now_utc.isoformat()
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")
