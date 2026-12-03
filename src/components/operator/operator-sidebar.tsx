"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Megaphone,
  History,
  FileText,
  Settings,
  User,
  Monitor,
} from "lucide-react";

interface OperatorSidebarProps {
  operatorName?: string;
  counterCode?: string;
}

export function OperatorSidebar({
  operatorName = "Petugas Loket 1",
  counterCode = "1",
}: OperatorSidebarProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "Antrian",
      href: "/dashboard",
      icon: Megaphone,
      active: pathname === "/dashboard",
    },
    {
      label: "Riwayat",
      href: "/dashboard/history",
      icon: History,
      active: pathname === "/dashboard/history",
    },
    {
      label: "Laporan",
      href: "/dashboard/reports",
      icon: FileText,
      active: pathname === "/dashboard/reports",
    },
    {
      label: "Pengaturan",
      href: "/admin",
      icon: Settings,
      active: pathname === "/admin",
    },
  ];

  return (
    <aside className="w-64 bg-[#0c2340] text-white flex flex-col justify-between shrink-0 min-h-screen border-r border-slate-800 select-none shadow-xl">
      {/* Top Section: App Branding */}
      <div>
        <div className="p-6 border-b border-slate-800/80 flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-2xl text-white shadow-md shadow-blue-500/20">
            +
          </div>
          <div>
            <h1 className="font-extrabold text-base tracking-tight leading-tight text-white">
              SIMRS RSUD
            </h1>
            <p className="text-xs text-blue-300 font-medium tracking-wide">
              Pemanggilan Antrian
            </p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-4 space-y-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  item.active
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 font-bold"
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                }`}
              >
                <Icon className={`w-5 h-5 ${item.active ? "text-white" : "text-slate-400"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 border-t border-slate-800/80 my-2">
            <Link
              href={`/display/TV-${counterCode}`}
              target="_blank"
              className="flex items-center space-x-3.5 px-4 py-3 rounded-xl text-sm font-semibold text-amber-300 hover:bg-amber-500/10 transition duration-150"
            >
              <Monitor className="w-5 h-5 text-amber-400" />
              <span>Buka Layar TV</span>
            </Link>
          </div>
        </nav>
      </div>

      {/* Bottom Section: Operator Profile */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-900/40">
        <div className="flex items-center space-x-3 p-2 rounded-xl bg-slate-800/50 border border-slate-700/50">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-slate-300 font-bold">
            <User className="w-5 h-5 text-slate-300" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white truncate">{operatorName}</p>
            <p className="text-xs text-slate-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              Operator Loket {counterCode}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

