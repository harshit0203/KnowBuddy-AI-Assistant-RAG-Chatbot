"use client";
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  Edit3,
  Mail,
  Lock,
  Trash2,
  Settings,
  Home,
  MessageSquare,
  Eye,
  EyeOff,
  AlertTriangle,
  X,
  User,
} from "lucide-react";
import Link from "next/link";
import { apiService } from "../api_service";
import { useSelector, useDispatch } from "react-redux";
import { PasswordOutlined } from "@mui/icons-material";
import { clearUser, setUser } from "../slices/userSlice";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function ProfileSettings() {
  const router = useRouter();
  const user = useSelector((state) => state?.user?.user);
  const dispatch = useDispatch();
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] =
    useState(false);
  const [passwordErr, setPasswordErr] = useState(null);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
  });
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    email: user?.email,
    password: user?.password || "*******",
  });

  useEffect(() => {
    const bool = passwordForm.newPassword !== passwordForm.confirmPassword;
    setPasswordErr(bool);
  }, [passwordForm.newPassword, passwordForm.confirmPassword]);

  function handleChange(e) {
    const input = e.target.value;
    setForm({ ...form, full_name: input });
  }

  async function saveChanges() {
    const response = await apiService.post("/settings/save-changes", {
      user_id: user?._id,
      full_name: form?.full_name,
    });
    if (response.status) {
      toast.success("Profile updated successfully!");
      dispatch(
        setUser({
          user: { ...user, full_name: form?.full_name },
          token: user.token,
        })
      );
    }
  }

  async function handleChangePassword() {
    const payload = {
      email: user?.email,
      old_password: passwordForm?.oldPassword,
      new_password: passwordForm?.newPassword,
      confirm_password: passwordForm?.confirmPassword,
    };

    const response = await apiService.post("/auth/reset-password", payload);
    if (response.status) {
      toast.success(response.message);
      setIsChangePasswordModalOpen(false);
      setShowPasswords({ old: false, new: false });
      setPasswordErr(false);
      setPasswordForm({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      localStorage.removeItem("authToken");
      document.cookie = "authToken=; Max-Age=0; path=/; SameSite=Strict";
      dispatch(clearUser());
      window.location.href = "/auth";
    } else {
      toast.error(response.message);
    }
  }

  async function deleteAccount(e) {
    e.preventDefault();
    const response = await apiService.post(
      `/settings/delete-account/${user?._id}`
    );
    if (response.status) {
      toast.success("Account deleted successfully!");
      setTimeout(() => {
        localStorage.removeItem("authToken");
        document.cookie = "authToken=; Max-Age=0; path=/; SameSite=Strict";
        dispatch(clearUser());
        window.location.href = "/";
      }, 2000);
    }
  }

  return (
    <>
      <div className="min-h-screen bg-slate-950 p-6">
        <header className="mb-8">
          <div className="mb-4 flex items-center gap-2 text-sm">
            <Link
              href="/"
              className="flex items-center gap-1 text-slate-400 transition-colors hover:text-emerald-400"
            >
              <Home className="h-4 w-4" />
              <span>Dashboard</span>
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-slate-200 font-medium">Settings</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/20 to-teal-400/20 p-[1px]">
                <div className="flex h-full w-full items-center justify-center rounded-xl bg-slate-900/70">
                  <Settings className="h-6 w-6 text-emerald-400" />
                </div>
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-100">
                  Profile & Settings
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Manage your account settings
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/chat"
                className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-2.5 text-sm font-medium text-slate-300 transition-all hover:bg-slate-700/70 hover:border-emerald-500/50 hover:text-emerald-300"
              >
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">Back to Chat</span>
              </Link>

              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-xl bg-slate-700/60 px-4 py-2.5 text-sm font-medium text-slate-300 transition-all hover:bg-slate-600/70 hover:text-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
            </div>
          </div>

          <div className="mt-6 h-px bg-gradient-to-r from-transparent via-slate-700/50 to-transparent"></div>
        </header>

        <div className="mx-auto max-w-4xl space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="h-full w-full rounded-full bg-slate-700 flex items-center justify-center">
                    <User className="h-15 w-15 text-slate-300" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-emerald-500 border-2 border-slate-900"></div>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-100">
                    {user?.full_name}
                  </h2>
                  <p className="text-slate-400">{user?.email}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6">
            <h3 className="mb-6 text-lg font-semibold text-slate-100">
              Account Settings
            </h3>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  <User className="mr-2 inline h-4 w-4" />
                  Full Name
                </label>
                <input
                  onChange={(e) => {
                    handleChange(e);
                  }}
                  name="full_name"
                  type="text"
                  value={form?.full_name}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  <Mail className="mr-2 inline h-4 w-4" />
                  Email
                </label>
                <input
                  type="email"
                  value={form?.email}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  readOnly
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  <PasswordOutlined className="mr-2 inline h-4 w-4" />
                  Password
                </label>
                <input
                  type="password"
                  value={form?.password}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/50 px-4 py-3 text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  readOnly
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={saveChanges}
                className="cursor-pointer rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Save Changes
              </button>

              <button
                onClick={() => setIsChangePasswordModalOpen(true)}
                className="cursor-pointer rounded-xl bg-slate-800 px-6 py-2.5 text-sm font-semibold text-slate-300 transition-colors hover:bg-slate-700"
              >
                Change Password
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-red-800/30 bg-red-950/20 p-6">
            <h3 className="mb-6 text-lg font-semibold text-red-400">
              Danger Zone
            </h3>

            <div className="rounded-xl border border-red-800/50 bg-red-950/30 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-slate-100">Delete Account</p>
                  <p className="mt-1 text-sm text-slate-400">
                    This action is irreversible. All data will be removed.
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    deleteAccount(e);
                  }}
                  className="cursor-pointer flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isChangePasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900/95 backdrop-blur-xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 p-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
                  <Lock className="h-4 w-4 text-emerald-400" />
                </div>
                <h3 className="text-base font-semibold text-slate-100">
                  Change Password
                </h3>
              </div>
              <button
                onClick={() => setIsChangePasswordModalOpen(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-4 mt-4 rounded-lg border border-amber-800/30 bg-amber-950/20 p-3">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <div className="text-xs">
                  <p className="font-medium text-amber-300">Security Notice</p>
                  <p className="text-amber-400/80 mt-0.5">
                    You'll need to sign in again after changing your password.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.old ? "text" : "password"}
                    value={passwordForm.oldPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        oldPassword: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 pr-10 text-sm text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="Enter current password"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((prev) => ({ ...prev, old: !prev.old }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                  >
                    {showPasswords.old ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? "text" : "password"}
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 pr-10 text-sm text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="Enter new password"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((prev) => ({ ...prev, new: !prev.new }))
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors"
                  >
                    {showPasswords.new ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        confirmPassword: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 pr-10 text-sm text-slate-100 placeholder-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    placeholder="Confirm new password"
                  />
                </div>
              </div>
              {passwordForm.newPassword && passwordForm.confirmPassword && (
                <div className="mt-2">
                  <div
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                      passwordErr
                        ? "bg-red-950/30 border border-red-800/30 text-red-300"
                        : "bg-emerald-950/30 border border-emerald-800/30 text-emerald-300"
                    }`}
                  >
                    {passwordErr ? "Passwords do not match" : "Passwords match"}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-800 p-4">
              <button
                onClick={() => {
                  setIsChangePasswordModalOpen(false);
                  setPasswordForm({
                    oldPassword: "",
                    newPassword: "",
                    confirmPassword: "",
                  });
                  setShowPasswords({ old: false, new: false, confirm: false });
                }}
                className="cursor-pointer rounded-lg bg-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 transition-colors hover:bg-slate-600"
              >
                Cancel
              </button>
              <button
                onClick={handleChangePassword}
                disabled={
                  !passwordForm.oldPassword ||
                  !passwordForm.newPassword ||
                  !passwordForm.confirmPassword ||
                  passwordForm.newPassword !== passwordForm.confirmPassword
                }
                className="cursor-pointer flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
