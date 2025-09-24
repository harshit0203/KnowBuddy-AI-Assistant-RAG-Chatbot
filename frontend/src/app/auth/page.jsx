"use client";
import React, { useEffect, useState } from "react";
import { apiService } from "../api_service";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Home } from "lucide-react";
import { setUser } from "../slices/userSlice";

export default function Page() {
  const dispatch = useDispatch();
  const [showSignUp, setShowSignUp] = useState(false);
  const [passwordMatch, setPasswordMatch] = useState(null);
  const [signUpForm, setSignUpForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
  });
  const [signInForm, setSignInForm] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState({
    signIn: false,
    signUp: false,
  });

  const linesStyle = {
    background:
      "radial-gradient(2px 2px at 20% 30%, rgba(255,255,255,0.25), transparent 60%)," +
      "radial-gradient(2px 2px at 70% 60%, rgba(255,255,255,0.25), transparent 60%)," +
      "linear-gradient(0deg, transparent 0%, transparent 45%, rgba(16,185,129,0.17) 48%, transparent 52%, transparent 100%)," +
      "linear-gradient(0deg, transparent 0%, transparent 70%, rgba(99,102,241,0.16) 73%, transparent 76%, transparent 100%)",
    backgroundSize: "100% 100%, 100% 100%, 100% 160px, 100% 220px",
  };

  const starsStyle = {
    backgroundImage:
      "radial-gradient(circle at 12% 22%, rgba(255,255,255,0.18) 2px, transparent 3px)," +
      "radial-gradient(circle at 68% 32%, rgba(255,255,255,0.16) 2px, transparent 3px)," +
      "radial-gradient(circle at 42% 78%, rgba(255,255,255,0.14) 2px, transparent 3px)",
    backgroundSize: "600px 600px, 700px 700px, 800px 800px",
  };

  useEffect(() => {
    const html = document.documentElement.style;
    const body = document.body.style;
    const prevHtml = html.overflow;
    const prevBody = body.overflow;
    html.overflow = "hidden";
    body.overflow = "hidden";
    return () => {
      html.overflow = prevHtml || "";
      body.overflow = prevBody || "";
    };
  }, []);

  useEffect(() => {
    if (signUpForm.confirm_password === "") {
      setPasswordMatch(null);
    } else {
      setPasswordMatch(signUpForm.password === signUpForm.confirm_password);
    }
  }, [signUpForm.password, signUpForm.confirm_password]);

  const isSignUpDisabled =
    Object.values(signUpForm).some((item) => !item || item === "") ||
    signUpForm.password !== signUpForm.confirm_password;

  const signUp = async () => {
    const response = await apiService.post("/auth/signup", signUpForm);
    if (response.status) {
      toast.success(response.message);
      setShowSignUp(false);
      setSignUpForm({
        full_name: "",
        email: "",
        password: "",
        confirm_password: "",
      });
    }
  };

  const signIn = async (event) => {
    event.preventDefault();

    try {
      const res = await apiService.post("/auth/login", signInForm);

      if (res.status && res.access_token) {
        dispatch(
          setUser({
            user: res.user_data,
            token: res.access_token,
          })
        );

        localStorage.setItem("authToken", res.access_token);

        document.cookie = `authToken=${res.access_token}; path=/; max-age=${
          7 * 24 * 60 * 60
        }; SameSite=Strict; Secure=${location.protocol === "https:"}`;

        toast.success("Logged in successfully!");
        setSignInForm({
          email: "",
          password: "",
        });
        window.location.href = "/dashboard";
      } else {
        toast.error("Login failed: An unexpected response was received.");
      }
    } catch (error) {
      console.error("Login failed:", error.message);
      setSignInForm({
        email: "",
        password: "",
      });
      toast.error(error.message || "An unknown error occurred.");
    }
  };

  return (
    <>
      <div className="relative h-dvh overflow-hidden overscroll-none bg-[#0b1020] text-gray-200">
        <div className="absolute top-4 left-8 md:left-12 z-30 pointer-events-auto">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 rounded-full border border-white/10
                     bg-white/5 px-3 py-1.5 text-sm text-gray-300 backdrop-blur-sm transition
                     hover:text-white hover:border-emerald-400/40 hover:bg-emerald-500/10
                     focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
          >
            <ArrowLeft
              size={16}
              className="transition-transform group-hover:-translate-x-1"
            />
            <Home size={16} className="opacity-80" />
            <span>Back to home</span>
          </Link>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <div className="absolute -top-40 -left-32 w-[720px] h-[720px] rounded-full opacity-30 blur-3xl bg-[radial-gradient(closest-side,#0ea5e9,transparent_70%)]" />
          <div className="absolute -bottom-32 -right-24 w-[760px] h-[760px] rounded-full opacity-30 blur-3xl bg-[radial-gradient(closest-side,#10b981,transparent_70%)]" />
          <div className="absolute top-1/4 right-1/4 w-[600px] h-[600px] rounded-full opacity-25 blur-[90px] bg-[radial-gradient(closest-side,#8b5cf6,transparent_70%)]" />
          <div
            className="absolute inset-0 mix-blend-screen opacity-[0.35]"
            style={linesStyle}
          />
          <div className="absolute inset-0 opacity-[0.35]" style={starsStyle} />
        </div>

        <div className="relative z-10 h-full max-w-7xl mx-auto px-6 lg:px-10">
          <div className="h-full grid grid-cols-1 lg:grid-cols-2 gap-10 items-center pl-24 sm:pl-28 md:pl-36 lg:pl-44">
            <div className="flex justify-center lg:justify-start w-full">
              <div
                className="relative w-full max-w-xl"
                style={{ perspective: "1200px", perspectiveOrigin: "50% 50%" }}
              >
                <div
                  className="relative h-[560px] w-full transition-transform duration-700 ease-out will-change-transform"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: showSignUp
                      ? "rotateY(-180deg)"
                      : "rotateY(0deg)",
                  }}
                >
                  <div
                    className="absolute inset-0 px-6 py-6 rounded-[28px] border border-white/10 bg-white/[0.05] backdrop-blur-xl shadow-[0_0_100px_rgba(16,185,129,0.15),0_0_80px_rgba(59,130,246,0.08)]"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <div className="pointer-events-none absolute inset-0 rounded-[28px] bg-gradient-to-b from-white/[0.06] via-white/[0.03] to-transparent" />
                    <div className="relative">
                      <div className="flex items-center gap-4 mb-6">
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

                      <h2 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-sky-400 via-emerald-400 to-lime-400 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(34,197,94,0.4)] tracking-tight">
                        Welcome Back
                      </h2>
                      <p className="mt-2 text-gray-400">
                        Sign in to continue chatting with your documents.
                      </p>

                      <label className="block mt-8">
                        <input
                          value={signInForm?.email}
                          onChange={(e) => {
                            setSignInForm({
                              ...signInForm,
                              email: e.target.value,
                            });
                          }}
                          type="email"
                          placeholder="Email address"
                          className="w-full h-12 rounded-xl bg-[#0f172a]/80 text-gray-200 placeholder-gray-400 px-4
                                   border border-white/10 ring-1 ring-white/10 focus:border-emerald-400/60 focus:ring-emerald-400/40
                                   focus:outline-none transition-colors"
                        />
                      </label>

                      <label className="block mt-4 relative">
                        <input
                          value={signInForm?.password}
                          onChange={(e) =>
                            setSignInForm({
                              ...signInForm,
                              password: e.target.value,
                            })
                          }
                          type={showPassword.signIn ? "text" : "password"}
                          placeholder="Password"
                          className="w-full h-12 rounded-xl bg-[#0f172a]/80 text-gray-200 placeholder-gray-400 px-4 pr-10
                     border border-white/10 ring-1 ring-white/10 focus:border-emerald-400/60 focus:ring-emerald-400/40
                     focus:outline-none transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((prev) => ({
                              ...prev,
                              signIn: !prev.signIn,
                            }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
                        >
                          {showPassword.signIn ? (
                            <EyeOff size={20} />
                          ) : (
                            <Eye size={20} />
                          )}
                        </button>
                      </label>

                      <button
                        onClick={(event) => {
                          signIn(event);
                        }}
                        disabled={Object.values(signInForm).some(
                          (item) => !item || item === ""
                        )}
                        className={`mt-5 w-full h-12 rounded-xl font-medium transition-all
                        ${
                          Object.values(signInForm).some(
                            (item) => !item || item === ""
                          )
                            ? "bg-gray-700/60 text-gray-400 cursor-default opacity-60 shadow-inner border border-gray-600/40"
                            : "cursor-pointer bg-gradient-to-r from-emerald-400 to-teal-500 text-[#0b1020] shadow-[0_10px_30px_-10px_rgba(16,185,129,0.7)] hover:from-emerald-300 hover:to-teal-400"
                        }`}
                      >
                        Sign In
                      </button>

                      <div className="mt-6 text-center text-sm text-gray-400">
                        Don’t have an account?{" "}
                        <button
                          onClick={() => setShowSignUp(true)}
                          className="cursor-pointer text-amber-300 hover:text-amber-200 transition-colors"
                        >
                          Sign Up
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    className="absolute inset-0 px-6 py-6 rounded-[28px] border border-white/10 bg-white/[0.05] backdrop-blur-xl shadow-[0_0_100px_rgba(16,185,129,0.15),0_0_80px_rgba(59,130,246,0.08)]"
                    style={{
                      transform: "rotateY(180deg)",
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <div className="pointer-events-none absolute inset-0 rounded-[28px] bg-gradient-to-b from-white/[0.06] via-white/[0.03] to-transparent" />
                    <div className="relative">
                      <div className="flex items-center gap-4 mb-6">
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

                      <h2 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-sky-400 via-emerald-400 to-lime-400 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(34,197,94,0.4)] tracking-tight">
                        Create Account
                      </h2>
                      <p className="mt-2 text-gray-400">
                        Join us and unlock AI-powered features.
                      </p>

                      <label className="block mt-6">
                        <input
                          value={signUpForm?.full_name}
                          onChange={(e) => {
                            setSignUpForm({
                              ...signUpForm,
                              full_name: e.target.value,
                            });
                          }}
                          type="text"
                          placeholder="Full Name"
                          className="w-full h-12 rounded-xl bg-[#0f172a]/80 text-gray-200 placeholder-gray-400 px-4
                                   border border-white/10 ring-1 ring-white/10 focus:border-emerald-400/60 focus:ring-emerald-400/40
                                   focus:outline-none transition-colors"
                        />
                      </label>

                      <label className="block mt-3">
                        <input
                          value={signUpForm?.email}
                          onChange={(e) => {
                            setSignUpForm({
                              ...signUpForm,
                              email: e.target.value,
                            });
                          }}
                          type="email"
                          placeholder="Email Address"
                          className="w-full h-12 rounded-xl bg-[#0f172a]/80 text-gray-200 placeholder-gray-400 px-4
                                                    border border-white/10 ring-1 ring-white/10 focus:border-emerald-400/60 focus:ring-emerald-400/40
                                                    focus:outline-none transition-colors"
                        />
                      </label>

                      <label className="block mt-4 relative">
                        <input
                          value={signUpForm?.password}
                          onChange={(e) =>
                            setSignUpForm({
                              ...signUpForm,
                              password: e.target.value,
                            })
                          }
                          type={showPassword.signUp ? "text" : "password"}
                          placeholder="Password"
                          className="w-full h-12 rounded-xl bg-[#0f172a]/80 text-gray-200 placeholder-gray-400 px-4 pr-10
                                                    border border-white/10 ring-1 ring-white/10 focus:border-emerald-400/60 focus:ring-emerald-400/40
                                                    focus:outline-none transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((prev) => ({
                              ...prev,
                              signUp: !prev.signUp,
                            }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
                        >
                          {showPassword.signUp ? (
                            <EyeOff size={20} />
                          ) : (
                            <Eye size={20} />
                          )}
                        </button>
                      </label>

                      <label className="block mt-3">
                        <input
                          value={signUpForm?.confirm_password}
                          onChange={(e) => {
                            setSignUpForm({
                              ...signUpForm,
                              confirm_password: e.target.value,
                            });
                          }}
                          type="password"
                          placeholder="Confirm Password"
                          className="w-full h-12 rounded-xl bg-[#0f172a]/80 text-gray-200 placeholder-gray-400 px-4
                                   border border-white/10 ring-1 ring-white/10 focus:border-emerald-400/60 focus:ring-emerald-400/40
                                   focus:outline-none transition-colors"
                        />
                      </label>
                      {passwordMatch === false && (
                        <p className="text-sm text-red-500 mt-1">
                          Passwords do not match
                        </p>
                      )}
                      {passwordMatch === true && (
                        <p className="text-sm text-emerald-400 mt-1">
                          Passwords match
                        </p>
                      )}

                      <button
                        onClick={() => {
                          signUp();
                        }}
                        disabled={isSignUpDisabled}
                        className={`mt-4 w-full h-12 rounded-xl font-medium transition-all
                                                        ${
                                                          isSignUpDisabled
                                                            ? "bg-gray-700/60 text-gray-400 cursor-default opacity-60 shadow-inner border border-gray-600/40"
                                                            : "cursor-pointer bg-gradient-to-r from-emerald-400 to-teal-500 text-[#0b1020] shadow-[0_10px_30px_-10px_rgba(16,185,129,0.7)] hover:from-emerald-300 hover:to-teal-400"
                                                        }`}
                      >
                        Sign Up
                      </button>

                      <div className="mt-4 text-center text-sm text-emerald-300/90">
                        Already have an account?{" "}
                        <button
                          onClick={() => setShowSignUp(false)}
                          className="cursor-pointer text-amber-300 hover:text-amber-200 transition-colors"
                        >
                          Sign In
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pointer-events-none absolute inset-0 rounded-[30px] ring-1 ring-white/10" />
              </div>
            </div>

            <div className="hidden lg:block" />
          </div>
        </div>
      </div>
    </>
  );
}
