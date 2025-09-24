"use client";
import React, { useEffect, useState, useRef } from "react";
import Chip from "@mui/material/Chip";
import {
  ChatRounded,
  FolderOpenRounded,
  SettingsRounded,
  PersonRounded,
  SearchRounded,
  ContentCopyRounded,
  PushPinRounded,
  DescriptionRounded,
  SecurityRounded,
  PlayArrowRounded,
  CloudDownloadRounded,
  AttachFileRounded,
  DashboardRounded,
  LogoutRounded,
  ChevronRightRounded,
  MenuOpenRounded,
  MenuRounded,
  PictureAsPdf as PictureAsPdfIcon,
  Description as DescriptionIcon,
  Article as ArticleIcon,
  TableChart as TableChartIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import { Tooltip } from "@mui/material";
import { API_BASE_URL, apiService } from "@/app/api_service";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Bot,
  MessageCircle,
  FileText,
  Sparkles,
  Plus,
  Pin,
  PinOff,
  Trash2,
  X,
  FolderOpen,
  ChevronRight,
  Download,
  Eye,
  User,
} from "lucide-react";
import DeleteConfirmationModal from "@/components/DeleteConfirmationModal";
import { useRouter } from "next/navigation";
import Loader from "@/app/components/Loader";
import { clearUser } from "@/app/slices/userSlice";
import Link from "next/link";

