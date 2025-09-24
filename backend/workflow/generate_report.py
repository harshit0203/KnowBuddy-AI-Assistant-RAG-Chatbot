from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langchain_openai import ChatOpenAI
from typing import List, Dict
from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, AIMessage, ToolMessage
from typing_extensions import TypedDict, Annotated
from dotenv import load_dotenv
from langchain_core.tools import tool
from langgraph.prebuilt import ToolNode
from datetime import datetime
from services.rag_flow import query_documents

load_dotenv()

llm = ChatOpenAI(model="gpt-5-mini", temperature=0.2)

class EnhancedSummaryState(TypedDict):
    messages: Annotated[List[Dict], "List of messages retrieved from the conversation"]
    summary: Annotated[str, "Generated summary of the conversation"]
    conversation_id: Annotated[str, "Conversation ID for RAG retrieval"]
    file_contents: Annotated[List[Dict], "Retrieved file contents from RAG system"]

def extract_file_context(state: EnhancedSummaryState) -> EnhancedSummaryState:
    """Extract file contents from messages and retrieve from RAG system"""
    
    raw_messages = state['messages']
    conversation_id = state['conversation_id']
    file_contents = []
    
    file_queries = []
    file_references = []
    
    for msg in raw_messages:
        if msg.get('has_file') and msg.get('filenames'):
            for filename in msg['filenames']:
                file_references.append(filename)
                query_context = f"Content from {filename} related to: {msg.get('text', '')}"
                file_queries.append(query_context)
        
        if msg.get('sender') == 'user' and msg.get('text'):
            file_queries.append(msg['text'])
    
    unique_queries = list(set(file_queries))
    unique_files = list(set(file_references))
        
    retrieved_content = []
    for query in unique_queries[:5]:
        try:
            rag_result = query_documents(query, conversation_id)
            if rag_result and rag_result.strip():
                retrieved_content.append({
                    "query": query,
                    "content": rag_result[:2000],
                    "files_referenced": unique_files
                })
        except Exception as e:
            print(f"Failed to retrieve content for query '{query}': {e}")
    
    return {
        **state,
        "file_contents": retrieved_content
    }

def generate_enhanced_summary(state: EnhancedSummaryState) -> EnhancedSummaryState:
    """Generate comprehensive summary including file contents"""
    
    raw_messages = state['messages']
    file_contents = state.get('file_contents', [])
    
    conversation_parts = []
    for i, msg in enumerate(raw_messages, 1):
        sender = msg.get('sender', 'unknown').upper()
        text = msg.get('text', '')
        timestamp = msg.get('created_at', '')
        
        time_str = ""
        if timestamp and isinstance(timestamp, datetime):
            time_str = f" ({timestamp.strftime('%H:%M')})"
        
        if msg.get('has_file') and msg.get('filenames'):
            files_str = ', '.join(msg['filenames'])
            text += f" [Uploaded files: {files_str}]"
        
        conversation_parts.append(f"{i}. {sender}{time_str}: {text}")
    
    conversation_text = "\n\n".join(conversation_parts)
    
    file_context = ""
    if file_contents:
        file_context = "\n\nFILE CONTENTS CONTEXT:\n" + "="*50 + "\n"
        for i, content_item in enumerate(file_contents, 1):
            file_context += f"\nContext {i}:\nQuery: {content_item['query']}\nContent: {content_item['content']}\n"
            if content_item.get('files_referenced'):
                file_context += f"Source Files: {', '.join(content_item['files_referenced'])}\n"
            file_context += "-" * 30 + "\n"
    
    system_prompt = """You are an expert conversation analyst with access to file contents. Create a comprehensive summary that includes both the conversation flow AND the actual content of uploaded files.

Your summary should include:

**1. CONVERSATION OVERVIEW** (2-3 sentences)
- What the conversation was about
- Main questions asked and answers provided

**2. KEY TOPICS DISCUSSED**
- Main subjects covered in the conversation
- Important questions and their answers

**3. UPLOADED FILES & CONTENT ANALYSIS**
- What files were uploaded and when
- Key information FROM INSIDE the files
- Important details, data, or insights from the file contents
- How the file contents relate to the conversation

**4. DOCUMENT INSIGHTS**
- Specific details extracted from the uploaded documents
- Key information that answers user questions
- Any important data, names, dates, or facts from the files

**5. CONCLUSIONS & KEY TAKEAWAYS**
- What was accomplished in this conversation
- Main information provided to the user
- Any follow-up actions or recommendations

IMPORTANT: Use the file contents context to provide specific details about what was INSIDE the uploaded files, not just that they were uploaded. Include proper citations like [Source: filename.pdf]."""

    try:
        full_context = conversation_text + file_context
        
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=f"CONVERSATION AND FILE CONTENTS TO SUMMARIZE:\n\n{full_context}")
        ]
        
        response = llm.invoke(messages)
        summary_text = response.content if hasattr(response, 'content') else str(response)
        
        
    except Exception as e:
        summary_text = f"Failed to generate summary: {str(e)}"
    
    return {
        **state,
        "summary": summary_text
    }

def build_enhanced_summary_graph():
    """Build the enhanced summary generation graph with RAG integration"""
    workflow = StateGraph(EnhancedSummaryState)
    
    workflow.add_node("extract_files", extract_file_context)
    workflow.add_node("generate_summary", generate_enhanced_summary)
    
    workflow.set_entry_point("extract_files")
    workflow.add_edge("extract_files", "generate_summary")
    workflow.add_edge("generate_summary", END)
    
    return workflow.compile()

enhanced_summary_app = build_enhanced_summary_graph()
