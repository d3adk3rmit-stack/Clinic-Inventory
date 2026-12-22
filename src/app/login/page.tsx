"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setLoading(false);
      setError("Unable to reach the server. Please try again.");
    }
  }

  return (
    <div
      className="fixed inset-0 flex items-center justify-center overflow-y-auto bg-[#061317] bg-cover bg-center p-4 sm:p-6"
      style={{
        backgroundImage: `linear-gradient(rgba(4, 13, 16, 0.52), rgba(4, 13, 16, 0.62)), url('/login-bg.jpg')`,
      }}
    >
      {/* Main Split Card */}
      <div className="relative z-10 grid w-full max-w-[960px] grid-cols-1 overflow-hidden rounded-[28px] bg-white p-2.5 shadow-2xl shadow-black/50 sm:p-3 lg:grid-cols-2">
        {/* Left Feature Panel */}
        <div
          className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[20px] bg-[#07191e] bg-cover bg-center p-7 text-white sm:p-9 lg:min-h-[540px]"
          style={{
            backgroundImage: `linear-gradient(160deg, rgba(7, 25, 30, 0.35) 0%, rgba(4, 13, 16, 0.72) 100%), url('/login-bg.jpg')`,
          }}
        >
          {/* Top-left Logo */}
          <div className="relative z-10 flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Clinic Inventory Logo"
              className="h-9 w-9 rounded-lg bg-white/95 object-contain p-1 shadow-sm"
            />
            <span className="text-sm font-extrabold tracking-wider text-white uppercase">
              Clinic Inventory
            </span>
          </div>

          {/* Bottom-left Headline & Copy */}
          <div className="relative z-10 mt-12 max-w-[330px] lg:mt-0">
            <h2 className="text-3xl leading-[1.08] font-extrabold tracking-tight text-white uppercase sm:text-[34px]">
              Smarter
              <br />
              Inventory
              <br />
              Control!
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-slate-200/90 sm:text-[13px]">
              Log in to monitor stock levels, track near-expiry batches, and
              manage real-time low-stock alerts across your clinic.
            </p>
            <p className="mt-4 text-xs font-medium text-teal-200/80">
              Your clinic operations start here.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-[340px]">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-[26px]">
              Welcome Back
            </h1>
            <p className="mt-1.5 text-xs text-slate-500 sm:text-[13px]">
              Welcome back! Please enter your staff details.
            </p>

            {error && (
              <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0B434E] focus:ring-2 focus:ring-[#0B434E]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#0B434E] focus:ring-2 focus:ring-[#0B434E]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5 text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#0B434E] focus:ring-[#0B434E]"
                  />
                  <span>Remember me</span>
                </label>
                <span className="font-semibold text-[#0B434E]">
                  Staff Portal
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B434E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#08353E] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
