"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  User,
  Settings,
  Gauge,
  Rocket,
  UploadCloud,
  Link2,
  FileText,
  FolderOpen,
  ShieldCheck,
  Bell,
  Cpu,
  Activity,
  Home as HomeIcon,
  LogOut,
  Database,
  HelpCircle,
  ChevronRight,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { clearUser } from "../slices/userSlice";
import { toast } from "sonner";
import { apiService } from "../api_service";

export default function page() {
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state) => state?.user?.user);
  const [dashboardData, setDashboardData] = useState([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("authToken");
      document.cookie = "authToken=; Max-Age=0; path=/; SameSite=Strict";
      dispatch(clearUser());
      toast.success("Logged out successfully!");
    } finally {
      router.replace("/auth");
    }
  };

  const fetchDashboardData = async () => {
    try {
      setLoadingDashboard(true);
      const response = await apiService.post(
        `/dashboard/dashboard-data/${user?._id}`
      );
      if (response.status) {
        setDashboardData(response.data);
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoadingDashboard(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  return (
    <div className="min-h-screen bg-[#0b1020] text-gray-200 relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-32 w-[720px] h-[720px] rounded-full opacity-30 blur-3xl bg-[radial-gradient(closest-side,#0ea5e9,transparent_70%)]" />
        <div className="absolute -bottom-32 -right-24 w-[760px] h-[760px] rounded-full opacity-25 blur-3xl bg-[radial-gradient(closest-side,#10b981,transparent_70%)]" />
        <div className="absolute top-10 right-1/4 w-[560px] h-[560px] rounded-full opacity-20 blur-[90px] bg-[radial-gradient(closest-side,#8b5cf6,transparent_70%)]" />
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-6 lg:px-10 py-10">
        <div className="mb-4 flex justify-end">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] backdrop-blur-xl px-2.5 py-2 shadow-[0_10px_30px_-10px_rgba(16,185,129,0.25)]">
            <Link
              href="/"
              className="cursor-pointer inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-gray-200 hover:bg-white/[0.1] transition"
            >
              <HomeIcon size={16} className="text-emerald-300" />
              <span>Home</span>
            </Link>
            <span className="h-5 w-px bg-white/10" />
            <button
              onClick={handleLogout}
              className="cursor-pointer inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-gray-200 hover:bg-white/[0.1] transition"
            >
              <LogOut size={16} className="text-emerald-300" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <section className="rounded-2xl border border-white/10 bg-white/[0.05] backdrop-blur-xl shadow-[0_0_80px_rgba(59,130,246,0.08)] ring-1 ring-white/10">
          <div className="px-6 py-6 lg:px-8 lg:py-7">
            <p className="text-sm text-gray-400">Welcome back!</p>
            <h1 className="mt-1 text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
              <span className="text-white">Good to see you, </span>
              <span className="bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
                {user?.full_name?.split(" ")[0] ?? "Guest"}
              </span>
            </h1>
            <p className="mt-2 text-gray-400">
              Your RAG workspace is ready. Jump into a chat or tweak your
              settings.
            </p>
          </div>
        </section>

        <section className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="group relative overflow-hidden rounded-2xl p-6 md:p-7 border border-white/10 bg-gradient-to-r from-emerald-400 to-teal-500 text-[#0b1020] shadow-[0_30px_60px_-20px_rgba(16,185,129,0.45)]">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Chatbot</h3>
                  <p className="mt-2 text-sm opacity-90">
                    Start a new conversation with retrieval enabled.
                  </p>
                  <div className="mt-3 inline-flex items-center gap-2 text-xs rounded-full bg-white/20 px-2.5 py-1">
                    <Cpu size={14} />
                    <span>RAG Powered</span>
                  </div>
                </div>
                <div className="h-12 w-12 rounded-xl bg-white/25 flex items-center justify-center shadow-inner">
                  <MessageSquare className="text-[#0b1020]" size={22} />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/dashboard/chat"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0b1020] text-white px-4 py-2 text-sm hover:bg-black/80 transition"
                >
                  <Rocket size={16} />
                  Chat
                </Link>
              </div>

              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(150%_60%_at_0%_0%,rgba(255,255,255,0.25),transparent_40%)]" />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.05] backdrop-blur-xl p-6 ring-1 ring-white/10">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">Profile</h3>
                <p className="mt-1 text-sm text-gray-400">
                  Manage user details and security settings.
                </p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
                <User size={18} />
              </div>
            </div>

            <div className="mt-4">
              <Link
                href="/settings"
                className="inline-flex w-full items-center justify-between rounded-xl border border-white/10 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 px-4 py-2 text-sm hover:from-emerald-500/30 hover:to-teal-500/30 transition"
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={16} />
                  Open
                </span>
                <Settings size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/[0.05] backdrop-blur-xl p-6 ring-1 ring-white/10">
            <div className="mb-4">
              <h3 className="text-lg font-semibold">Recent documents</h3>
              <p className="text-xs text-slate-400 mt-1">
                Latest {dashboardData?.recent_documents?.length || 0} uploaded
                files
              </p>
            </div>

            {loadingDashboard ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
              </div>
            ) : (
              <div className="overflow-y-auto max-h-80 recent-docs-scrollbar pr-2">
                <ul className="divide-y divide-white/10">
                  {dashboardData?.recent_documents?.length > 0 ? (
                    dashboardData.recent_documents.map((doc) => (
                      <li
                        key={doc.id}
                        className="flex items-center justify-between py-3 hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-emerald-400/20 to-teal-400/20 flex items-center justify-center ring-1 ring-emerald-400/30 flex-shrink-0">
                            <FileText size={16} className="text-emerald-300" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-slate-200 truncate">
                              {doc.name}
                            </p>
                            <p className="text-xs text-slate-400">{doc.when}</p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end text-right flex-shrink-0 ml-3">
                          <div className="px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-400/20">
                            <span className="text-xs font-medium text-emerald-300 uppercase">
                              {doc.type}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500 mt-1">
                            {formatFileSize(doc.size)}
                          </span>
                        </div>
                      </li>
                    ))
                  ) : (
                    <li className="py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="h-16 w-16 rounded-full bg-slate-800/50 flex items-center justify-center">
                          <FileText size={24} className="text-slate-500" />
                        </div>
                        <div>
                          <p className="text-sm text-slate-300 font-medium mb-1">
                            No documents uploaded yet
                          </p>
                          <p className="text-xs text-slate-500">
                            Start a conversation and upload your first document
                          </p>
                        </div>
                      </div>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 ring-1 ring-white/10">
            <h3 className="text-lg font-semibold mb-6">System Status</h3>

            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-medium text-slate-300 mb-3">
                  AI Model
                </h4>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-400/20">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20">
                    <Cpu size={16} className="text-emerald-300" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">
                      GPT-5 Mini
                    </p>
                    <p className="text-xs text-emerald-300">
                      Active & Optimized
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-300 mb-3">
                  Security
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/[0.03]">
                    <ShieldCheck
                      size={14}
                      className="text-emerald-300 flex-shrink-0"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-200">
                        Data Encryption
                      </p>
                      <p className="text-xs text-emerald-300">
                        End-to-end secured
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-2.5 rounded-lg bg-white/[0.03]">
                    <Database
                      size={14}
                      className="text-emerald-300 flex-shrink-0"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-200">
                        Data Privacy
                      </p>
                      <p className="text-xs text-emerald-300">Locally stored</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-300 mb-3">
                  Today's Usage
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400">
                      Conversations
                    </span>
                    <span className="text-xs font-medium text-slate-200">
                      {dashboardData?.today_usage?.conversations?.count || 0}
                    </span>
                  </div>
                  <div className="w-full bg-slate-700/30 rounded-full h-1.5">
                    <div
                      className="bg-gradient-to-r from-emerald-400 to-teal-400 h-1.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${
                          dashboardData?.today_usage?.conversations
                            ?.percentage || 0
                        }%`,
                      }}
                    ></div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400">Documents</span>
                    <span className="text-xs font-medium text-slate-200">
                      {dashboardData?.today_usage?.documents?.count || 0}
                    </span>
                  </div>
                  <div className="w-full bg-slate-700/30 rounded-full h-1.5">
                    <div
                      className="bg-gradient-to-r from-emerald-400 to-teal-400 h-1.5 rounded-full transition-all duration-500"
                      style={{
                        width: `${
                          dashboardData?.today_usage?.documents?.percentage || 0
                        }%`,
                      }}
                    ></div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-medium text-slate-300 mb-3">
                  Quick Actions
                </h4>
                <div className="grid grid-cols-1 gap-1">
                  <Link
                    href="/settings"
                    className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] transition-colors text-center"
                  >
                    <Settings size={14} className="text-slate-400" />
                    <span className="text-xs text-slate-400">Settings</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
