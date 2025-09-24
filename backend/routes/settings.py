from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from database import get_database
from datetime import datetime
from bson import ObjectId

router = APIRouter(prefix="/settings", tags=["Settings"])

@router.post("/save-changes")
async def save_changes(request: Request, db=Depends(get_database)):
    try:
        data = await request.json()
        full_name = data.get("full_name")
        user_id = data.get("user_id")

        if not full_name:
            raise HTTPException(status_code=400, detail="Name is required.")
        
        await db.users.find_one_and_update({"_id": ObjectId(user_id)}, {"$set": {"full_name": full_name}})

        return JSONResponse(status_code=200, content={"messages": "Profile updated successfully!", "status": True})
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")

@router.post("/delete-account/{user_id}")
async def delete_account(user_id: str, db=Depends(get_database)):
    try:
        if not user_id:
            raise HTTPException(status_code=400, detail="User ID is required.")
        
        
        user = await db.users.find_one({"_id": ObjectId(user_id)})

        if not user:
            raise HTTPException(status_code=404, detail="User not found.")
        
        conversations_cursor = db.conversations.find({"user_id": ObjectId(user_id)})
        conversations = []
        conversation_ids_str = [] 
        
        async for conversation in conversations_cursor:
            conversations.append(conversation)
            conversation_ids_str.append(str(conversation["_id"]))
        
        if conversation_ids_str:
            messages_delete_result = await db.messages.delete_many({
                "conversation_id": {"$in": conversation_ids_str}
            })
        else:
            print("No messages to delete")
        
        uploaded_files_delete_result = await db.uploaded_files.delete_many({
            "user_id": user_id
        })
        
        if conversations:
            conversation_ids_obj = [conv["_id"] for conv in conversations]
            await db.conversations.delete_many({
                "_id": {"$in": conversation_ids_obj}
            })
        else:
            print("No conversations to delete")
        
        reports_delete_result = await db.conversation_reports.delete_many({
            "user_id": user_id
        })
        
        user_delete_result = await db.users.delete_one({
            "_id": ObjectId(user_id)
        })
        
        if user_delete_result.deleted_count == 0:
            raise HTTPException(status_code=500, detail="Failed to delete user account.")
        
        
        deletion_summary = {
            "user_id": user_id,
            "conversations_deleted": len(conversations),
            "messages_deleted": messages_delete_result.deleted_count if conversation_ids_str else 0,
            "files_deleted": uploaded_files_delete_result.deleted_count,
            "reports_deleted": reports_delete_result.deleted_count,
            "deleted_at": datetime.utcnow()
        }
        
        
        return JSONResponse(status_code=200, content={
            "message": "Account deleted successfully. All associated data has been permanently removed.",
            "status": True,
            "deletion_summary": {
                "conversations": len(conversations),
                "messages": messages_delete_result.deleted_count if conversation_ids_str else 0,
                "files": uploaded_files_delete_result.deleted_count,
                "reports": reports_delete_result.deleted_count
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Account deletion failed: {str(e)}")
