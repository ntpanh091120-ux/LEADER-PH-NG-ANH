"use client";

import { useState } from "react";
import {
    LayoutDashboard, Package, Settings, ShoppingBag,
    ArrowLeft, Truck, Users, TrendingUp, BarChart3,
    DollarSign, FileText, FolderOpen
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { APP_NAME, APP_VERSION } from "./constants";

import OverviewTab from "./tabs/overview-tab";
import OrdersTab from "./tabs/orders-tab";
import SettingsTab from "./tabs/settings-tab";

const SECTIONS = [
    {
        id: "sale",
        label: "SALE",
        icon: ShoppingBag,
        tabs: [
            { id: "sale-overview", label: "Tổng quan Sale", icon: LayoutDashboard },
            { id: "sale-revenue", label: "Doanh thu", icon: DollarSign },
            { id: "sale-customers", label: "Khách hàng", icon: Users },
            { id: "sale-performance", label: "Hiệu suất", icon: TrendingUp },
        ],
    },
    {
        id: "vandon",
        label: "VẬN ĐƠN",
        icon: Truck,
        tabs: [
            { id: "vd-overview", label: "Tổng quan Vận đơn", icon: LayoutDashboard },
            { id: "vd-orders", label: "Danh sách đơn", icon: Package },
            { id: "vd-reports", label: "Báo cáo", icon: BarChart3 },
            { id: "vd-settings", label: "Cài đặt", icon: Settings },
        ],
    },
];

export default function SaleVandonDashboardShell() {
    const [activeTab, setActiveTab] = useState("sale-overview");

    // Find the active tab label for header
    const allTabs = SECTIONS.flatMap((s) => s.tabs);
    const activeLabel = allTabs.find((t) => t.id === activeTab)?.label || "";

    // Render content based on activeTab
    const renderContent = () => {
        switch (activeTab) {
            case "sale-overview":
                return <OverviewTab />;
            case "vd-overview":
                return <OverviewTab />;
            case "vd-orders":
                return <OrdersTab />;
            case "vd-settings":
                return <SettingsTab />;
            default:
                return (
                    <div className="flex flex-col items-center justify-center py-24">
                        <div className="h-16 w-16 rounded-2xl bg-rose-50 flex items-center justify-center mb-4">
                            <FileText className="h-8 w-8 text-rose-300" />
                        </div>
                        <h4 className="text-base font-semibold text-slate-600 mb-1">
                            {activeLabel}
                        </h4>
                        <p className="text-sm text-slate-400 text-center max-w-xs">
                            Tính năng này sẽ được phát triển sớm. Hãy bảo tôi khi bạn sẵn sàng.
                        </p>
                    </div>
                );
        }
    };

    return (
        <div className="flex h-screen overflow-hidden bg-slate-50">
            {/* Sidebar — Rose/Pink Dark Theme */}
            <aside className="w-64 bg-gradient-to-b from-rose-950 via-rose-900 to-rose-950 flex flex-col shadow-2xl">
                <div className="flex flex-col p-5 border-b border-white/[0.06]">
                    <div className="flex items-center justify-between mb-3">
                        <Link href="/" className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-xs group">
                            <ArrowLeft className="h-3 w-3 group-hover:-translate-x-0.5 transition-transform" /> Trang chủ
                        </Link>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-700 flex items-center justify-center shadow-lg shadow-rose-500/20">
                            <Truck className="h-4 w-4 text-white" />
                        </div>
                        <div>
                            <span className="text-base font-bold text-white tracking-tight">{APP_NAME}</span>
                            <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-semibold text-emerald-400 border border-emerald-500/20">Active</span>
                        </div>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1.5 ml-[42px]">Quản lý vận đơn — do tôi quản lý</span>
                    <span className="text-[10px] text-slate-500 mt-0.5 ml-[42px]">📦 🚚 VND</span>
                </div>

                {/* Sidebar Navigation with 2 Sections */}
                <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                    {SECTIONS.map((section) => (
                        <div key={section.id} className="mb-2">
                            {/* Section Header */}
                            <div className="flex items-center gap-2 px-3 pt-3 pb-1.5">
                                <FolderOpen className="h-3.5 w-3.5 text-rose-400/70" />
                                <span className="text-[10px] font-bold uppercase tracking-widest text-rose-300/60">
                                    {section.label}
                                </span>
                            </div>
                            {/* Section Tabs */}
                            <div className="space-y-0.5">
                                {section.tabs.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => setActiveTab(item.id)}
                                        className={cn(
                                            "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200",
                                            activeTab === item.id
                                                ? "bg-gradient-to-r from-rose-500/20 to-pink-400/10 text-white shadow-lg shadow-rose-500/5 border border-rose-400/20"
                                                : "text-rose-200/60 hover:bg-white/[0.05] hover:text-white"
                                        )}
                                    >
                                        <item.icon className={cn("h-4 w-4", activeTab === item.id ? "text-rose-300" : "")} />
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="p-4 border-t border-white/[0.06]">
                    <div className="text-[10px] text-rose-400/60 font-semibold">{APP_VERSION}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">Hệ thống quản lý vận đơn</div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto bg-gradient-to-br from-slate-50 via-white to-rose-50/30">
                <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200/60 bg-white/70 px-6 backdrop-blur-xl">
                    <h1 className="text-lg font-bold text-slate-800 tracking-tight">
                        {activeLabel}
                    </h1>
                </header>

                <div className="w-full p-6">
                    {renderContent()}
                </div>
            </main>
        </div>
    );
}
