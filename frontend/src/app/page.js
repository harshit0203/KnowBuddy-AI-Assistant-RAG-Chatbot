"use client";
import React from "react";
import { Sparkles, UploadCloud, Search, MessageSquare } from "lucide-react";
import Link from "next/link";
import { useSelector } from "react-redux";
import UserMenu from "./components/UserMenu";

export default function Home() {
  const user = useSelector((state) => state?.user?.user);

  return (
    <div className="min-h-screen bg-[#0b1020] text-gray-200 relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-32 w-[540px] h-[540px] rounded-full bg-[radial-gradient(closest-side,#0ea5e9,transparent)] opacity-30 blur-3xl" />
        <div className="absolute -top-40 right-0 w-[620px] h-[620px] rounded-full bg-[radial-gradient(closest-side,#8b5cf6,transparent)] opacity-25 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[480px] bg-[radial-gradient(closest-side,#10b981,transparent)] opacity-20 blur-3xl" />
      </div>

      <header className="relative isolate z-40">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* <img
              src="/knowbuddy_logo.png"
              alt="Knowbuddy logo"
              className="h-10 w-10 shrink-0 object-contain"
            /> */}
            <div className="flex flex-col">
              <span className="text-xl font-bold bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent tracking-[0.2em] leading-none">
                KNOWBUDDY
              </span>
              <span className="text-xs text-emerald-400/60 tracking-[0.3em] font-light uppercase -mt-0.5">
                AI Assistant
              </span>
            </div>
          </div>

          <UserMenu />
        </div>
      </header>

      <main className="relative z-10">
        <section className="max-w-7xl mx-auto px-6 lg:px-8 pt-16 lg:pt-24 pb-12 lg:pb-20 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 text-xs mb-5">
              <Sparkles className="w-4 h-4" />
              <span>Chat with Your Docs</span>
            </div>

            <h1 className="text-4xl md:text-5xl font-bold leading-tight text-white">
              Chat with Your Documents, <br className="hidden md:block" />{" "}
              Powered by AI
            </h1>

            <p className="mt-4 text-gray-400">
              Upload PDFs, text, or links and instantly get answers.
            </p>

            <div className="mt-8 flex items-center gap-4">
              <Link
                href={!user?.token ? "/auth" : "/dashboard"}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 text-[#0b1020] font-medium shadow-[0_10px_30px_-10px_rgba(16,185,129,0.7)] hover:bg-emerald-400 transition-colors"
              >
                Get Started
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <div className="relative w-[520px] max-w-full h-[360px] rounded-[28px] border border-white/10 bg-white/5 backdrop-blur-xl shadow-[0_0_120px_rgba(16,185,129,0.15),0_0_80px_rgba(59,130,246,0.08)] overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400/5 via-transparent to-teal-400/5 animate-pulse" />

              <div className="absolute inset-0 overflow-hidden">
                <div
                  className="absolute top-10 left-10 w-1 h-1 bg-emerald-400 rounded-full animate-ping"
                  style={{ animationDelay: "0s", animationDuration: "3s" }}
                />
                <div
                  className="absolute top-20 right-16 w-1 h-1 bg-teal-400 rounded-full animate-ping"
                  style={{ animationDelay: "1s", animationDuration: "4s" }}
                />
                <div
                  className="absolute bottom-16 left-16 w-1 h-1 bg-emerald-300 rounded-full animate-ping"
                  style={{ animationDelay: "2s", animationDuration: "3.5s" }}
                />
                <div
                  className="absolute bottom-10 right-10 w-1 h-1 bg-teal-300 rounded-full animate-ping"
                  style={{ animationDelay: "0.5s", animationDuration: "4.5s" }}
                />
              </div>

              <div className="relative flex items-center justify-between px-5 pt-4 pb-2 text-xs text-gray-300/90 bg-gradient-to-r from-transparent via-white/5 to-transparent">
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <span className="inline-flex w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="absolute inset-0 w-2 h-2 rounded-full bg-emerald-400 animate-ping opacity-75" />
                  </div>
                  <span className="tracking-wide font-medium bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent">
                    RAG Pipeline
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="px-2 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/20">
                    <span className="text-emerald-300 text-xs font-medium">
                      LIVE
                    </span>
                  </div>
                </div>
              </div>

              <div className="absolute left-8 right-8 top-16 space-y-6">
                {[
                  {
                    text: "Question parsed",
                    icon: Sparkles,
                    gradient: "from-teal-400 via-emerald-400 to-teal-400",
                    shadow: "rgba(20,184,166,0.8)",
                    delay: "0s",
                  },
                  {
                    text: "Knowledge retrieved",
                    icon: Search,
                    gradient: "from-amber-400 to-orange-500",
                    shadow: "rgba(251,191,36,0.6)",
                    delay: "0.5s",
                  },
                  {
                    text: "Context assembled",
                    icon: MessageSquare,
                    gradient: "from-indigo-400 to-violet-500",
                    shadow: "rgba(99,102,241,0.6)",
                    delay: "1s",
                  },
                  {
                    text: "Answer generated",
                    icon: Sparkles,
                    gradient: "from-emerald-400 to-teal-500",
                    shadow: "rgba(16,185,129,0.8)",
                    delay: "1.5s",
                  },
                ].map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div
                      key={index}
                      className="flex items-center gap-3 opacity-0 animate-[slideInRight_0.6s_ease-out_forwards]"
                      style={{ animationDelay: step.delay }}
                    >
                      <div
                        className={`h-11 flex-1 rounded-full bg-gradient-to-r ${step.gradient} shadow-[0_10px_30px_-10px_${step.shadow}] px-4 flex items-center justify-between group-hover:scale-[1.02] transition-transform duration-300 relative overflow-hidden`}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />

                        <div className="flex items-center gap-2 relative z-10">
                          <span className="text-[#0b1020] font-medium">
                            {step.text}
                          </span>
                          {index === 1 && (
                            <div className="flex items-center gap-1">
                              <div
                                className="w-1 h-1 bg-[#0b1020] rounded-full animate-bounce"
                                style={{ animationDelay: "0s" }}
                              />
                              <div
                                className="w-1 h-1 bg-[#0b1020] rounded-full animate-bounce"
                                style={{ animationDelay: "0.1s" }}
                              />
                              <div
                                className="w-1 h-1 bg-[#0b1020] rounded-full animate-bounce"
                                style={{ animationDelay: "0.2s" }}
                              />
                            </div>
                          )}
                        </div>

                        <div className="relative z-10">
                          <Icon className="w-4 h-4 text-[#0b1020] transition-transform group-hover:rotate-12" />
                        </div>
                      </div>

                      <div
                        className="w-3 h-3 rounded-full border-2 border-current animate-pulse"
                        style={{
                          color:
                            index === 0
                              ? "#14b8a6"
                              : index === 1
                              ? "#f59e0b"
                              : index === 2
                              ? "#8b5cf6"
                              : "#10b981",
                          animationDelay: `${index * 0.2}s`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="absolute right-12 top-20 bottom-16 w-0.5 bg-gradient-to-b from-transparent via-emerald-400/40 to-transparent">
                <div className="absolute top-0 w-2 h-2 -left-0.5 bg-emerald-400 rounded-full animate-bounce" />
                <div
                  className="absolute top-1/4 w-1.5 h-1.5 -left-0.5 bg-teal-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.5s" }}
                />
                <div
                  className="absolute top-2/4 w-1.5 h-1.5 -left-0.5 bg-emerald-300 rounded-full animate-pulse"
                  style={{ animationDelay: "1s" }}
                />
                <div
                  className="absolute top-3/4 w-2 h-2 -left-0.5 bg-teal-400 rounded-full animate-bounce"
                  style={{ animationDelay: "1.5s" }}
                />
              </div>

              <div className="absolute -inset-8 rounded-[40px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(16,185,129,0.25),transparent_60%)] animate-pulse" />

              <div className="absolute top-0 left-0 w-20 h-20 bg-gradient-radial from-emerald-400/20 to-transparent rounded-full blur-xl" />
              <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-radial from-teal-400/20 to-transparent rounded-full blur-xl" />
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-6 lg:px-8 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="group rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_10px_40px_-20px_rgba(16,185,129,0.35)] hover:shadow-[0_20px_60px_-20px_rgba(16,185,129,0.45)] transition-shadow">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-emerald-300" />
                <h3 className="text-white font-semibold">Upload Documents</h3>
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Bring PDFs, markdown, or URLs. Index for fast retrieval and
                accurate responses.
              </p>
            </div>

            <div className="group rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_10px_40px_-20px_rgba(16,185,129,0.35)] hover:shadow-[0_20px_60px_-20px_rgba(16,185,129,0.45)] transition-shadow">
              <div className="flex items-center gap-2">
                <Search className="w-5 h-5 text-emerald-300" />
                <h3 className="text-white font-semibold">Smart Retrieval</h3>
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Hybrid search and embeddings surface the most relevant chunks
                from the knowledge base.
              </p>
            </div>

            <div className="group rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_10px_40px_-20px_rgba(16,185,129,0.35)] hover:shadow-[0_20px_60px_-20px_rgba(16,185,129,0.45)] transition-shadow">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-300" />
                <h3 className="text-white font-semibold">AI-Powered Answers</h3>
              </div>
              <p className="mt-2 text-sm text-gray-400">
                Conversational responses with citations and sources to trust
                every answer.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 flex items-center justify-between text-sm text-gray-400">
          <p className="text-sm text-gray-400">
            © {new Date().getFullYear()}&nbsp;
            <span className="font-semibold">KnowBuddy</span> — Designed & Built
            by&nbsp;
            <a
              href="https://www.linkedin.com/in/harshit-sharma-190230244/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-indigo-400 hover:underline"
            >
              Harshit Sharma
            </a>
          </p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-gray-200">
              About
            </a>
            <a href="#" className="hover:text-gray-200">
              Privacy
            </a>
            <a href="#" className="hover:text-gray-200">
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
