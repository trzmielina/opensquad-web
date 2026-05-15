"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Terminal, Bot, Settings, LogOut, Database, Plus, BookOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { SquadTerminal } from "@/components/SquadTerminal";
import { CreateSquad } from "@/components/CreateSquad";
import { MyAgents } from "@/components/MyAgents";
import { MemoryRag } from "@/components/MemoryRag";
import { SkillsCatalog } from "@/components/SkillsCatalog";
import { SettingsConfig } from "@/components/SettingsConfig";

export default function DashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("executar");

  const handleLogout = () => {
    router.push("/login");
  };

  const menuItems = [
    { id: "executar", icon: Terminal, label: "Executar Squad" },
    { id: "criar", icon: Plus, label: "Criar Squad" },
    { id: "agentes", icon: Bot, label: "Meus Agentes" },
    { id: "memoria", icon: Database, label: "Memória / RAG" },
    { id: "skills", icon: BookOpen, label: "Catálogo de Skills" },
    { id: "config", icon: Settings, label: "Configurações" },
  ];

  return (
    <div className="min-h-screen flex bg-white">
      {/* Sidebar */}
      <motion.aside
        initial={{ x: -250 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-64 border-r border-gray-200 bg-white/50 backdrop-blur-xl flex flex-col"
      >
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Terminal className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-wide text-gray-900">OpenSquad</span>
        </div>

        <nav className="flex-1 py-6 px-3 space-y-2">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4 px-3">
            Menu Principal
          </div>
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                activeTab === item.id
                  ? "bg-blue-50 text-blue-600 border border-blue-200"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100 border border-transparent"
              }`}
            >
              <item.icon className={`w-5 h-5 ${activeTab === item.id ? "text-blue-600" : ""}`} />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium text-sm">Sair</span>
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-100/50 rounded-full blur-[150px] pointer-events-none" />
        
        {/* Top Header */}
        <header className="h-16 border-b border-gray-200 flex items-center justify-between px-8 bg-white/20 backdrop-blur-md z-10">
          <h2 className="text-xl font-semibold text-gray-900">{menuItems.find(m => m.id === activeTab)?.label || "Dashboard"}</h2>
          <div className="flex items-center gap-4">
            <div className="px-3 py-1 rounded-full bg-green-100 border border-green-200 text-green-700 text-xs font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              Sistema Online
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 relative z-10 flex flex-col">
          {activeTab === "executar" && (
            <>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
              >
                {/* Stat Cards */}
                <div className="bg-white p-6 border border-gray-200 shadow-sm rounded-xl border-t-4 border-t-blue-500">
                  <h3 className="text-gray-500 text-sm font-medium mb-2">Squads Ativos</h3>
                  <p className="text-3xl font-bold text-gray-900">4</p>
                </div>
                <div className="bg-white p-6 border border-gray-200 shadow-sm rounded-xl border-t-4 border-t-purple-500">
                  <h3 className="text-gray-500 text-sm font-medium mb-2">Execuções Hoje</h3>
                  <p className="text-3xl font-bold text-gray-900">12</p>
                </div>
                <div className="bg-white p-6 border border-gray-200 shadow-sm rounded-xl border-t-4 border-t-emerald-500">
                  <h3 className="text-gray-500 text-sm font-medium mb-2">Tokens Consumidos</h3>
                  <p className="text-3xl font-bold text-gray-900">14.5k</p>
                </div>
              </motion.div>

              {/* Main Action Area: Terminal */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="flex-1 flex flex-col min-h-0"
              >
                <SquadTerminal />
              </motion.div>
            </>
          )}

          {activeTab === "criar" && <CreateSquad />}
          {activeTab === "agentes" && <MyAgents />}
          {activeTab === "memoria" && <MemoryRag />}
          {activeTab === "skills" && <SkillsCatalog />}
          {activeTab === "config" && <SettingsConfig />}
        </div>
      </main>
    </div>
  );
}
