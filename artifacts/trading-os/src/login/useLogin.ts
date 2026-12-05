import { useEffect, useRef, useState } from "react";
import {
  getAuthPersistence,
  login,
  register,
  requestPasswordReset,
  setAuthPersistence,
  supabase,
} from "../api";
export function useLogin(
  onConfirmed: () => Promise<void>,
  onPending: (pending: boolean) => void,
) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(getAuthPersistence);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    try {
      setEmail(localStorage.getItem("tradex_remembered_email") || "");
    } catch {}
    return () => {
      active.current = false;
    };
  }, []);
  const submit = async () => {
    if (lock.current) return;
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 6
    ) {
      setError(
        "Enter a valid email address and a password of at least 6 characters.",
      );
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    onPending(true);
    try {
      setAuthPersistence(remember);
      if (mode === "login") {
        await login(email.trim().toLowerCase(), password);
        try {
          if (remember)
            localStorage.setItem(
              "tradex_remembered_email",
              email.trim().toLowerCase(),
            );
          else localStorage.removeItem("tradex_remembered_email");
        } catch {}
      } else await register(email.trim().toLowerCase(), password);
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!active.current) return;
      if (data.session) {
        setSuccess(true);
        await onConfirmed();
      } else
        setNotice("Check your email to confirm your account, then sign in.");
    } catch (cause) {
      if (active.current) {
        const status = (cause as { status?: number })?.status;
        setError(
          status === 429
            ? "Too many attempts. Please wait before trying again."
            : "Unable to sign in. Check your details and try again.",
        );
      }
    } finally {
      lock.current = false;
      onPending(false);
      if (active.current) setBusy(false);
    }
  };
  const reset = async () => {
    if (lock.current) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter your email address first.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await requestPasswordReset(email.trim().toLowerCase());
      if (active.current)
        setNotice(
          "If this address has an account, you’ll receive a password reset email.",
        );
    } catch {
      if (active.current)
        setError("Could not send the reset request. Please try again later.");
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  };
  return {
    mode,
    setMode,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    setShowPassword,
    remember,
    setRemember,
    busy,
    success,
    error,
    notice,
    submit,
    reset,
    setError,
    setNotice,
  };
}
