# KnowBuddy: Intelligent RAG Chatbot for Your Website

<div align="center">

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-14.x-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110-teal?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Qdrant](https://img.shields.io/badge/Qdrant-red?logo=qdrant)](https://qdrant.tech/)
[![LlamaIndex](https://img.shields.io/badge/LlamaIndex-purple?logo=llama)](https://www.llamaindex.ai/)

**An intelligent RAG chatbot that automatically learns your website's content to provide smart, contextual answers.**

</div>

---

**KnowBuddy** is a sophisticated, full-stack RAG (Retrieval-Augmented Generation) chatbot designed for educational platforms, documentation sites, and knowledge-intensive websites. It automatically scrapes, processes, and indexes web content, creating a powerful, domain-aware assistant that can answer user questions with high accuracy and context.

Say goodbye to generic chatbots and hello to a buddy that truly knows your content.

<br/>

<p align="center">
  <img src="https://your-image-host.com/knowbuddy_chat.png" alt="KnowBuddy Chat Interface" width="800"/>
</p>

## ✨ Key Features

-   **Automated Content Scraping**: Simply provide a website URL, and KnowBuddy automatically crawls and ingests the content.
-   **Intelligent RAG Pipeline**: Utilizes **LlamaIndex** to build a robust retrieval and generation pipeline, ensuring that answers are grounded in your specific documents.
-   **High-Performance Vector Search**: Powered by **Qdrant**, a state-of-the-art vector database, for lightning-fast and highly relevant document retrieval.
-   **Advanced Language Understanding**: Leverages the power of **GPT-5-mini** to understand user queries and generate human-like, contextual responses.
-   **Source Attribution**: Each answer is accompanied by references to the source documents, allowing users to verify information and delve deeper.
-   **Modern, Real-time Interface**: A clean and intuitive chat UI built with Next.js provides a seamless user experience.
-   **Secure & Scalable**: Built on a FastAPI backend with JWT authentication, ensuring the system is both secure and ready to scale.

## 🚀 Tech Stack

KnowBuddy combines the best of modern web development and AI engineering to deliver a state-of-the-art chatbot experience.

### Frontend
-   **Framework**: [Next.js](https://nextjs.org/)
-   **Styling**: [Tailwind CSS](https://tailwindcss.com/)
-   **Icons**: [Lucide React](https://lucide.dev/)

### Backend
-   **Framework**: [FastAPI (Python)](https://fastapi.tiangolo.com/)
-   **Authentication**: [JWT (JSON Web Tokens)](https://jwt.io/)
-   **Database**: [MongoDB](https://www.mongodb.com/) (for user data and chat history)

### AI & Data Pipeline
-   **RAG Framework**: [LlamaIndex](https://www.llamaindex.ai/) for data indexing and retrieval.
-   **Vector Database**: [Qdrant](https://qdrant.tech/) for efficient vector similarity search.
-   **LLM**: **GPT-5-mini** for powerful natural language generation.
-   **Core AI Logic**: [LangChain](https://www.langchain.com/) for orchestrating complex AI workflows.

## 🛠️ Getting Started

Follow these steps to set up and run KnowBuddy on your local machine.

### Prerequisites

-   Node.js (v18 or later)
-   Python (v3.10 or later)
-   MongoDB instance
-   API key for OpenAI (GPT-5-mini)

### 1. Clone the Repository

git clone https://github.com/harshit0203/knowbuddy.git

cd knowbuddy

### 2. Backend Setup

Navigate to the backend directory, set up your environment, and install dependencies.

cd backend
python -m venv venv
source venv/bin/activate # On Windows, use venv\Scripts\activate

pip install -r requirements.txt


Create a `.env` file and populate it with your configuration:

MONGO_URI="your-mongodb-connection-string"
JWT_SECRET="your-jwt-secret-key"
OPENAI_API_KEY="your-openai-api-key"
JWT_ALGORITHM="your-jwt-algorithm"
ACCESS_TOKEN_EXPIRE_MINUTES="your-expiry-minutes" (prefer 30)


Run the FastAPI server:

uvicorn app.main:app --reload

The backend will be running at `http://localhost:8000`.


### 3. Frontend Setup

In a new terminal, go to the frontend directory and set it up.

cd ../frontend
npm install


Create a `.env.local` file:

NEXT_PUBLIC_API_URL="http://localhost:8000"


Run the Next.js development server:

npm run dev

Your KnowBuddy application is now live at `http://localhost:3000`.

## 🤝 Contributing

Contributions make the open-source world go round. Any and all contributions to this project are welcome and appreciated.

If you'd like to contribute, please fork the repository and create a pull request. You can also open an issue with any bugs you find or features you'd like to see.

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/NewAwesomeFeature`)
3.  Commit your Changes (`git commit -m 'Add some NewAwesomeFeature'`)
4.  Push to the Branch (`git push origin feature/NewAwesomeFeature`)
5.  Open a Pull Request

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for more details.

---
<div align="center">
  Built with passion by Harshit Sharma
</div>


