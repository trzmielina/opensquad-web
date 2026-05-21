"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Users, Briefcase, Terminal, BookOpen,
  Sparkles, Settings, LogOut, ChevronRight, Bell,
  TrendingUp, Zap, Clock, BarChart2, Plus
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
      { id: "squads", href: "/squads", icon: Terminal, label: "Squads" },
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
      className="w-64 h-screen flex flex-col bg-[#0a0a0a] border-r border-white/5 shrink-0"
    >
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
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
            <span className="font-bold text-white text-base leading-none">GH Squads</span>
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
                        : "text-gray-500 hover:text-gray-200 hover:bg-white/5 border border-transparent"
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
      <div className="p-3 border-t border-white/5">
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/5 transition-colors group">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-200 truncate">{user.name}</p>
            <p className="text-xs text-gray-600 truncate">{user.role}</p>
          </div>
          <button
            onClick={onLogout}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-gray-600 hover:text-red-400"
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
  return (
    <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-[#0a0a0a]/80 backdrop-blur-md shrink-0">
      <div>
        <h1 className="text-base font-semibold text-white">{title}</h1>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        <button className="relative p-2 text-gray-500 hover:text-gray-300 hover:bg-white/5 rounded-lg transition-colors">
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-500" />
        </button>
        {action && (
          <button
            onClick={action.onClick}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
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
      className="bg-white/3 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-colors"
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
        <div className="h-8 w-16 bg-white/5 rounded-lg animate-pulse mb-1" />
      ) : (
        <p className="text-2xl font-bold text-white mb-1">{value}</p>
      )}
      <p className="text-xs text-gray-500">{label}</p>
    </motion.div>
  );
}
