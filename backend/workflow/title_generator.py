from typing_extensions import TypedDict
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph
import re
from dotenv import load_dotenv

load_dotenv()

class AgentState(TypedDict):
    title: str
    text: str

llm = ChatOpenAI(model="gpt-5-mini", temperature='0.6')

def call_llm(state: AgentState) -> AgentState:
    """Generate a clear, meaningful title for the given text."""
    
    system_message = SystemMessage(content=(
        "Generate a clear and meaningful title for the given text. "
        "The title must strictly follow these rules:\n"
        "1. Title should directly reflect the main idea of the text.\n"
        "2. Length must be at least 3-4 words and at most 10-11 words.\n"
        "3. Do not use punctuation marks of any kind.\n"
        "4. Do not use or start with question words like What, How, When, Why, etc.\n"
        "5. Output only the title and nothing else.\n\n"
        "Examples:\n"
        "- Input: 'Can you tell me about global warming?' → Output: 'Global Warming Information'\n"
        "- Input: 'How do I learn Python programming?' → Output: 'Python Programming Learning'\n"
        "- Input: 'What are some pasta recipes?' → Output: 'Pasta Recipe Collection'"
    ))
    
    user_message = HumanMessage(content=state['text'])
    
    try:
        response = llm.invoke([system_message, user_message])
        
        generated_title = ""
        if hasattr(response, 'content') and response.content:
            generated_title = response.content.strip()
            
            generated_title = re.sub(r'^["\'`\s]*|["\'`\s]*$', '', generated_title)
            generated_title = re.sub(r'[^\w\s]', '', generated_title) 
            generated_title = re.sub(r'\s+', ' ', generated_title).strip()
            
            if generated_title:
                generated_title = ' '.join(word.capitalize() for word in generated_title.split())
        
        if not generated_title or len(generated_title.split()) < 3:
            words = state['text'].lower().split()
            meaningful_words = []
            skip_words = {'can', 'you', 'could', 'would', 'please', 'tell', 'me', 'about', 'the', 'a', 'an', 'how', 'what', 'do', 'does', 'is', 'are', 'when', 'where', 'why'}
            
            for word in words:
                word_clean = re.sub(r'[^\w]', '', word)
                if word_clean and word_clean not in skip_words and len(word_clean) > 2:
                    meaningful_words.append(word_clean.capitalize())
                    if len(meaningful_words) >= 4:  # Limit to 4 words
                        break
            
            if meaningful_words:
                generated_title = ' '.join(meaningful_words)
            else:
                generated_title = "New Conversation"
        
        
        return {"title": generated_title, "text": state['text']}
        
    except Exception as e:
        emergency_title = ' '.join(state['text'].split()[:3]).title()
        return {"title": emergency_title or "New Chat", "text": state['text']}


graph = StateGraph(AgentState)
graph.add_node("llm", call_llm)
graph.set_entry_point("llm")
graph.set_finish_point("llm")

app = graph.compile()

async def generate_title(input_text: str) -> str:
    """Generate title using the LangGraph agent."""
    try:
        result = app.invoke({"text": input_text, "title": ""})
        
        if isinstance(result, dict) and 'title' in result:
            return result['title']
        else:
            return "New Conversation"
            
    except Exception as e:
        words = input_text.split()[:3]
        return ' '.join(word.capitalize() for word in words) or "New Chat"
