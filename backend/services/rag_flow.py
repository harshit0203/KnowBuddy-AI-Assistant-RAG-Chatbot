from llama_index.core import VectorStoreIndex, Document, Settings
from llama_index.vector_stores.qdrant import QdrantVectorStore
from llama_index.embeddings.huggingface import HuggingFaceEmbedding
from llama_index.llms.openai import OpenAI
from qdrant_client import QdrantClient
import os
from typing import List, Dict, Any
import PyPDF2
from docx import Document
import pandas as pd
from llama_index.core import StorageContext
from llama_index.core.schema import Document as LlamaDocument
from dotenv import load_dotenv

load_dotenv()

def setup_llamaindex():
    """Setup LlamaIndex global settings"""
    Settings.embed_model = HuggingFaceEmbedding(model_name="sentence-transformers/all-MiniLM-L6-v2")
    Settings.llm = OpenAI(model="gpt-5-mini")
    Settings.chunk_size = 1000
    Settings.chunk_overlap = 200

qdrant_client = None
conversation_indexes = {}

def get_qdrant_client():
    """Get or create Qdrant client"""
    global qdrant_client
    if qdrant_client is None:
        qdrant_client = QdrantClient(":memory:")
    return qdrant_client

def extract_text_from_file(file_path: str) -> str:
    """Extract text from file"""
    try:
        file_extension = os.path.splitext(file_path)[1].lower()
        
        if file_extension == '.txt':
            with open(file_path, 'r', encoding='utf-8') as f:
                return f.read()
        elif file_extension == '.pdf':
            text = ""
            with open(file_path, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    text += page.extract_text() + "\n"
            return text
        elif file_extension in ['.doc', '.docx']:
            doc = Document(file_path)
            return '\n'.join([p.text for p in doc.paragraphs])
        elif file_extension == '.csv':
            df = pd.read_csv(file_path)
            return df.to_string()
        else:
            return f"Content from {os.path.basename(file_path)}"
            
    except Exception as e:
        return f"Could not extract text from {os.path.basename(file_path)}"

def get_or_create_index(conversation_id: str):
    """Get existing index or create new one"""
    global conversation_indexes
    
    if conversation_id not in conversation_indexes:
        client = get_qdrant_client()
        vector_store = QdrantVectorStore(
            client=client,
            collection_name=f"conv_{conversation_id[:8]}"
        )
        
        storage_context = StorageContext.from_defaults(vector_store=vector_store)
        conversation_indexes[conversation_id] = VectorStoreIndex([], storage_context=storage_context)
        
        print(f"Created new index for conversation: {conversation_id[:8]}")
    
    return conversation_indexes[conversation_id]

async def process_documents(documents: List[Dict], conversation_id: str, db) -> bool:
    """Process documents and add to index"""
    try:
        index = get_or_create_index(conversation_id)
        
        for doc_info in documents:
            file_id = doc_info['file_id']
            filename = doc_info['filename']
            
            file_doc = await db.uploaded_files.find_one({"_id": file_id})
            if not file_doc or not file_doc.get("file_path"):
                print(f"File not found: {filename}")
                continue
            
            file_path = file_doc["file_path"]
            
            text = extract_text_from_file(file_path)
            if not text.strip():
                print(f"No text extracted from: {filename}")
                continue
            
            
            try:
                doc = LlamaDocument(text=text)
                
                index.insert(doc)
                
            except Exception as doc_error:
                print(f"Error creating document for {filename}: {doc_error}")
                continue
        
        return True
        
    except Exception as e:
        print(f"Error processing documents: {e}")
        return False


def query_documents(query: str, conversation_id: str) -> str:
    """Query documents and get response"""
    try:
        global conversation_indexes
        
        if conversation_id not in conversation_indexes:
            return ""
        
        index = conversation_indexes[conversation_id]
        
        query_engine = index.as_query_engine(
            similarity_top_k=3,
            response_mode="compact"
        )
        
        response = query_engine.query(query)
        context = str(response)
        
        if hasattr(response, 'source_nodes'):
            sources = []
            for node in response.source_nodes:
                if 'filename' in node.metadata:
                    sources.append(node.metadata['filename'])
            
            if sources:
                unique_sources = list(set(sources))
                source_text = ", ".join(unique_sources)
                context += f"\n\n[Sources: {source_text}]"
        
        return context
        
    except Exception as e:
        print(f"Error querying documents: {e}")
        return ""

setup_llamaindex()
