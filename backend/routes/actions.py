from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse, StreamingResponse, FileResponse
from database import get_database
from datetime import datetime
from bson import ObjectId
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.units import inch
from reportlab.lib import colors
from typing import List, Dict
import io
import os
import re
from workflow.generate_report import enhanced_summary_app
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml.shared import OxmlElement, qn



router = APIRouter(prefix="/action", tags=["Actions"])

@router.get("/user-documents/{user_id}/{conversation_id}")
async def user_documents(user_id: str, conversation_id: str, db=Depends(get_database)):
    try:
        if not user_id:
            raise HTTPException(status_code=400, detail="User ID is required.")
        
        documents_cursor = db.uploaded_files.find({"user_id": user_id, "conversation_id": conversation_id})
        documents_list = []
        
        async for doc in documents_cursor:
            doc["_id"] = str(doc["_id"])
            
            if "upload_date" in doc:
                doc["upload_date"] = doc["upload_date"].isoformat()
            
            documents_list.append(doc)

        return JSONResponse(status_code=200, content={
            "message": "All documents retrieved successfully!", 
            "documents": documents_list,
            "count": len(documents_list),
            "status": True
        })
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")

@router.post("/clear-conversation/{conversation_id}")
async def clear_conversation(conversation_id:str, db=Depends(get_database)):
    try:
        if not conversation_id:
            raise HTTPException(status_code=400, detail="Conversation ID is required.")

        await db.messages.delete_many({"conversation_id": conversation_id})
        await db.uploaded_files.delete_many({"conversation_id": conversation_id})

        return JSONResponse(status_code=200, content={"message": "Conversation cleared successfully!", "status": True})

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")

