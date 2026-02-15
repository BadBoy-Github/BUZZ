import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

function Login({ onSwitchToRegister }) {
  const { login, loading, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!email.trim() || !password) {
      setLocalError("Please fill in all fields");
      return;
    }

    setSubmitting(true);
    const result = await login(email.trim(), password);
    if (!result.success) {
      setLocalError(result.error || "Login failed");
    }
    setSubmitting(false);
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4">
      {/* Glass card */}
      <div className="glass rounded-3xl p-8 w-full max-w-md animate-fade-in">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4 animate-pulse-glow overflow-hidden">
            <img
              src="/logo w.svg"
              alt="Logo"
              className="w-full h-full object-contain p-1"
            />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
          <p className="text-white/60 text-center">
            Sign in to continue to your chats
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {displayError && (
            <div className="bg-red-500/20 border border-red-500/30 text-red-300 px-4 py-3 rounded-xl text-sm">
              {displayError}
            </div>
          )}

          <div>
            <input
              type="email"
              className="w-full px-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:border-[#00a6f4] focus:bg-white/10 transition-all"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting || loading}
              autoComplete="email"
              autoFocus
            />
          </div>

          <div>
            <input
              type="password"
              className="w-full px-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:border-[#00a6f4] focus:bg-white/10 transition-all"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting || loading}
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || loading}
            className="w-full py-3.5 bg-[#00a6f4] text-white font-semibold rounded-xl hover:bg-[#0095d8] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#00a6f4]/25 hover:shadow-[#00a6f4]/40"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Signing in...
              </span>
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-white/50">
            Don't have an account?{" "}
            <button
              type="button"
              onClick={onSwitchToRegister}
              disabled={submitting || loading}
              className="text-[#00a6f4] hover:text-[#33b8f7] font-medium transition-colors"
            >
              Sign Up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
