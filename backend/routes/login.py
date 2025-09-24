from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from database import get_database
from app.schemas import LoginRequest
from app.models import User
from app.auth import verify_password, create_access_token
from datetime import datetime
import json
from bson import json_util


router = APIRouter(prefix="/auth", tags=["Authentication"])

def convert_bson(doc):
    """
    Your original function with minimal enhancements
    """
    if not doc:
        return {}
    
    result = json.loads(json_util.dumps(doc))
    
    def fix_oids(obj):
        if isinstance(obj, dict):
            if '$oid' in obj:
                return obj['$oid']
            return {k: fix_oids(v) for k, v in obj.items()}
        elif isinstance(obj, list):
            return [fix_oids(item) for item in obj]
        return obj
    
    result = fix_oids(result)
    
    if isinstance(result, dict) and 'password' in result:
        del result['password']
    
    return result


@router.post("/login")
async def login(user: LoginRequest, db=Depends(get_database)):
    users_collection = db.users

    db_user = await users_collection.find_one({"email": user.email})
    if not db_user:
        return JSONResponse(status_code=400, content={"message": "Invalid credentials", "status": False})

    if not verify_password(user.password, db_user["password"]):
        return JSONResponse(status_code=400, content={"message": "Invalid credentials", "status": False})


    db_user_cleaned = convert_bson(db_user)
    
    token = create_access_token(
        {"sub": db_user_cleaned["_id"], "email": db_user_cleaned["email"]},
        remember_me=user.remember_me
    )

    return {"access_token": token, "token_type": "bearer", "status": True, "user_data": db_user_cleaned}

@router.post("/logout")
async def logout():
    """
    Provides an endpoint for the client to call upon logging out.
    The primary action (deleting the token) happens on the client-side.
    This endpoint can be used for server-side logging or future token blacklisting.
    """

    return {"message": "Logout successful", "status": True}