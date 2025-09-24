from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langchain_openai import ChatOpenAI
from typing import Sequence
from langchain_core.messages import BaseMessage, HumanMessage, SystemMessage, AIMessage, ToolMessage
from typing_extensions import TypedDict, Annotated
from dotenv import load_dotenv
from langchain_community.tools import WikipediaQueryRun, DuckDuckGoSearchResults
from langchain_community.utilities import WikipediaAPIWrapper
from langchain_core.tools import tool
from langgraph.prebuilt import ToolNode
from database import get_database
from services.rag_flow import query_documents

load_dotenv()

class AgentState(TypedDict):
    conv_id: str
    messages: Annotated[Sequence[BaseMessage], add_messages]
    files: list

@tool
def wikipedia_tool(query: str) -> str:
    """Search Wikipedia for historical facts, biographical information, established concepts, and general encyclopedia knowledge. And also provide the adequate source of the data you have provided if available!"""
    try:
        wikipedia = WikipediaQueryRun(api_wrapper=WikipediaAPIWrapper())
        result = wikipedia.run(query)
        formatted_result = f"""
        **WIKIPEDIA SEARCH RESULTS:**
        Query: {query}
        Content: {result.strip()}
        Source: Wikipedia (https://en.wikipedia.org/wiki/{query.replace(' ', '_')})

        **END WIKIPEDIA RESULTS**
        """
        return formatted_result
    except Exception as e:
        return f"Error searching Wikipedia for '{query}': {str(e)}"

    
@tool
def search_tool(query: str) -> str:
    """Search the web for current information, trends, rankings, news, and up-to-date data. Also provide the source link from where you found the required output for the user's query."""
    try:
        tool = DuckDuckGoSearchResults(max_results=5, output_format="list")
        results = tool.invoke(query)
        
        if isinstance(results, list) and len(results) > 0:
            formatted_results = [f"**WEB SEARCH RESULTS:**\nQuery: {query}\n"]
            for i, item in enumerate(results[:5], 1):
                title = item.get('title', 'No title')
                snippet = item.get('snippet', item.get('body', 'No description'))
                link = item.get('link', '')
                formatted_results.append(f"""
                **Result {i}:**
                Title: {title}
                Content: {snippet}
                Source URL: {link}
                """)
            formatted_results.append("**END WEB SEARCH RESULTS**")
            return "\n".join(formatted_results)
        
        else:
            return f"No search results found for '{query}'"
    except Exception as e:
        return f"Error searching web for '{query}': {str(e)}"



tools = [wikipedia_tool, search_tool]
llm = ChatOpenAI(model="gpt-5-mini", temperature=0.1).bind_tools(tools)

def call_llm(state: AgentState) -> AgentState:
    messages = state["messages"]
    documents = state['files']
    conversation_id = state.get('conv_id', '')

    rag_context = ""
    if documents and conversation_id:
        user_query = ""
        if messages:
            last_message = messages[-1]
            if hasattr(last_message, 'content'):
                user_query = last_message.content
        
        if user_query:
            rag_context = query_documents(user_query, conversation_id)

    if not messages or not isinstance(messages[0], SystemMessage):
        system_content = """
                You are an AI assistant that Answer queries using provided document context and external tools such as Wikipedia, DuckDuckGo.

                Important rules:
                1. Use document context as primary source when available
                2. When using information tools (Wikipedia, DuckDuckGo), include clear citations as follows:
                - "The Eiffel Tower is located in Paris, France [Source: Wikipedia]"
                - "According to my search results, Python is the most popular language in 2025 [Source: TechCrunch, Source: GitHub]"
                - "And when using the information from document context cite sources: [Source: filename.pdf] for documents"
                3. If multiple sources are used, list them all in square brackets, separated by commas.
                4. If you didn't use a tool and are answering from your own knowledge, don't add a source.

                The goal is to ensure every response is accurate, properly attributed"""
        
        if rag_context:
            system_content += f"\n\nDocument Context:\n{rag_context}"
        
        system_msg = SystemMessage(content=system_content)
        
        messages = [system_msg] + list(messages)
    
    try:
        response = llm.invoke(messages)
        
        return {"messages": [response]}
        
    except Exception as e:
        error_msg = AIMessage(content=f"Sorry, I encountered an error while processing your request: {str(e)}")
        return {"messages": [error_msg]}



def should_continue(state: AgentState) -> str:
    """Route to tools if there are tool calls, otherwise end."""
    messages = state["messages"]
    last_message = messages[-1]
    
    if getattr(last_message, "tool_calls", None):
        return "tools"
    return END


graph = StateGraph(AgentState)
graph.add_node("llm", call_llm)
graph.add_node("tools", ToolNode(tools))
graph.set_entry_point("llm")
graph.add_conditional_edges(
    "llm",
    should_continue,
    {"tools": "tools", END: END}
)
graph.add_edge("tools", "llm")
graph.set_finish_point("llm")

app = graph.compile()

async def get_conversation_history(conv_id: str, db):
    """Get conversation history from database."""
    try:
        messages_cursor = db.messages.find({"conversation_id": conv_id}).sort("_id", 1)
        messages = await messages_cursor.to_list(length=None)          
        history = []
        for msg in messages:
            if msg["sender"] == "user":
                history.append(HumanMessage(content=msg["text"]))
            elif msg["sender"] == "bot":
                history.append(AIMessage(content=msg["text"]))
        
        return history
    except Exception as e:
        print(f"Error getting conversation history: {e}")
        return []


async def build_compiled_graph(conv_id: str, text: str, document:list):
    """Build and invoke the compiled graph with proper state management."""
    try:
        db = get_database()
        
        existing_messages = await get_conversation_history(conv_id, db)
        
        new_user_message = HumanMessage(content=text)
        
        all_messages = existing_messages + [new_user_message]
        
        state = {
            "conv_id": conv_id,
            "messages": all_messages,
            "files": document
        }
                
        final_state = app.invoke(state)
        
        final_message = final_state["messages"][-1]
        
        if hasattr(final_message, 'content'):
            response_content = final_message.content
        else:
            response_content = str(final_message)
                
        return {
            "message": "Response retrieved successfully!",
            "content": response_content
        }
        
    except Exception as e:
        print(f"Error in build_compiled_graph: {e}")
        return {
            "message": "Error occurred while processing request",
            "content": f"Sorry, I encountered an error: {str(e)}"
        }

    