@router.post("/export-chat/{conversation_id}")
async def export_chat(conversation_id: str, db=Depends(get_database)):
    try:
        if not conversation_id:
            raise HTTPException(status_code=400, detail="Conversation ID is required")
        
        conversation = await db.conversations.find_one({"_id": ObjectId(conversation_id)})
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
        
        messages_cursor = db.messages.find({"conversation_id": conversation_id}).sort("created_at", 1)
        messages_list = []
        
        async for message in messages_cursor:
            message["_id"] = str(message["_id"])
            if "created_at" in message:
                message["created_at"] = message["created_at"]
            messages_list.append(message)
        
        if not messages_list:
            raise HTTPException(status_code=404, detail="No messages found")
        
        buffer = io.BytesIO()
        
        pdf_buffer = create_chat_pdf(messages_list, conversation, buffer)
        
        filename = f"chat_export_{conversation_id[:8]}_{datetime.now().strftime('%Y%m%d')}.pdf"
        
        return StreamingResponse(
            io.BytesIO(pdf_buffer.getvalue()),
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        print(f"Error exporting chat: {e}")
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")
    

@router.post("/generate-report/{conversation_id}")
async def generate_conversation_report(conversation_id: str, db=Depends(get_database)):
    try:
        if not conversation_id:
            raise HTTPException(status_code=400, detail="Conversation ID is required")
        
        messages_cursor = db.messages.find({"conversation_id": conversation_id}).sort("created_at", 1)
        messages_list = []
        
        async for message in messages_cursor:
            message["_id"] = str(message["_id"])
            messages_list.append(message)
        
        if not messages_list:
            raise HTTPException(status_code=404, detail="No messages found")
        
        conversation = await db.conversations.find_one({"_id": ObjectId(conversation_id)})
        title = conversation.get("title", "Untitled Conversation") if conversation else "Untitled Conversation"
        
        
        try:
            result = enhanced_summary_app.invoke({
                "messages": messages_list,
                "conversation_id": conversation_id,
                "summary": "",
                "file_contents": []
            })
            
            summary_content = result['summary']
            file_contexts_used = len(result.get('file_contents', []))
            
        except Exception as e:
            summary_content = "Failed to generate enhanced summary. Please try again."
            file_contexts_used = 0
        
        docx_buffer = create_report_docx(title, summary_content, messages_list, file_contexts_used)
        
        filename = f"conversation_report_{conversation_id[:8]}_{datetime.now().strftime('%Y%m%d')}.docx"
        
        return StreamingResponse(
            io.BytesIO(docx_buffer.getvalue()),
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")


@router.post("/get-all-documents/{user_id}")
async def get_all_documents(user_id: str, db=Depends(get_database)):
    try:
        if not user_id:
            raise HTTPException(status_code=400, detail="User ID is required")
        
        
        conversations_cursor = db.conversations.find(
            {"user_id": ObjectId(user_id)},
            {"_id": 1, "title": 1, "created_at": 1}
        )
        
        conversations = []
        conversation_ids_str = []
        
        async for conversation in conversations_cursor:
            conv_data = {
                "conversation_id": str(conversation["_id"]),
                "title": conversation.get("title", "Untitled Conversation"),
                "created_at": conversation.get("created_at")
            }
            conversations.append(conv_data)
            conversation_ids_str.append(str(conversation["_id"]))
        
        
        if not conversations:
            return JSONResponse(status_code=200, content={
                "message": "No conversations found for this user",
                "status": True,
                "documents": []
            })
        
        uploaded_files_cursor = db.uploaded_files.find({
            "$or": [
                {"user_id": user_id},
                {"conversation_id": {"$in": conversation_ids_str}}
            ]
        }, {
            "original_filename": 1,
            "file_size": 1,
            "file_path": 1,
            "conversation_id": 1,
            "uploaded_at": 1,
            "file_id": 1,
            "user_id": 1
        })
        
        uploaded_files = []
        async for file in uploaded_files_cursor:
            file_data = {
                "file_id": file.get("file_id", str(file["_id"])),
                "filename": file.get("original_filename", "Unknown File"),
                "file_size": file.get("file_size", 0),
                "file_path": file.get("file_path", ""),
                "conversation_id": file.get("conversation_id", ""),
                "uploaded_at": file.get("uploaded_at"),
                "user_id": file.get("user_id", "")
            }
            uploaded_files.append(file_data)
        
        
        documents_by_conversation = []
        
        for conversation in conversations:
            conversation_files = [
                file for file in uploaded_files 
                if file["conversation_id"] == conversation["conversation_id"]
            ]
            
            if conversation_files: 
                total_size = sum(file.get("file_size", 0) for file in conversation_files)
                
                conversation_with_files = {
                    "conversation_id": conversation["conversation_id"],
                    "title": conversation["title"],
                    "created_at": conversation["created_at"].isoformat() if conversation["created_at"] else None,
                    "files": conversation_files,
                    "file_count": len(conversation_files),
                    "total_size": total_size
                }
                documents_by_conversation.append(conversation_with_files)
        
        documents_by_conversation.sort(
            key=lambda x: x["created_at"] if x["created_at"] else "", 
            reverse=True
        )
        
        total_files = sum(conv["file_count"] for conv in documents_by_conversation)
        total_size_all = sum(conv["total_size"] for conv in documents_by_conversation)
        
        
        return JSONResponse(status_code=200, content={
            "message": "Documents retrieved successfully",
            "status": True,
            "documents": documents_by_conversation,
            "statistics": {
                "total_conversations_with_files": len(documents_by_conversation),
                "total_files": total_files,
                "total_size": total_size_all
            }
        })
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error occurred: {str(e)}")

@router.get("/download/{file_id}")
async def download_file(file_id: str, db=Depends(get_database)):
    try:
        file_record = await db.uploaded_files.find_one({"_id": file_id})
        if not file_record:
            raise HTTPException(status_code=404, detail="File not found")
        
        file_path = file_record.get("file_path", "")
        original_filename = file_record.get("original_filename", "download")
        
        if not file_path or not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="File not found on disk")
        
        return FileResponse(
            path=file_path,
            filename=original_filename,
            media_type='application/octet-stream',
            headers={"Content-Disposition": f"attachment; filename={original_filename}"}
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")


def create_chat_pdf(messages: List[Dict], conversation: Dict, buffer: io.BytesIO) -> io.BytesIO:
    """Create a formatted PDF from chat messages"""
    
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=72,
        leftMargin=72,
        topMargin=72,
        bottomMargin=72
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        spaceAfter=30,
        textColor=colors.HexColor('#1f2937'),
        alignment=TA_CENTER
    )
    
    subtitle_style = ParagraphStyle(
        'CustomSubtitle',
        parent=styles['Normal'],
        fontSize=12,
        spaceAfter=20,
        textColor=colors.HexColor('#6b7280'),
        alignment=TA_CENTER
    )
    
    user_style = ParagraphStyle(
        'UserMessage',
        parent=styles['Normal'],
        fontSize=11,
        spaceAfter=10,
        spaceBefore=5,
        leftIndent=20,
        rightIndent=0,
        textColor=colors.HexColor('#065f46'),
        backColor=colors.HexColor('#f0fdf4')
    )
    
    bot_style = ParagraphStyle(
        'BotMessage',
        parent=styles['Normal'],
        fontSize=11,
        spaceAfter=10,
        spaceBefore=5,
        leftIndent=0,
        rightIndent=20,
        textColor=colors.HexColor('#1f2937'),
        backColor=colors.HexColor('#f8fafc')
    )
    
    timestamp_style = ParagraphStyle(
        'Timestamp',
        parent=styles['Normal'],
        fontSize=9,
        spaceAfter=5,
        textColor=colors.HexColor('#9ca3af'),
        alignment=TA_LEFT
    )
    
    file_style = ParagraphStyle(
        'FileInfo',
        parent=styles['Normal'],
        fontSize=10,
        spaceAfter=5,
        textColor=colors.HexColor('#7c3aed'),
        leftIndent=10
    )
    
    story = []
    
    title = conversation.get('title', 'Chat Conversation')
    story.append(Paragraph(f"<b>{title}</b>", title_style))
    
    export_date = datetime.now().strftime('%B %d, %Y at %I:%M %p')
    story.append(Paragraph(f"Exported on {export_date}", subtitle_style))
    story.append(Spacer(1, 20))
    
    for i, message in enumerate(messages):
        if "created_at" in message:
            timestamp = message["created_at"].strftime('%m/%d/%Y %I:%M %p')
            story.append(Paragraph(f"<i>{timestamp}</i>", timestamp_style))
        
        if message.get('has_file') and message.get('filenames'):
            file_info = f"📎 Attached files: {', '.join(message['filenames'])}"
            story.append(Paragraph(file_info, file_style))
        
        sender = message.get('sender', 'unknown')
        text = message.get('text', '')
        
        text = text.replace('<', '&lt;').replace('>', '&gt;')
        text = text.replace('\n', '<br/>')
        
        if sender == 'user':
            story.append(Paragraph(f"<b>You:</b> {text}", user_style))
        else:
            story.append(Paragraph(f"<b>AI:</b> {text}", bot_style))
        
        if i < len(messages) - 1:
            story.append(Spacer(1, 15))
    
    doc.build(story)
    
    return buffer

def format_file_size(size_bytes):
    """Convert bytes to human readable format"""
    if size_bytes == 0:
        return "0 B"
    
    size_units = ["B", "KB", "MB", "GB"]
    unit_index = 0
    size = float(size_bytes)
    
    while size >= 1024 and unit_index < len(size_units) - 1:
        size /= 1024
        unit_index += 1
    
    return f"{size:.1f} {size_units[unit_index]}"


def create_report_docx(title: str, summary_content: str, messages_list: list, file_contexts_used: int) -> io.BytesIO:
    """Create a formatted DOCX document from the report content"""
    
    doc = Document()
    
    setup_document_styles(doc)
    
    title_paragraph = doc.add_heading(title, 0)
    title_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    subtitle = doc.add_paragraph()
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle_run = subtitle.add_run(f"Conversation Report - Generated on {datetime.now().strftime('%B %d, %Y at %I:%M %p')}")
    subtitle_run.font.size = Pt(12)
    subtitle_run.font.name = 'Arial'
    
    doc.add_paragraph()
    
    doc.add_heading('📊 Report Summary', level=1)
    
    stats_paragraph = doc.add_paragraph()
    stats_paragraph.add_run(f"• Total Messages: {len(messages_list)}\n").font.size = Pt(11)
    stats_paragraph.add_run(f"• Files Analyzed: {file_contexts_used}\n").font.size = Pt(11)
    stats_paragraph.add_run(f"• Generated: {datetime.now().strftime('%m/%d/%Y %I:%M %p')}\n").font.size = Pt(11)
    
    doc.add_paragraph()
    
    doc.add_heading('📋 Detailed Analysis', level=1)
    
    add_formatted_content(doc, summary_content)
    
    if len(messages_list) <= 10: 
        doc.add_page_break()
        doc.add_heading('💬 Conversation Timeline', level=1)
        
        for i, msg in enumerate(messages_list, 1):
            sender = "👤 User" if msg.get('sender') == 'user' else "🤖 AI Assistant"
            timestamp = ""
            if msg.get('created_at'):
                try:
                    timestamp = f" - {msg['created_at'].strftime('%m/%d %I:%M %p')}"
                except:
                    pass
            
            msg_header = doc.add_paragraph()
            header_run = msg_header.add_run(f"{i}. {sender}{timestamp}")
            header_run.bold = True
            header_run.font.size = Pt(11)
            
            msg_content = doc.add_paragraph()
            msg_content.style = 'Quote'
            msg_text = msg.get('text', '')
            
            if msg.get('has_file') and msg.get('filenames'):
                msg_text += f"\n\n📎 Files: {', '.join(msg['filenames'])}"
            
            msg_content.add_run(msg_text).font.size = Pt(10)
            
            if i < len(messages_list):
                doc.add_paragraph()
    
    buffer = io.BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    
    return buffer

def setup_document_styles(doc):
    """Setup custom styles for the document"""
    styles = doc.styles
    # Create a custom quote style if it doesn't exist
    try:
        quote_style = styles['Quote']
    except KeyError:
        quote_style = styles.add_style('Quote', WD_STYLE_TYPE.PARAGRAPH)
        quote_style.paragraph_format.left_indent = Inches(0.5)
        quote_style.paragraph_format.right_indent = Inches(0.5)
        quote_style.font.italic = True

def add_formatted_content(doc, content: str):
    """Add formatted content to the document, parsing markdown-like formatting"""
    
    lines = content.split('\n')
    
    for line in lines:
        line = line.strip()
        
        if not line:
            doc.add_paragraph()
            continue
        
        if line.startswith('**') and line.endswith('**'):
            header_text = line[2:-2]
            doc.add_heading(header_text, level=2)
            
        elif line.startswith('###'):
            header_text = line[3:].strip()
            doc.add_heading(header_text, level=2)
            
        elif line.startswith('##'):
            header_text = line[2:].strip()
            doc.add_heading(header_text, level=2)
            
        elif line.startswith('#'):
            header_text = line[1:].strip()
            doc.add_heading(header_text, level=1)
            
        elif line.startswith('- ') or line.startswith('• '):
            paragraph = doc.add_paragraph(line[2:].strip(), style='List Bullet')
            
        else:
            paragraph = doc.add_paragraph()
            
            parts = re.split(r'(\*\*.*?\*\*|\[Source:.*?\])', line)
            
            for part in parts:
                if part.startswith('**') and part.endswith('**'):
                    run = paragraph.add_run(part[2:-2])
                    run.bold = True
                elif part.startswith('[Source:') and part.endswith(']'):
                    run = paragraph.add_run(part)
                    run.font.color.rgb = None 
                    run.italic = True
                else:
                    paragraph.add_run(part)
