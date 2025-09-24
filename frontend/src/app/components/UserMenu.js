"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, LayoutDashboard, LogOut, ChevronDown } from "lucide-react";
import { clearUser } from "../slices/userSlice";
import { useDispatch, useSelector } from "react-redux";

export default function UserMenu() {
  const user = useSelector((state) => state?.user?.user);
  const dispatch = useDispatch();
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const token = user?.token || localStorage.getItem("authToken");
    if (token) {
      setAuthed(true);
    } else {
      setAuthed(false);
    }
  }, []);

  useEffect(() => {
    function onDocClick(e) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setOpen(false);
    }
    function onEsc(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("authToken");
      document.cookie = "authToken=; Max-Age=0; path=/; SameSite=Strict";
      dispatch(clearUser());
    } finally {
      setOpen(false);
      window.location.reload();
    }
  };

  return (
    <>
      {!authed ? (
        <div className="flex items-center gap-3">
          <Link
            href="/auth"
            className="px-4 py-2 rounded-xl border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/10 transition-colors"
          >
            Sign In
          </Link>
        </div>
      ) : (
        <div className="relative z-80" ref={menuRef}>
          <button
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-sm text-gray-200 backdrop-blur-xl
                     hover:bg-white/[0.1] transition shadow-[0_10px_30px_-10px_rgba(16,185,129,0.25)]"
            aria-haspopup="menu"
            aria-expanded={open}
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-r from-emerald-400 to-teal-500 text-[#0b1020]">
              <User size={16} />
            </span>
            <span className="hidden sm:inline text-gray-200">Account</span>
            <ChevronDown size={16} className="text-emerald-300" />
          </button>

          {open && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 rounded-xl border border-white/10 bg-[#0b1020]/90 backdrop-blur-xl p-2
                       shadow-[0_20px_60px_-20px_rgba(16,185,129,0.35)] z-50"
            >
              <div className="flex items-center gap-3 rounded-lg px-3 py-2.5 bg-white/[0.04] border border-white/10">
                <div className="h-9 w-9 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 text-[#0b1020] flex items-center justify-center text-sm font-semibold">
                  {user?.full_name?.slice(0, 1)?.toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-white truncate">
                    {user?.full_name}
                  </p>
                  <p className="text-xs text-gray-400 truncate">
                    {user?.email}
                  </p>
                </div>
              </div>

              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-200 hover:bg-white/[0.06] transition"
                role="menuitem"
              >
                <LayoutDashboard size={16} className="text-emerald-300" />
                Go to Dashboard
              </Link>
              <button
                onClick={handleLogout}
                className="cursor-pointer flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-200 hover:bg-white/[0.06] transition"
                role="menuitem"
              >
                <LogOut size={16} className="text-emerald-300" />
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
