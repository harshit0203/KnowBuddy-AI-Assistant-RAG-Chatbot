import React from "react";
import { Brain, MessageSquare, Search, FileText } from "lucide-react";

const Loader = ({
  variant = "brain",
  size = "md",
  message = "loading",
  showMessage = true,
  className = "",
}) => {
  const sizes = {
    sm: { spinner: "h-4 w-4", text: "text-xs", container: "gap-2" },
    md: { spinner: "h-6 w-6", text: "text-sm", container: "gap-3" },
    lg: { spinner: "h-8 w-8", text: "text-base", container: "gap-4" },
    xl: { spinner: "h-12 w-12", text: "text-lg", container: "gap-4" },
  };

  const currentSize = sizes[size];

  const variants = {
    default: (
      <svg
        className={`animate-spin ${currentSize.spinner} text-emerald-400`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
        />
      </svg>
    ),

    brain: (
      <div className="relative">
        <Brain
          className={`${currentSize.spinner} text-emerald-400 animate-pulse`}
          strokeWidth={1.5}
        />
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400/20 to-teal-400/20 animate-ping" />
      </div>
    ),

    document: (
      <div className="relative">
        <FileText
          className={`${currentSize.spinner} text-teal-400 animate-bounce`}
          strokeWidth={1.5}
        />
        <div className="absolute -top-1 -right-1 h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
      </div>
    ),

    chat: (
      <div className="relative">
        <MessageSquare
          className={`${currentSize.spinner} text-emerald-400 animate-pulse`}
          strokeWidth={1.5}
        />
        <div className="absolute inset-0 animate-ping">
          <div className="h-full w-full rounded-lg bg-gradient-to-r from-emerald-400/10 to-teal-400/10" />
        </div>
      </div>
    ),

    search: (
      <div className="relative">
        <Search
          className={`${currentSize.spinner} text-teal-400 animate-spin`}
          strokeWidth={1.5}
        />
        <div className="absolute inset-0 animate-pulse">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-teal-400/20 to-emerald-400/20" />
        </div>
      </div>
    ),

    dots: (
      <div className="flex space-x-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`${
              size === "sm" ? "h-2 w-2" : size === "lg" ? "h-4 w-4" : "h-3 w-3"
            } bg-gradient-to-r from-emerald-400 to-teal-400 rounded-full animate-bounce`}
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    ),

    pulse: (
      <div className={`relative ${currentSize.spinner}`}>
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 animate-ping opacity-40" />
        <div className="relative rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 h-full w-full animate-pulse" />
      </div>
    ),

    neural: (
      <div className="relative">
        <svg
          className={`${currentSize.spinner} text-emerald-400 animate-spin`}
          viewBox="0 0 24 24"
          fill="none"
        >
          <circle
            cx="12"
            cy="12"
            r="3"
            fill="currentColor"
            className="animate-pulse"
          />
          <circle cx="6" cy="6" r="2" fill="currentColor" opacity="0.7" />
          <circle cx="18" cy="6" r="2" fill="currentColor" opacity="0.7" />
          <circle cx="6" cy="18" r="2" fill="currentColor" opacity="0.7" />
          <circle cx="18" cy="18" r="2" fill="currentColor" opacity="0.7" />
          <line
            x1="9"
            y1="9"
            x2="6"
            y2="6"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.5"
          />
          <line
            x1="15"
            y1="9"
            x2="18"
            y2="6"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.5"
          />
          <line
            x1="9"
            y1="15"
            x2="6"
            y2="18"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.5"
          />
          <line
            x1="15"
            y1="15"
            x2="18"
            y2="18"
            stroke="currentColor"
            strokeWidth="1"
            opacity="0.5"
          />
        </svg>
      </div>
    ),
  };

  const aiMessages = {
    thinking: "AI is thinking...",
    processing: "Processing your request...",
    analyzing: "Analyzing documents...",
    searching: "Searching knowledge base...",
    generating: "Generating response...",
    understanding: "Understanding context...",
    retrieving: "Retrieving information...",
    computing: "Computing answer...",
    loading: "Preparing...",
  };

  const displayMessage = aiMessages[message] || message;

  return (
    <div
      className={`flex items-center justify-center ${currentSize.container} ${className}`}
    >
      {variants[variant] || variants.default}

      {showMessage && (
        <span
          className={`font-medium text-slate-300 ${currentSize.text} animate-pulse`}
        >
          {displayMessage}
        </span>
      )}
    </div>
  );
};

export default Loader;