export default function Page() {
  const fileInputRef = useRef();
  const router = useRouter();
  const dispatch = useDispatch();
  const messagesEndRef = useRef(null);
  const user = useSelector((state) => state?.user?.user);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messageInput, setMessageInput] = useState("");
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState("");
  const [messages, setMessages] = useState([]);
  const [typingAnimation, setTypingAnimation] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [knowledgeSources, setKnowledgeSources] = useState([]);
  const [isKnowledgeSourcesOpen, setIsKnowledgeSourcesOpen] = useState(true);
  const [isQuickActionsOpen, setIsQuickActionsOpen] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [isDocumentsModalOpen, setIsDocumentsModalOpen] = useState(false);
  const [documentsByConversation, setDocumentsByConversation] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [openAccordions, setOpenAccordions] = useState(new Set());

  useEffect(() => {
    getConversations(true);
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, typingAnimation]);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    if (!event.target.files) return;
    const newFiles = Array.from(event.target.files);

    if (selectedFiles.length + newFiles.length > 2) {
      toast.info(
        `You can only select up to 2 files. Currently selected: ${selectedFiles.length}`
      );
      return;
    }

    const processedFiles = newFiles.map((file) => ({
      id: Date.now() + Math.random(),
      name: file.name,
      type: file.type,
      size: (file.size / 1024 / 1024).toFixed(2),
      file: file,
    }));

    setSelectedFiles((prev) => [...prev, ...processedFiles]);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (fileId) => {
    setSelectedFiles((prev) => prev.filter((file) => file.id !== fileId));
  };

  const clearAllFiles = () => {
    setSelectedFiles([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const pinUnpinFunc = async (e, convo_id, type) => {
    e.stopPropagation();

    const response = await apiService.post(
      `/conversation/pin-unpin-conversation/${convo_id}`,
      { is_pinned: type === "pin" ? true : false }
    );
    if (response.status) {
      getConversations(false);
    }
  };

  const handleDeleteClick = (e, conversationId, conversationTitle) => {
    setConversationToDelete({ id: conversationId, title: conversationTitle });
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!conversationToDelete) return;

    const conversationIdToDelete = conversationToDelete.id;
    const isSelectedConversation =
      selectedConversation === conversationIdToDelete;

    setIsDeleting(true);
    try {
      const response = await apiService.post(
        `/conversation/delete-conversation/${conversationIdToDelete}`,
        { user_id: user._id }
      );

      if (response.status) {
        setMessageInput("");
        getDocuments(conversationIdToDelete);
        toast.success(response.message);
        const updatedConversations = conversations.filter(
          (conv) => conv._id !== conversationIdToDelete
        );
        setConversations(updatedConversations);

        if (isSelectedConversation) {
          if (updatedConversations.length > 0) {
            const nextConversation = updatedConversations[0];
            setSelectedConversation(nextConversation._id);

            await getMessages(nextConversation._id);
          } else {
            setSelectedConversation(null);
            setMessages([]);
          }
        }

        setDeleteModalOpen(false);
        setConversationToDelete(null);
      }
    } catch (error) {
      toast.error(error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    if (isDeleting) return;
    setDeleteModalOpen(false);
    setConversationToDelete(null);
  };

  const getAIMessage = async (conversation_id, text, files) => {
    setTypingAnimation(true);
    const payload = {
      conversation_id,
      text,
      uploaded_files: files,
    };
    const response = await apiService.post(
      "/conversation/get-ai-message",
      payload
    );

    if (response.status) {
      setTypingAnimation(false);
      getMessages(selectedConversation);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("authToken");
      document.cookie = "authToken=; Max-Age=0; path=/; SameSite=Strict";
      dispatch(clearUser());
    } finally {
      setUserMenuOpen(false);
      window.location.reload();
    }
  };

  const getDocuments = async (conv_id) => {
    const user_id = user?._id;
    const response = await apiService.get(
      `/action/user-documents/${user_id}/${conv_id}`
    );
    if (response.status) {
      setKnowledgeSources(response.documents);
    }
  };

  const addMessage = async (event) => {
    event.preventDefault();

    if (!messageInput.trim()) {
      return;
    }

    if (!selectedConversation) {
      return;
    }

    try {
      const hasFile = selectedFiles.length > 0;

      let response;
      const formData = new FormData();

      formData.append("conversation_id", selectedConversation);
      formData.append("sender", "user");
      formData.append("text", messageInput);
      formData.append("status", "uploaded");
      formData.append("user_id", user?._id);

      if (hasFile) {
        const filesToSend = selectedFiles.slice(0, 2);

        filesToSend.forEach((fileObj) => {
          formData.append("files", fileObj.file);
        });
      } else {
        const emptyFile = new File([""], "", { type: "text/plain" });
        formData.append("files", emptyFile);
      }

      response = await fetch(`${API_BASE_URL}/conversation/add-message`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`
        );
      }

      const result = await response.json();

      let uploadedFileInfo = [];
      if (result.uploaded_files && result.uploaded_files.length > 0) {
        uploadedFileInfo = result.uploaded_files.map((file) => ({
          filename: file.filename,
          file_id: file.file_id,
          file_size: file.file_size,
        }));
      }
      getDocuments(selectedConversation);
      setMessageInput("");
      setSelectedFiles([]);

      await getMessages(selectedConversation);
      await getAIMessage(selectedConversation, messageInput, uploadedFileInfo);
    } catch (error) {
      toast.error(`Failed to send message: ${error.message}`);
    } finally {
    }
  };

  const getMessages = async (conv_id) => {
    setSelectedConversation(conv_id);
    const response = await apiService.post(
      `/conversation/get-messages/${conv_id}`
    );
    if (response.status) {
      setMessages(response.messages);
      getDocuments(conv_id);

      if (response.messages.length == 1) {
        getConversations(false);
      }
    }
  };

  const getConversations = async (loader) => {
    setLoading(loader);
    const response = await apiService.get(
      `/conversation/get-all-conversations/${user?._id}`
    );
    if (response.status) {
      const conversationsRes = response.conversations;

      if (conversationToDelete?.id == selectedConversation) {
        setSelectedConversation("");
      }

      if (!selectedConversation) {
        const sortedConvo = conversationsRes.sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );
        setConversations(sortedConvo);
        setSelectedConversation(sortedConvo[0]?._id);

        if (sortedConvo[0]?._id) {
          getMessages(sortedConvo[0]._id);
        }
        setLoading(false);
        getDocuments(sortedConvo[0]?._id);
      } else {
        const sortPinned = conversationsRes.sort((a, b) => {
          if (a.isPinned && !b.isPinned) return -1;
          if (!a.isPinned && b.isPinned) return 1;
        });
        setConversations(sortPinned);

        getDocuments(selectedConversation);
        getMessages(selectedConversation);
        setLoading(false);
      }
    }
  };

  const createNewConversation = async () => {
    const response = await apiService.post("/conversation/new-conversation", {
      user_id: user?._id,
      title: "Untitled",
    });
    if (response.status) {
      toast.success("New conversation created!");
      getConversations(true);
    }
  };

  function formatDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();

    const isToday = date.toDateString() === today.toDateString();

    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) return "Today";
    if (isYesterday) return "Yesterday";

    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function formatToKBOrMB(bytes) {
    if (bytes >= 1048576) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    } else {
      return `${(bytes / 1024).toFixed(2)} KB`;
    }
  }

  const clearConversation = async (e) => {
    e.preventDefault();
    const response = await apiService.post(
      `/action/clear-conversation/${selectedConversation}`
    );

    if (response.status) {
      toast.success("Conversation cleared successfully!");
      getMessages(selectedConversation);
      getDocuments(selectedConversation);
    }
  };

  async function exportChat(e) {
    e.preventDefault();

    if (!selectedConversation) {
      toast.error("No conversation selected");
      return;
    }

    try {
      setIsExporting(true);

      const response = await fetch(
        `${API_BASE_URL}/action/export-chat/${selectedConversation}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        throw new Error(`Export failed: ${response.statusText}`);
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;

      const timestamp = new Date().toISOString().split("T")[0];
      link.download = `chat_export_${selectedConversation.slice(
        0,
        8
      )}_${timestamp}.pdf`;

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Chat exported successfully!");
    } catch (error) {
      console.error("Export error:", error);
      toast.error(`Export failed: ${error.message}`);
    } finally {
      setIsExporting(false);
    }
  }

  async function generateReport(e) {
    e.preventDefault();

    if (!selectedConversation) {
      toast.error("No conversation selected");
      return;
    }

    try {
      setIsGeneratingReport(true);

      const response = await fetch(
        `${API_BASE_URL}/action/generate-report/${selectedConversation}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            // Add auth headers if needed
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Report generation failed: ${response.status} ${response.statusText}`
        );
      }

      const blob = await response.blob();

      if (!blob.type.includes("officedocument.wordprocessingml.document")) {
        console.warn("Unexpected file type:", blob.type);
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;

      const timestamp = new Date().toISOString().split("T")[0];
      link.download = `Report_${selectedConversation.slice(
        0,
        8
      )}_${timestamp}.docx`;

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Report generated and downloaded successfully!");
    } catch (error) {
      toast.error(`Failed to generate report: ${error.message}`);
    } finally {
      setIsGeneratingReport(false);
    }
  }

  const fetchAllDocuments = async () => {
    try {
      setLoadingDocuments(true);

      const response = await apiService.post(
        `/action/get-all-documents/${user._id}`
      );

      if (response.status) {
        setDocumentsByConversation(response.documents || []);
      }
    } catch (error) {
      toast.error("Failed to load documents");
    } finally {
      setLoadingDocuments(false);
    }
  };

  const toggleAccordion = (conversationId) => {
    const newOpenAccordions = new Set(openAccordions);
    if (newOpenAccordions.has(conversationId)) {
      newOpenAccordions.delete(conversationId);
    } else {
      newOpenAccordions.add(conversationId);
    }
    setOpenAccordions(newOpenAccordions);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const getFileIcon = (filename) => {
    const extension = filename?.split(".").pop()?.toLowerCase();
    switch (extension) {
      case "pdf":
        return "📄";
      case "doc":
      case "docx":
        return "📝";
      case "xls":
      case "xlsx":
        return "📊";
      case "ppt":
      case "pptx":
        return "📋";
      case "txt":
        return "📄";
      case "csv":
        return "📈";
      default:
        return "📎";
    }
  };

  const downloadFile = async (file) => {
    try {
      const loadingToast = toast.loading(`Downloading ${file.filename}...`);

      const response = await fetch(
        `${API_BASE_URL}/action/download/${file.file_id}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${user.token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Download failed");
      }

      const blob = await response.blob();

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.dismiss(loadingToast);
      toast.success("File downloaded successfully!");
    } catch (error) {
      toast.error("Download failed");
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#0b1220] text-slate-200 antialiased selection:bg-teal-500/20 selection:text-teal-200">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />
      </div>

      <header className="flex items-center gap-6 border-b border-slate-800/80 px-6 py-4 relative z-50">
        {" "}
        <div className="flex items-center gap-4 text-slate-100">
          {/* <img
            src="/knowbuddy_logo.png"
            alt="Knowbuddy logo"
            className="h-10 w-10 shrink-0 object-contain"
          /> */}
          <div className="flex flex-col">
            <span className="text-lg font-bold bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent tracking-[0.2em] leading-none">
              KNOWBUDDY
            </span>
            <span className="text-xs text-emerald-400/60 tracking-[0.3em] font-light uppercase -mt-0.5">
              AI Assistant
            </span>
          </div>
        </div>
        <div className="ml-auto flex items-center relative z-50">
          {" "}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="cursor-pointer flex h-10 w-10 items-center justify-center rounded-full border border-slate-800 bg-slate-900/70 text-slate-300 shadow-inner shadow-black/40 transition-all duration-200 hover:bg-slate-800/70 hover:border-slate-700 z-50"
            >
              <PersonRounded />
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="cursor-pointer fixed inset-0 z-40 bg-black/20 backdrop-blur-sm md:hidden"
                  onClick={() => setUserMenuOpen(false)}
                  style={{ left: "100px" }}
                />

                <div className="absolute right-0 top-12 z-[100] w-56 rounded-2xl border border-slate-700/50 bg-slate-900/95 backdrop-blur-xl shadow-2xl shadow-black/50 ring-1 ring-slate-800/50">
                  {" "}
                  <div className="border-b border-slate-800/50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-400/20 ring-2 ring-emerald-400/30">
                        <PersonRounded className="h-5 w-5 text-emerald-300" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-100">
                          {user?.full_name}
                        </p>
                        <p className="text-xs text-slate-400">{user?.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        router.push("/dashboard");
                        setUserMenuOpen(false);
                      }}
                      className="cursor-pointer flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all duration-200 hover:bg-gradient-to-r hover:from-emerald-500/10 hover:to-teal-500/10 hover:shadow-lg group"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/50 group-hover:bg-emerald-500/20 transition-colors">
                        <DashboardRounded className="h-4 w-4 text-slate-400 group-hover:text-emerald-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-200 group-hover:text-slate-100">
                          Dashboard
                        </p>
                        <p className="text-xs text-slate-500 group-hover:text-slate-400">
                          Manage your account
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        handleLogout();
                      }}
                      className="cursor-pointer flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all duration-200 hover:bg-gradient-to-r hover:from-red-500/10 hover:to-red-600/10 hover:shadow-lg group"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/50 group-hover:bg-red-500/20 transition-colors">
                        <LogoutRounded className="h-4 w-4 text-slate-400 group-hover:text-red-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-200 group-hover:text-slate-100">
                          Sign Out
                        </p>
                        <p className="text-xs text-slate-500 group-hover:text-slate-400">
                          End your session
                        </p>
                      </div>
                    </button>
                  </div>
                  <div className="border-t border-slate-800/50 p-3">
                    <p className="text-center text-xs text-slate-500">
                      KnowBuddy AI v1.0
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {!sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="cursor-pointer fixed left-4 top-24 z-20 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-3 py-2 text-xs font-semibold text-slate-900 shadow-[0_18px_36px_-18px_rgba(20,184,166,0.9)] ring-1 ring-emerald-300/50"
          aria-label="Open sidebar"
        >
          <MenuRounded className="h-5 w-5" />
        </button>
      )}

      <div
        className="grid gap-5 px-6 py-5 transition-[grid-template-columns] duration-300 ease-out [grid-template-columns:var(--cols)]"
        style={{
          ["--cols"]: sidebarOpen
            ? "80px 280px minmax(0,1fr) 320px"
            : "80px 0px minmax(0,1fr) 320px",
        }}
      >
        <aside
          className={`rounded-2xl border border-slate-800 bg-slate-900/40 p-3 z-10 transition-all duration-300 ease-out ${
            sidebarOpen
              ? "opacity-100 scale-100"
              : "opacity-0 scale-95 pointer-events-none"
          }`}
          aria-hidden={!sidebarOpen}
        >
          <nav className="flex flex-col items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/20 to-teal-400/20 p-[1px] z-20">
              <Tooltip title="Chat" placement="right">
                <button className="flex h-full w-full items-center justify-center rounded-xl bg-slate-900/70 hover:bg-slate-800 transition-colors cursor-pointer z-30">
                  <ChatRounded className="text-teal-300" />
                </button>
              </Tooltip>
            </div>

            <Tooltip title="Documents" placement="right">
              <button
                onClick={() => {
                  setIsDocumentsModalOpen(true);
                  fetchAllDocuments();
                }}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 transition-colors cursor-pointer z-30"
              >
                <FolderOpenRounded className="text-slate-400 hover:text-slate-300" />
              </button>
            </Tooltip>

            <Tooltip title="Settings" placement="right">
              <Link
                href="/settings"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 hover:bg-slate-800 transition-colors cursor-pointer z-30"
              >
                <SettingsRounded className="text-slate-400 hover:text-slate-300" />
              </Link>
            </Tooltip>
          </nav>
        </aside>

        <section
          className={`relative rounded-2xl border border-slate-800 bg-slate-900/40 z-5 transition-all duration-300 ease-out ${
            sidebarOpen ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
          style={{
            height: "calc(100vh - 140px)",
            minHeight: "400px",
            maxHeight: "800px",
          }}
          aria-hidden={!sidebarOpen}
        >
          <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-sm rounded-t-2xl border-b border-slate-800/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-wide text-slate-300">
                History
              </h3>
              <div className="flex items-center gap-2">
                {conversations && conversations.length > 0 && (
                  <button
                    onClick={createNewConversation}
                    className="cursor-pointer rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-[0_10px_20px_-10px_rgba(20,184,166,0.8)] hover:shadow-[0_15px_25px_-10px_rgba(20,184,166,0.9)] transition-all duration-200 z-20"
                  >
                    New Chat
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="cursor-pointer ml-1 inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-slate-950/60 px-2 py-1 text-xs text-teal-200 hover:bg-slate-950/80 transition-colors z-20"
                  aria-label="Collapse sidebar"
                >
                  <MenuOpenRounded className="h-4 w-4 text-teal-300" />
                  Collapse
                </button>
              </div>
            </div>
          </div>

          <div
            className="overflow-y-auto px-4 pb-4 history-scrollbar"
            style={{ height: "calc(100% - 80px)" }}
          >
            {conversations && conversations.length > 0 && (
              <ul className="space-y-3 pt-2">
                {conversations?.map((item, index) => {
                  const isSelected = selectedConversation === item?._id;
                  const isPinned = item?.isPinned === true;

                  const getContainerStyles = () => {
                    if (isSelected && isPinned) {
                      return "bg-gradient-to-r from-emerald-400/20 to-teal-400/20 border-2 border-emerald-400/60 shadow-xl shadow-emerald-500/20";
                    } else if (isSelected) {
                      return "bg-gradient-to-r from-emerald-500/15 to-teal-500/15 border-2 border-emerald-400/50 shadow-lg shadow-emerald-500/10";
                    } else if (isPinned) {
                      return "bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border-2 border-emerald-500/40 shadow-md shadow-emerald-500/5";
                    } else {
                      return "border border-slate-800 hover:border-slate-700";
                    }
                  };

                  const getInnerStyles = () => {
                    if (isSelected && isPinned) {
                      return "border border-emerald-300/40 bg-gradient-to-r from-emerald-800/60 to-teal-800/60 shadow-inner shadow-emerald-400/20";
                    } else if (isSelected) {
                      return "border border-emerald-400/30 bg-gradient-to-r from-slate-800/80 to-slate-700/80 shadow-inner shadow-emerald-400/10";
                    } else if (isPinned) {
                      return "border border-emerald-500/30 bg-gradient-to-r from-emerald-950/70 to-teal-950/70 shadow-inner shadow-emerald-500/10";
                    } else {
                      return "border border-slate-800 bg-slate-900/60";
                    }
                  };

                  const getTitleStyles = () => {
                    if (isSelected && isPinned) {
                      return "text-emerald-100 font-bold";
                    } else if (isSelected) {
                      return "text-slate-100 font-semibold";
                    } else if (isPinned) {
                      return "text-emerald-200 font-semibold";
                    } else {
                      return "text-slate-200 font-medium";
                    }
                  };

                  const getDateStyles = () => {
                    if (isSelected && isPinned) {
                      return "text-emerald-200/80 font-medium";
                    } else if (isSelected) {
                      return "text-slate-300 font-medium";
                    } else if (isPinned) {
                      return "text-emerald-300/80 font-medium";
                    } else {
                      return "text-slate-500";
                    }
                  };

                  const getIconStyles = () => {
                    if (isSelected && isPinned) {
                      return "text-emerald-200";
                    } else if (isSelected) {
                      return "text-emerald-300";
                    } else if (isPinned) {
                      return "text-emerald-400";
                    } else {
                      return "text-slate-300";
                    }
                  };

                  return (
                    <li
                      key={item?._id}
                      className={`group cursor-pointer rounded-xl transition-all duration-300 ${getContainerStyles()}`}
                    >
                      <div
                        className={`flex items-center justify-between rounded-[0.70rem] px-3 py-3 transition-all duration-300 ${getInnerStyles()}`}
                      >
                        <div
                          className="flex items-center gap-3 min-w-0 flex-1"
                          onClick={() => getMessages(item?._id)}
                        >
                          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/70 flex-shrink-0">
                            <DescriptionRounded
                              className={`h-5 w-5 ${getIconStyles()}`}
                            />

                            {isPinned && (
                              <div
                                className={`absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full ring-2 ${
                                  isSelected
                                    ? "bg-emerald-400 ring-emerald-200/50"
                                    : "bg-emerald-500 ring-emerald-300/50"
                                }`}
                              >
                                <Pin
                                  className="h-2.5 w-2.5 text-white"
                                  strokeWidth={3}
                                />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 overflow-hidden">
                            <Tooltip title={item?.title}>
                              <div
                                className={`text-sm truncate max-w-full ${getTitleStyles()}`}
                              >
                                {item?.title}
                              </div>
                            </Tooltip>
                            <div
                              className={`text-xs truncate max-w-full flex items-center gap-2 ${getDateStyles()}`}
                            >
                              <span>{formatDate(item?.created_at)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {isPinned ? (
                            <Tooltip title="Unpin conversation" placement="top">
                              <button
                                type="button"
                                onClick={(e) => {
                                  pinUnpinFunc(e, item?._id, "unpin");
                                }}
                                className={`cursor-pointer flex h-7 w-7 items-center justify-center rounded-lg transition-all duration-200 ${
                                  isSelected
                                    ? "bg-emerald-300/30 text-emerald-100 hover:bg-emerald-300/40 ring-1 ring-emerald-300/50"
                                    : "bg-emerald-400/30 text-emerald-300 hover:bg-emerald-400/40 ring-1 ring-emerald-400/50"
                                }`}
                              >
                                <PinOff className="h-4 w-4" />
                              </button>
                            </Tooltip>
                          ) : (
                            <Tooltip title="Pin conversation" placement="top">
                              <button
                                type="button"
                                onClick={(e) => {
                                  pinUnpinFunc(e, item?._id, "pin");
                                }}
                                className="cursor-pointer flex h-7 w-7 items-center justify-center rounded-lg transition-colors duration-200 text-slate-400 hover:bg-emerald-400/20 hover:text-emerald-400"
                              >
                                <Pin className="h-4 w-4" />
                              </button>
                            </Tooltip>
                          )}

                          <Tooltip title="Delete conversation" placement="top">
                            <button
                              type="button"
                              onClick={(e) =>
                                handleDeleteClick(e, item?._id, item?.title)
                              }
                              className="cursor-pointer flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors duration-200 hover:bg-red-500/20 hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </Tooltip>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <DeleteConfirmationModal
            isOpen={deleteModalOpen}
            onClose={handleDeleteCancel}
            onConfirm={handleDeleteConfirm}
            conversationTitle={conversationToDelete?.title || ""}
            isDeleting={isDeleting}
          />
        </section>

        {conversations && conversations?.length > 0 ? (
          <section className="flex h-[78vh] max-h-[78vh] flex-col rounded-2xl border border-slate-800 bg-slate-900/40 overflow-hidden">
            <div className="flex-1 overflow-y-auto px-5 py-3 custom-scrollbar">
              <div className="mx-auto flex max-w-4xl flex-col gap-4">
                {!messages || messages.length === 0 ? (
                  <div className="flex h-full min-h-[40vh] items-center justify-center">
                    <div className="text-center max-w-md">
                      <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-400/20 ring-2 ring-emerald-400/30">
                        <Bot
                          className="h-6 w-6 text-emerald-300"
                          strokeWidth={1.5}
                        />
                      </div>

                      <h3 className="mb-3 text-lg font-semibold text-slate-200">
                        Start Your Conversation
                      </h3>

                      <p className="text-sm text-slate-400 mb-4">
                        Type your first message below to begin chatting with
                        your AI assistant.
                      </p>

                      <div className="text-xs text-slate-500">
                        💡 Ask questions, request summaries, or explore your
                        documents
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {messages?.map((msg, index) => (
                      <div key={msg?._id || index}>
                        {msg?.sender === "user" ? (
                          <div className="flex justify-end gap-3">
                            <div className="flex flex-col items-end max-w-xl">
                              {msg?.has_file &&
                                msg?.filenames &&
                                msg.filenames.length > 0 && (
                                  <div className="mb-2 flex flex-col items-end gap-1">
                                    {msg.filenames.map((filename, index) => (
                                      <div
                                        key={index}
                                        className="flex items-center gap-2 rounded-lg bg-slate-700/50 px-3 py-2 text-xs text-slate-300"
                                      >
                                        <div className="flex-shrink-0">
                                          {filename
                                            .toLowerCase()
                                            .endsWith(".pdf") && (
                                            <div className="flex h-6 w-6 items-center justify-center rounded bg-red-500/20">
                                              <span className="text-xs font-semibold text-red-400">
                                                PDF
                                              </span>
                                            </div>
                                          )}
                                          {(filename
                                            .toLowerCase()
                                            .endsWith(".doc") ||
                                            filename
                                              .toLowerCase()
                                              .endsWith(".docx")) && (
                                            <div className="flex h-6 w-6 items-center justify-center rounded bg-blue-500/20">
                                              <span className="text-xs font-semibold text-blue-400">
                                                DOC
                                              </span>
                                            </div>
                                          )}
                                          {filename
                                            .toLowerCase()
                                            .endsWith(".txt") && (
                                            <div className="flex h-6 w-6 items-center justify-center rounded bg-gray-500/20">
                                              <span className="text-xs font-semibold text-gray-400">
                                                TXT
                                              </span>
                                            </div>
                                          )}
                                          {filename
                                            .toLowerCase()
                                            .endsWith(".csv") && (
                                            <div className="flex h-6 w-6 items-center justify-center rounded bg-green-500/20">
                                              <span className="text-xs font-semibold text-green-400">
                                                CSV
                                              </span>
                                            </div>
                                          )}
                                        </div>

                                        <span className="truncate">
                                          {filename.length > 25
                                            ? `${filename.substring(0, 25)}...`
                                            : filename}
                                        </span>

                                        <span className="text-slate-500">
                                          (
                                          {filename
                                            .split(".")
                                            .pop()
                                            ?.toUpperCase()}
                                          )
                                        </span>
                                      </div>
                                    ))}

                                    {msg.filenames.length > 1 && (
                                      <div className="text-xs text-slate-400 mt-1">
                                        📎 {msg.filenames.length} files attached
                                      </div>
                                    )}
                                  </div>
                                )}

                              <div className="flex items-end gap-3">
                                <div className="rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_18px_40px_-16px_rgba(20,184,166,0.95)] ring-1 ring-emerald-300/40">
                                  {msg?.text}
                                </div>

                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-600 to-slate-700 ring-2 ring-slate-500/30 flex-shrink-0">
                                  <User className="h-4 w-4 text-slate-300" />
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3">
                            <div className="mt-1 flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-400/20 ring-2 ring-emerald-400/30 shadow-lg">
                              <Bot
                                className="h-4 w-4 text-emerald-300 flex-shrink-0"
                                strokeWidth={2}
                              />
                            </div>

                            <div className="grow rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-inner shadow-black/30">
                              <p className="mb-3 text-sm leading-6 text-slate-200 whitespace-pre-wrap">
                                {msg?.text}
                              </p>

                              {msg?.sources && msg?.sources?.length > 0 && (
                                <div className="mb-3 flex flex-wrap gap-2">
                                  {msg?.sources?.map((item, sourceIndex) => (
                                    <Tooltip
                                      key={sourceIndex}
                                      title={item}
                                      placement="top"
                                    >
                                      <Chip
                                        label={`Source ${sourceIndex + 1}`}
                                        size="small"
                                        className="cursor-help transition-all duration-200 hover:brightness-110"
                                        style={{
                                          background:
                                            "linear-gradient(90deg, rgba(16,185,129,0.22), rgba(20,184,166,0.22))",
                                          color: "#99f6e4",
                                          border:
                                            "1px solid rgba(20,184,166,0.40)",
                                          fontWeight: 700,
                                          paddingInline: 4,
                                        }}
                                      />
                                    </Tooltip>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}

                    <div ref={messagesEndRef} />
                  </>
                )}

                {typingAnimation && (
                  <div className="flex items-start gap-3">
                    <div className="mt-1 flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400/20 to-teal-400/20 ring-2 ring-emerald-400/30">
                      <Bot
                        className="h-4 w-4 text-emerald-300 flex-shrink-0"
                        strokeWidth={2}
                      />
                    </div>
                    <div className="typing-bubble self-start">
                      <span className="dot" style={{ ["--d"]: "0s" }} />
                      <span className="dot" style={{ ["--d"]: ".12s" }} />
                      <span className="dot" style={{ ["--d"]: ".24s" }} />
                      <span className="dot" style={{ ["--d"]: ".36s" }} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 z-10 border-t border-slate-800/50 bg-slate-900/90 backdrop-blur-sm mx-5 mb-6 rounded-2xl p-4 shadow-inner shadow-black/40">
              {selectedFiles.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-400">
                      {selectedFiles.length}/2 files selected
                    </span>
                    <button
                      onClick={clearAllFiles}
                      className="text-xs text-slate-400 hover:text-red-400 transition-colors"
                      type="button"
                    >
                      Clear All
                    </button>
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {selectedFiles.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center gap-2 p-2 bg-slate-800/50 rounded-lg border border-slate-700 min-w-0 flex-shrink-0"
                        style={{ maxWidth: "180px" }}
                      >
                        <div className="flex-shrink-0">
                          {file.name.endsWith(".pdf") && (
                            <PictureAsPdfIcon className="text-red-400 h-4 w-4" />
                          )}
                          {file.name.endsWith(".doc") && (
                            <DescriptionIcon className="text-blue-400 h-4 w-4" />
                          )}
                          {file.name.endsWith(".docx") && (
                            <DescriptionIcon className="text-blue-400 h-4 w-4" />
                          )}
                          {file.name.endsWith(".txt") && (
                            <ArticleIcon className="text-gray-400 h-4 w-4" />
                          )}
                          {file.name.endsWith(".csv") && (
                            <TableChartIcon className="text-green-400 h-4 w-4" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-slate-200 truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {file.size} MB
                          </p>
                        </div>

                        <button
                          onClick={() => removeFile(file.id)}
                          className="text-slate-400 hover:text-red-400 transition-colors flex-shrink-0"
                          type="button"
                        >
                          <CloseIcon className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  addMessage(e);
                }}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-3"
              >
                <div
                  onClick={handleClick}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 transition-colors cursor-pointer ${
                    selectedFiles.length >= 3
                      ? "bg-slate-800/50 text-slate-500 cursor-not-allowed"
                      : "bg-slate-900/70 hover:bg-slate-800"
                  }`}
                >
                  <AttachFileRounded
                    className={`${
                      selectedFiles.length >= 3
                        ? "text-slate-500"
                        : "text-slate-400 hover:text-slate-300"
                    }`}
                  />
                </div>

                <input
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.txt,.csv"
                  type="file"
                  multiple
                  hidden
                />

                <input
                  value={messageInput}
                  onChange={(event) => {
                    setMessageInput(event.target.value);
                  }}
                  type="text"
                  className="w-full bg-transparent text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none"
                  placeholder={
                    selectedFiles.length > 0
                      ? `Ask about your ${selectedFiles.length} document${
                          selectedFiles.length > 1 ? "s" : ""
                        }...`
                      : "Ask about your documents..."
                  }
                  autoComplete="off"
                />

                <button
                  type="submit"
                  disabled={!messageInput.trim()}
                  className="flex h-11 w-16 items-center justify-center rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-900 shadow-[0_16px_36px_-16px_rgba(20,184,166,0.95)] transition-all duration-200 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PlayArrowRounded className="h-6 w-6" />
                </button>
              </form>
            </div>
          </section>
        ) : (
          <div className="flex h-[78vh] max-h-[78vh] flex-col items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/40 px-8 py-12">
            <div className="absolute inset-0 overflow-hidden rounded-2xl">
              <div className="absolute -top-20 -left-20 h-40 w-40 rounded-full bg-emerald-400/5 blur-3xl animate-pulse" />
              <div
                className="absolute -bottom-20 -right-20 h-40 w-40 rounded-full bg-teal-400/5 blur-3xl animate-pulse"
                style={{ animationDelay: "1s" }}
              />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center max-w-md">
              <div className="relative mb-8">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-400/20 ring-2 ring-emerald-400/30 shadow-2xl">
                  <MessageCircle
                    className="h-10 w-10 text-emerald-300"
                    strokeWidth={1.5}
                  />
                </div>

                <div
                  className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400/30 to-emerald-400/30 ring-1 ring-teal-400/40 animate-bounce"
                  style={{ animationDelay: "0.5s" }}
                >
                  <Sparkles className="h-4 w-4 text-teal-300" />
                </div>

                <div
                  className="absolute -bottom-1 -left-3 flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400/30 to-teal-400/30 ring-1 ring-emerald-400/40 animate-bounce"
                  style={{ animationDelay: "1.5s" }}
                >
                  <FileText className="h-3 w-3 text-emerald-300" />
                </div>
              </div>

              <h2 className="mb-4 text-2xl font-bold text-slate-100 tracking-tight">
                Ready to Start Chatting?
              </h2>

              <p className="mb-8 text-slate-400 leading-relaxed max-w-sm">
                No conversations yet! Create your first chat to unlock the power
                of AI-assisted document analysis and get instant answers to your
                questions.
              </p>

              <div className="mb-8 space-y-3">
                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/20">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <span>Ask questions about your documents</span>
                </div>

                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-400/20">
                    <div className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                  </div>
                  <span>Get AI-powered insights with source citations</span>
                </div>

                <div className="flex items-center gap-3 text-sm text-slate-300">
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/20">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <span>Search and analyze your knowledge base</span>
                </div>
              </div>

              <button
                onClick={createNewConversation}
                className="cursor-pointer group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 px-8 py-4 text-base font-semibold text-slate-900 shadow-[0_20px_40px_-12px_rgba(20,184,166,0.4)] ring-1 ring-emerald-300/50 transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_25px_50px_-12px_rgba(20,184,166,0.6)] hover:brightness-110 active:scale-[0.98]"
              >
                <Plus className="h-5 w-5 transition-transform duration-300 group-hover:rotate-90" />
                Start New Conversation
              </button>
            </div>

            <div className="absolute inset-0 opacity-5 pointer-events-none">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/10 via-transparent to-teal-400/10" />
            </div>
          </div>
        )}

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-wide text-slate-300">
                Knowledge Sources
                {knowledgeSources && knowledgeSources.length > 0 && (
                  <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-medium text-emerald-400">
                    {knowledgeSources.length}
                  </span>
                )}
              </h3>
              <button
                onClick={() =>
                  setIsKnowledgeSourcesOpen(!isKnowledgeSourcesOpen)
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 transition-all duration-200 hover:bg-slate-800"
              >
                <ChevronRightRounded
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                    isKnowledgeSourcesOpen ? "rotate-90" : "rotate-0"
                  }`}
                />
              </button>
            </div>

            <div
              className={`transition-all duration-300 ease-in-out overflow-hidden ${
                isKnowledgeSourcesOpen
                  ? "max-h-96 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              {knowledgeSources && knowledgeSources.length > 0 ? (
                <ul className="space-y-3">
                  {knowledgeSources.map((source, index) => {
                    return (
                      <li
                        key={index}
                        className="flex items-start justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 transition-colors hover:bg-slate-950/80"
                      >
                        <div className="flex gap-3">
                          <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/70">
                            <DescriptionRounded className="h-5 w-5 text-emerald-300" />
                          </div>
                          <div className="text-sm min-w-0 flex-1">
                            <div className="font-semibold text-slate-100 truncate">
                              {source?.original_filename}
                            </div>
                            <div className="text-xs text-slate-400 mt-1">
                              {formatToKBOrMB(source?.file_size)} •{" "}
                              {source?.original_filename
                                ?.split(".")
                                .pop()
                                ?.toUpperCase()}
                            </div>
                          </div>
                        </div>
                        <button className="ml-2 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800/50 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500/20">
                          <svg
                            className="h-4 w-4 text-slate-400 hover:text-red-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700/50 bg-slate-950/30 py-8 px-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-800/50">
                    <svg
                      className="h-6 w-6 text-slate-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>

                  <div className="text-center">
                    <h3 className="mb-2 text-sm font-medium text-slate-300">
                      No Knowledge Sources
                    </h3>
                    <p className="text-xs text-slate-500 max-w-xs">
                      Upload documents to provide context and improve AI
                      responses.
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-3 text-xs text-slate-600">
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-red-400/30"></div>
                      <span>PDF</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-blue-400/30"></div>
                      <span>DOC</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-gray-400/30"></div>
                      <span>TXT</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-2 w-2 rounded-full bg-green-400/30"></div>
                      <span>CSV</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold tracking-wide text-slate-300">
                Quick Actions
              </h3>
              <button
                onClick={() => setIsQuickActionsOpen(!isQuickActionsOpen)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 transition-all duration-200 hover:bg-slate-800"
              >
                <ChevronRightRounded
                  className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                    isQuickActionsOpen ? "rotate-90" : "rotate-0"
                  }`}
                />
              </button>
            </div>

            <div
              className={`transition-all duration-300 ease-in-out overflow-hidden ${
                isQuickActionsOpen
                  ? "max-h-96 opacity-100"
                  : "max-h-0 opacity-0"
              }`}
            >
              <div className="space-y-3">
                <button
                  onClick={(e) => {
                    generateReport(e);
                  }}
                  disabled={
                    !selectedConversation ||
                    isGeneratingReport ||
                    messages?.length < 1
                  }
                  className={
                    messages?.length < 1
                      ? "w-full group"
                      : "cursor-pointer w-full group"
                  }
                >
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 transition-all hover:bg-slate-950/80 hover:border-emerald-500/30">
                    <div className="text-left">
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                        {isGeneratingReport
                          ? "Generating Report..."
                          : "Generate Report"}
                      </div>
                      <div className="text-xs text-slate-400">
                        Create a summary report with citations.
                      </div>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400/20 to-teal-400/20 group-hover:from-emerald-400/30 group-hover:to-teal-400/30 transition-all">
                      {isGeneratingReport ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-300 border-t-transparent"></div>
                      ) : (
                        <PlayArrowRounded className="h-5 w-5 text-emerald-300" />
                      )}
                    </div>
                  </div>
                </button>

                <button
                  onClick={(e) => {
                    exportChat(e);
                  }}
                  disabled={
                    !selectedConversation || isExporting || messages?.length < 1
                  }
                  className={
                    messages?.length < 1
                      ? "w-full group"
                      : "cursor-pointer w-full group"
                  }
                >
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 transition-all hover:bg-slate-950/80 hover:border-blue-500/30">
                    <div className="text-left">
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-blue-300 transition-colors">
                        {isExporting ? "Exporting..." : "Export Chat"}
                      </div>
                      <div className="text-xs text-slate-400">
                        Download conversation history as PDF.
                      </div>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-400/20 to-cyan-400/20 group-hover:from-blue-400/30 group-hover:to-cyan-400/30 transition-all">
                      {isExporting ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-300 border-t-transparent"></div>
                      ) : (
                        <CloudDownloadRounded className="h-5 w-5 text-blue-300" />
                      )}{" "}
                    </div>
                  </div>
                </button>

                <button
                  disabled={!selectedConversation || messages?.length < 1}
                  onClick={(e) => {
                    clearConversation(e);
                  }}
                  className={
                    messages?.length < 1
                      ? "w-full group"
                      : "cursor-pointer w-full group"
                  }
                >
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-3 transition-all hover:bg-slate-950/80 hover:border-purple-500/30">
                    <div className="text-left">
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-purple-300 transition-colors">
                        Clear Context
                      </div>
                      <div className="text-xs text-slate-400">
                        Reset conversation and knowledge sources.
                      </div>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-purple-400/20 to-pink-400/20 group-hover:from-purple-400/30 group-hover:to-pink-400/30 transition-all">
                      <svg
                        className="h-5 w-5 text-purple-300"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                        />
                      </svg>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {isDocumentsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
                  <FolderOpenRounded className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-100">
                    All Documents
                  </h3>
                  <p className="text-sm text-slate-400">
                    {documentsByConversation.length} conversation(s) with files
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsDocumentsModalOpen(false);
                  setOpenAccordions(new Set());
                }}
                className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto max-h-[calc(85vh-140px)]">
              {loadingDocuments ? (
                <div className="p-8 text-center">
                  <div className="inline-flex items-center gap-2 text-slate-400">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent"></div>
                    Loading documents...
                  </div>
                </div>
              ) : documentsByConversation.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-800/50">
                      <FolderOpen className="h-8 w-8 text-slate-500" />
                    </div>
                    <div>
                      <h4 className="text-slate-300 font-medium">
                        No documents found
                      </h4>
                      <p className="text-sm text-slate-500 mt-1">
                        Upload files in your conversations to see them here.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {documentsByConversation.map((conversation, index) => (
                    <div
                      key={conversation.conversation_id || index}
                      className="rounded-xl border border-slate-800/50 bg-slate-800/20 overflow-hidden"
                    >
                      <button
                        onClick={() =>
                          toggleAccordion(conversation.conversation_id)
                        }
                        className="w-full flex items-center justify-between p-4 text-left hover:bg-slate-800/30 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div
                            className={`transition-transform duration-200 ${
                              openAccordions.has(conversation.conversation_id)
                                ? "rotate-90"
                                : "rotate-0"
                            }`}
                          >
                            <ChevronRight className="h-4 w-4 text-slate-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-slate-100 truncate">
                              {conversation.title ||
                                `Conversation ${index + 1}`}
                            </h4>
                            <p className="text-sm text-slate-400 mt-0.5">
                              {conversation.files.length} file
                              {conversation.files.length > 1 ? "s" : ""} •
                              {formatFileSize(conversation.total_size)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-400 text-xs font-medium">
                            {conversation.files.length}
                          </span>
                        </div>
                      </button>

                      {openAccordions.has(conversation.conversation_id) && (
                        <div className="border-t border-slate-700/50 bg-slate-900/30">
                          <div className="p-4 space-y-3">
                            {conversation.files.map((file, fileIndex) => (
                              <div
                                key={file.file_id || fileIndex}
                                className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/40 hover:bg-slate-700/40 transition-colors group"
                              >
                                <div className="flex-shrink-0">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-700/50">
                                    <span className="text-lg">
                                      {getFileIcon(file.filename)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h5 className="font-medium text-slate-100 truncate text-sm">
                                      {file.filename || "Unknown file"}
                                    </h5>
                                    <span className="text-xs text-slate-500 bg-slate-700/50 px-1.5 py-0.5 rounded">
                                      {file.filename
                                        ?.split(".")
                                        .pop()
                                        ?.toUpperCase() || "FILE"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-slate-400">
                                      {formatFileSize(file.file_size)}
                                    </span>
                                    {file.uploaded_at && (
                                      <>
                                        <span className="text-xs text-slate-600">
                                          •
                                        </span>
                                        <span className="text-xs text-slate-400">
                                          {new Date(
                                            file.uploaded_at
                                          ).toLocaleDateString()}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Tooltip title="Download">
                                    <button
                                      onClick={() => downloadFile(file)}
                                      className="p-1.5 rounded-lg bg-slate-600/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-colors"
                                    >
                                      <Download className="h-4 w-4" />
                                    </button>
                                  </Tooltip>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!loadingDocuments && documentsByConversation.length > 0 && (
              <div className="border-t border-slate-800 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">
                    Total:{" "}
                    {documentsByConversation.reduce(
                      (acc, conv) => acc + conv.files.length,
                      0
                    )}{" "}
                    files
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const allConversationIds = documentsByConversation.map(
                          (conv) => conv.conversation_id
                        );
                        setOpenAccordions(new Set(allConversationIds));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors text-xs"
                    >
                      Expand All
                    </button>
                    <button
                      onClick={() => setOpenAccordions(new Set())}
                      className="px-3 py-1.5 rounded-lg bg-slate-700 text-slate-300 hover:bg-slate-600 transition-colors text-xs"
                    >
                      Collapse All
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <style jsx global>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(20, 184, 166, 0.8) rgba(15, 23, 42, 0.3);
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(15, 23, 42, 0.3);
          border-radius: 4px;
          margin: 4px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: linear-gradient(
            180deg,
            rgba(16, 185, 129, 0.8),
            rgba(20, 184, 166, 0.9)
          );
          border-radius: 4px;
          border: 1px solid rgba(20, 184, 166, 0.2);
          box-shadow: 0 0 6px rgba(20, 184, 166, 0.3);
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: linear-gradient(
            180deg,
            rgba(16, 185, 129, 1),
            rgba(20, 184, 166, 1)
          );
          box-shadow: 0 0 8px rgba(20, 184, 166, 0.5);
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:active {
          background: linear-gradient(
            180deg,
            rgba(5, 150, 105, 1),
            rgba(15, 118, 110, 1)
          );
        }

        .typing-bubble {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          border-radius: 9999px;
          background: rgba(2, 8, 23, 0.75);
          border: 1px solid rgba(45, 212, 191, 0.18);
          box-shadow: 0 10px 24px -12px rgba(20, 184, 166, 0.65);
        }
        .typing-bubble .dot {
          width: 6px;
          height: 6px;
          border-radius: 9999px;
          background: linear-gradient(180deg, #34d399, #14b8a6);
          box-shadow: 0 0 10px rgba(20, 184, 166, 0.8);
          opacity: 0.5;
          transform: translateY(0) scale(0.75);
          animation: chat-typing 1.2s ease-in-out infinite;
          animation-delay: var(--d);
        }
        @keyframes chat-typing {
          0%,
          80%,
          100% {
            transform: translateY(0) scale(0.75);
            opacity: 0.35;
          }
          40% {
            transform: translateY(-3px) scale(1);
            opacity: 1;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .typing-bubble .dot {
            animation: none;
          }
        }
      `}</style>
      {loading && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50">
          <Loader variant="brain" message="loading" size="xl" />
        </div>
      )}
    </main>
  );
}
