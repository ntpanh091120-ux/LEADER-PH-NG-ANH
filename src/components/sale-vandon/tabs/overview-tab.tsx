"use client";

import { Package, Truck, CheckCircle, Clock, AlertTriangle, TrendingUp } from "lucide-react";

const STAT_CARDS = [
    {
        label: "Tổng đơn",
        value: "—",
        icon: Package,
        color: "text-rose-600",
        bg: "bg-rose-50",
        border: "border-rose-200/60",
        description: "Chờ tích hợp POS",
    },
    {
        label: "Đang xử lý",
        value: "—",
        icon: Clock,
        color: "text-amber-600",
        bg: "bg-amber-50",
        border: "border-amber-200/60",
        description: "Đơn chưa giao",
    },
    {
        label: "Đang giao",
        value: "—",
        icon: Truck,
        color: "text-blue-600",
        bg: "bg-blue-50",
        border: "border-blue-200/60",
        description: "Đang vận chuyển",
    },
    {
        label: "Đã giao",
        value: "—",
        icon: CheckCircle,
        color: "text-emerald-600",
        bg: "bg-emerald-50",
        border: "border-emerald-200/60",
        description: "Giao thành công",
    },
    {
        label: "Hoàn hàng",
        value: "—",
        icon: AlertTriangle,
        color: "text-red-600",
        bg: "bg-red-50",
        border: "border-red-200/60",
        description: "Đơn bị hoàn",
    },
    {
        label: "Tỉ lệ giao",
        value: "—",
        icon: TrendingUp,
        color: "text-violet-600",
        bg: "bg-violet-50",
        border: "border-violet-200/60",
        description: "Tỉ lệ giao thành công",
    },
];

export default function OverviewTab() {
    return (
        <div className="space-y-6">
            {/* Welcome banner */}
            <div className="rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 p-6 text-white shadow-lg shadow-rose-200/40">
                <h2 className="text-xl font-bold mb-1">👋 Xin chào! SALE - VẬN ĐƠN</h2>
                <p className="text-rose-100/80 text-sm">
                    Dashboard quản lý vận đơn. Quy trình POS sẽ được tích hợp ở đây.
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {STAT_CARDS.map((stat) => (
                    <div
                        key={stat.label}
                        className={`rounded-xl border ${stat.border} ${stat.bg} p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}
                    >
                        <div className="flex items-center gap-2 mb-3">
                            <div className={`h-8 w-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                            </div>
                        </div>
                        <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                        <p className="text-xs font-semibold text-slate-600 mt-0.5">{stat.label}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{stat.description}</p>
                    </div>
                ))}
            </div>

            {/* Placeholder sections */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-slate-200/60 bg-white p-6">
                    <h3 className="text-sm font-bold text-slate-800 mb-4">📊 Biểu đồ vận đơn</h3>
                    <div className="flex items-center justify-center h-48 rounded-lg bg-slate-50 border border-dashed border-slate-200">
                        <div className="text-center">
                            <p className="text-3xl mb-2">📈</p>
                            <p className="text-sm text-slate-400 font-medium">Chờ tích hợp dữ liệu POS</p>
                        </div>
                    </div>
                </div>
                <div className="rounded-xl border border-slate-200/60 bg-white p-6">
                    <h3 className="text-sm font-bold text-slate-800 mb-4">🔄 Quy trình vận đơn</h3>
                    <div className="space-y-3">
                        {["Đơn mới", "Đã xác nhận", "Đang lấy hàng", "Đang vận chuyển", "Đã giao", "Hoàn hàng"].map((step, i) => (
                            <div key={step} className="flex items-center gap-3">
                                <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                                    i === 0 ? "bg-cyan-500" :
                                    i === 1 ? "bg-indigo-500" :
                                    i === 2 ? "bg-amber-500" :
                                    i === 3 ? "bg-orange-500" :
                                    i === 4 ? "bg-emerald-500" :
                                    "bg-red-500"
                                }`}>
                                    {i + 1}
                                </div>
                                <span className="text-sm text-slate-600 font-medium">{step}</span>
                                <span className="ml-auto text-xs text-slate-400">—</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
