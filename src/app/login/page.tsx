"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M19.6 10.23c0-.68-.06-1.36-.18-2H10v3.79h5.41a4.62 4.62 0 01-2 3.03v2.51h3.22c1.89-1.74 2.97-4.3 2.97-7.33z" fill="#4285F4"/>
      <path d="M10 20c2.7 0 4.97-.9 6.63-2.44l-3.22-2.51c-.9.6-2.04.95-3.41.95-2.62 0-4.84-1.77-5.63-4.14H1.07v2.6A10 10 0 0010 20z" fill="#34A853"/>
      <path d="M4.37 11.86A6 6 0 014.1 10c0-.65.11-1.28.27-1.86V5.54H1.07A10 10 0 000 10c0 1.61.39 3.14 1.07 4.46l3.3-2.6z" fill="#FBBC05"/>
      <path d="M10 3.96c1.47 0 2.8.51 3.84 1.5l2.87-2.87C14.96.9 12.7 0 10 0A10 10 0 001.07 5.54l3.3 2.6C5.16 5.73 7.38 3.96 10 3.96z" fill="#EA4335"/>
    </svg>
  );
}

function LoginContent() {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/dashboard";
  const org = searchParams.get("org");
  const hasError = searchParams.get("error");
  const [errorMsg, setErrorMsg] = useState("");

  const supabase = createClient();

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    let callbackUrl = `${window.location.origin}/auth/callback?redirectTo=${redirectTo}`;
    if (org) {
      callbackUrl += `&org=${org}`;
    }
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: callbackUrl,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });
    // Não precisa de setIsLoading(false) — a página vai redirecionar
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setIsLoading(false);
      return;
    }

    let callbackUrl = `/auth/callback?redirectTo=${redirectTo}`;
    if (org) {
      callbackUrl += `&org=${org}`;
    }
    
    // Como o signInWithPassword não redireciona automaticamente como o OAuth,
    // precisamos redirecionar manualmente para o callback
    window.location.href = callbackUrl;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden bg-[#050505]">
      {/* Background orbs animados */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.25, 0.15] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-15%] left-[-15%] w-[50%] h-[50%] bg-blue-600 rounded-full blur-[140px] pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-violet-600 rounded-full blur-[140px] pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.1, 1], opacity: [0.08, 0.15, 0.08] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        className="absolute top-[40%] left-[40%] w-[30%] h-[30%] bg-cyan-500 rounded-full blur-[120px] pointer-events-none"
      />

      {/* Grid pattern sutil */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
          backgroundSize: "40px 40px",
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="w-full max-w-md px-6 z-10"
      >
        {/* Logo e título */}
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6, type: "spring" }}
            className="inline-flex items-center justify-center mb-6"
          >
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-2xl shadow-blue-500/30">
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                  <path d="M6 8h8v8H6zM18 8h8v8h-8zM6 20h8v4H6zM18 20h8v4h-8z" fill="white" fillOpacity="0.9"/>
                  <path d="M10 12l6 4-6 4" fill="none" stroke="white" strokeWidth="1.5" strokeOpacity="0.6"/>
                </svg>
              </div>
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 blur-md opacity-40" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
          >
            <h1 className="text-3xl font-bold text-white tracking-tight mb-2">
              GH Squads
            </h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              Plataforma de Inteligência Criativa
              <br />
              para squads de alta performance
            </p>
          </motion.div>
        </div>

        {/* Card de login */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl p-8 shadow-2xl"
        >
          {(hasError || errorMsg) && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="mb-6 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center"
            >
              {errorMsg || "Erro ao autenticar. Tente novamente."}
            </motion.div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4 mb-6">
            <div>
              <input
                type="email"
                placeholder="E-mail (acesso MASTER)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50 transition-colors"
                required
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500/50 transition-colors"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || (!email || !password)}
              className="w-full flex items-center justify-center py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Autenticando..." : "Entrar com E-mail"}
            </button>
          </form>

          <div className="flex items-center gap-3 mb-6">
            <div className="h-px flex-1 bg-white/10"></div>
            <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">Ou</span>
            <div className="h-px flex-1 bg-white/10"></div>
          </div>

          <p className="text-center text-gray-400 text-sm mb-4">
            Acesse com sua conta Google corporativa
          </p>

          <motion.button
            onClick={handleGoogleLogin}
            type="button"
            disabled={isLoading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 bg-white text-gray-900 font-semibold rounded-xl hover:bg-gray-50 transition-all duration-200 shadow-lg shadow-black/20 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                className="w-5 h-5 border-2 border-gray-300 border-t-gray-700 rounded-full"
              />
            ) : (
              <GoogleIcon />
            )}
            <span>{isLoading ? "Autenticando..." : "Continuar com Google"}</span>
          </motion.button>

          <div className="mt-6 pt-6 border-t border-white/5">
            <p className="text-center text-gray-600 text-xs">
              Acesso restrito a colaboradores da GH
              <br />
              <span className="text-gray-700">Dúvidas? Entre em contato com o admin.</span>
            </p>
          </div>
        </motion.div>

        {/* Badges de features */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="flex items-center justify-center gap-4 mt-8"
        >
          {["Multi-cliente", "IA Integrada", "Memória Persistente"].map((feat) => (
            <span
              key={feat}
              className="text-xs text-gray-600 flex items-center gap-1.5"
            >
              <span className="w-1 h-1 rounded-full bg-blue-500" />
              {feat}
            </span>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#050505]">
        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
