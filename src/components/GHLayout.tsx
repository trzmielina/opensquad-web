"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Users, Briefcase, Terminal, BookOpen,
  Sparkles, Settings, LogOut, ChevronRight, Bell,
  TrendingUp, Zap, Clock, BarChart2, Plus, Sun, Moon, Check
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

const navGroups = [
  {
    label: "Principal",
    items: [
      { id: "dashboard", href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { id: "clientes", href: "/clientes", icon: Briefcase, label: "Clientes" },
    ],
  },
  {
    label: "Operação",
    items: [
      { id: "squads-gestao", href: "/squads/gestao", icon: Users, label: "Gestão de Squads" },
      { id: "squads-terminal", href: "/squads", icon: Terminal, label: "Terminal IA" },
      { id: "agentes", href: "/agentes", icon: Sparkles, label: "Agentes IA" },
      { id: "skills", href: "/skills", icon: BookOpen, label: "Skills" },
      { id: "biblioteca", href: "/biblioteca", icon: BarChart2, label: "Biblioteca" },
    ],
  },
  {
    label: "Gestão",
    items: [
      { id: "colaboradores", href: "/colaboradores", icon: Users, label: "Colaboradores" },
      { id: "config", href: "/config", icon: Settings, label: "Configurações" },
    ],
  },
];

interface SidebarProps {
  user: { name: string; email: string; avatar?: string; role: string };
  onLogout: () => void;
}

export function GHSidebar({ user, onLogout }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <motion.aside
      initial={{ x: -280 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-64 h-screen flex flex-col bg-card border-r border-border-color shrink-0 transition-colors duration-300"
    >
      {/* Logo */}
      <div className="p-5 border-b border-border-color transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
                <path d="M6 8h8v8H6zM18 8h8v8h-8zM6 20h8v4H6zM18 20h8v4h-8z" fill="white" fillOpacity="0.9"/>
              </svg>
            </div>
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 blur opacity-30" />
          </div>
          <div>
            <span className="font-bold text-foreground text-base leading-none">GH Squads</span>
            <p className="text-[10px] text-gray-500 mt-0.5 uppercase tracking-wider">Creative Intelligence</p>
          </div>
        </div>
      </div>

      {/* Navegação */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="text-[10px] uppercase tracking-widest text-gray-600 font-semibold px-3 mb-2">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <button
                    key={item.id}
                    onClick={() => router.push(item.href)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                      isActive
                        ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        : "text-gray-500 hover:text-foreground hover:bg-foreground/5 border border-transparent"
                    }`}
                  >
                    <item.icon className={`w-4 h-4 shrink-0 ${isActive ? "text-blue-400" : "text-gray-600 group-hover:text-gray-400"}`} />
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="active-indicator"
                        className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Profile */}
      <div className="p-3 border-t border-border-color transition-colors duration-300">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-foreground/5 transition-colors group">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
            <p className="text-xs text-gray-600 truncate">{user.role}</p>
          </div>
          <button
            onClick={onLogout}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-gray-600 hover:text-red-400 cursor-pointer"
            title="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.aside>
  );
}

interface TopBarProps {
  title: string;
  subtitle?: string;
  action?: { label: string; onClick: () => void };
}

export function GHTopBar({ title, subtitle, action }: TopBarProps) {
  const [theme, setTheme] = useState<string>("dark");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("opensquad-theme") || "dark";
      setTheme(savedTheme);
      
      const handleThemeSync = () => {
        setTheme(localStorage.getItem("opensquad-theme") || "dark");
      };
      window.addEventListener("opensquad-theme-change", handleThemeSync);
      return () => {
        window.removeEventListener("opensquad-theme-change", handleThemeSync);
      };
    }
  }, []);

  const changeTheme = (newTheme: string) => {
    setTheme(newTheme);
    setIsDropdownOpen(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("opensquad-theme", newTheme);
      document.documentElement.setAttribute("data-theme", newTheme);
      
      window.dispatchEvent(new Event("opensquad-theme-change"));

      if (newTheme === "light") {
        document.documentElement.classList.add("light");
        document.documentElement.classList.remove("dark");
      } else {
        document.documentElement.classList.add("dark");
        document.documentElement.classList.remove("light");
      }
    }
  };

  return (
    <header className="h-16 border-b border-border-color flex items-center justify-between px-8 bg-card/80 backdrop-blur-md shrink-0 transition-colors duration-300">
      <div>
        <h1 className="text-base font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {/* Theme Picker Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="p-2 text-gray-500 hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors flex items-center justify-center cursor-pointer relative"
            title="Alterar Tema"
          >
            {theme === "light" && <Sun className="w-4 h-4 text-amber-500" />}
            {theme === "dark" && <Moon className="w-4 h-4 text-blue-400" />}
            {theme === "neon" && <Sparkles className="w-4 h-4 text-purple-400 text-glow" />}
          </button>

          <AnimatePresence>
            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsDropdownOpen(false)}
                />
                
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 mt-2 w-48 rounded-xl border border-border-color bg-card/95 backdrop-blur-xl p-1.5 shadow-2xl z-50 flex flex-col gap-0.5"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                    Tema da Aplicação
                  </div>

                  <button
                    onClick={() => changeTheme("light")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                      theme === "light"
                        ? "bg-amber-500/10 text-amber-500"
                        : "text-gray-400 hover:text-foreground hover:bg-foreground/5"
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Claro</span>
                    {theme === "light" && <Check className="w-3.5 h-3.5 ml-auto text-amber-500" />}
                  </button>

                  <button
                    onClick={() => changeTheme("dark")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                      theme === "dark"
                        ? "bg-blue-500/10 text-blue-400"
                        : "text-gray-400 hover:text-foreground hover:bg-foreground/5"
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Escuro (Sleek)</span>
                    {theme === "dark" && <Check className="w-3.5 h-3.5 ml-auto text-blue-400" />}
                  </button>

                  <button
                    onClick={() => changeTheme("neon")}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                      theme === "neon"
                        ? "bg-purple-500/10 text-purple-400"
                        : "text-gray-400 hover:text-foreground hover:bg-foreground/5"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Neon Cyber</span>
                    {theme === "neon" && <Check className="w-3.5 h-3.5 ml-auto text-purple-400" />}
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Notificações */}
        <button className="relative p-2 text-gray-500 hover:text-foreground hover:bg-foreground/5 rounded-lg transition-colors cursor-pointer">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-500" />
        </button>
        {action && (
          <button
            onClick={action.onClick}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {action.label}
          </button>
        )}
      </div>
    </header>
  );
}

// Stat Card reutilizável
interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color: string;
  trend?: string;
  loading?: boolean;
}

export function StatCard({ label, value, icon: Icon, color, trend, loading }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border-color rounded-2xl p-5 hover:border-primary/20 transition-colors duration-300"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
            <TrendingUp className="w-3 h-3" />
            {trend}
          </div>
        )}
      </div>
      {loading ? (
        <div className="h-8 w-16 bg-foreground/5 rounded-lg animate-pulse mb-1" />
      ) : (
        <p className="text-2xl font-bold text-foreground mb-1">{value}</p>
      )}
      <p className="text-xs text-muted">{label}</p>
    </motion.div>
  );
}
