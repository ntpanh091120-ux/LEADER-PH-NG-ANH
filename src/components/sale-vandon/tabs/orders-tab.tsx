"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
    Truck, Package, CheckCircle2, XCircle, Clock, AlertTriangle,
    Search, ChevronDown, RefreshCw, Upload, Phone, MapPin,
    RotateCw, Check, Copy, X, Loader2, ExternalLink
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────
type OrderStatus = "new" | "ordered" | "packing" | "pushed" | "shipped" | "received" | "returning" | "returned" | "failed" | "other" | "pending" | "in_transit" | "delivered";

interface ShippingOrder {
    id: string;
    posOrderId: string;
    customerName: string;
    customerPhone: string;
    address: string;
    market: string;
    marketFlag: string;
    products: string;
    quantity: number;
    totalValue: number;
    currency: string;
    status: OrderStatus;
    trackingCode: string;
    carrier: string;
    createdAt: string;
    updatedAt: string;
    attempts: number;
    note: string;
}

interface MarketInfo {
    name: string;
    flag: string;
}

// ─── Status Config ────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<OrderStatus, { label: string; bg: string; text: string; border: string; icon: typeof Clock }> = {
    new: { label: "Mới/XN", bg: "bg-gray-50", text: "text-gray-700", border: "border-gray-200", icon: Package },
    ordered: { label: "Đã đặt hàng", bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200", icon: Package },
    packing: { label: "Đang đóng", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", icon: Clock },
    pushed: { label: "Chờ chuyển", bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-200", icon: Upload },
    shipped: { label: "Đã gửi", bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200", icon: Truck },
    received: { label: "Đã nhận", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", icon: CheckCircle2 },
    returning: { label: "Đang hoàn", bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", icon: RotateCw },
    returned: { label: "Đã hoàn", bg: "bg-slate-100", text: "text-slate-600", border: "border-slate-300", icon: RotateCw },
    failed: { label: "Thất bại", bg: "bg-red-50", text: "text-red-700", border: "border-red-200", icon: XCircle },
    other: { label: "Khác", bg: "bg-gray-50", text: "text-gray-500", border: "border-gray-200", icon: Package },
    pending: { label: "Chờ đẩy", bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", icon: Clock },
    in_transit: { label: "Đang giao", bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200", icon: Truck },
    delivered: { label: "Đã nhận", bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", icon: CheckCircle2 },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const formatCurrency = (val: number, cur: string) => `${val.toLocaleString()} ${cur}`;
const formatDate = (iso: string) => {
    if (!iso) return "—";
    try {
        const d = new Date(iso);
        return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch { return iso; }
};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function OrdersTab() {
    const [orders, setOrders] = useState<ShippingOrder[]>([]);
    const [markets, setMarkets] = useState<MarketInfo[]>([]);
    const [filterStatus, setFilterStatus] = useState<OrderStatus | "all">("all");
    const [filterMarket, setFilterMarket] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [accountName, setAccountName] = useState<string | null>(null);
    const [toastMsg, setToastMsg] = useState<string | null>(null);

    const showToast = (msg: string) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(null), 3000);
    };

    // ── Fetch orders from POS API ──
    const fetchOrders = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/talpha/shipping?t=${Date.now()}`);
            const data = await res.json();
            if (data.error) {
                setError(data.error);
                return;
            }
            setOrders(data.orders || []);
            setMarkets(data.markets || []);
            setAccountName(data.account || null);
        } catch (err: any) {
            setError(err.message || "Không kết nối được POS API");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => { fetchOrders(); }, [fetchOrders]);

    // ── Filters & Stats ──
    const marketFilteredOrders = useMemo(() => {
        let result = orders;
        if (filterMarket !== "all") result = result.filter(o => o.market === filterMarket);
        return result;
    }, [orders, filterMarket]);

    const stats = useMemo(() => {
        const s: Record<string, number> = { total: marketFilteredOrders.length, packing: 0, ordered: 0, pushed: 0, shipped: 0, received: 0, returning: 0, returned: 0, failed: 0, other: 0, new: 0 };
        marketFilteredOrders.forEach(o => {
            if (s[o.status] !== undefined) s[o.status]++;
            else if (o.status === 'pending') s.packing++;
            else if (o.status === 'in_transit') s.shipped++;
            else if (o.status === 'delivered') s.received++;
        });
        return s;
    }, [marketFilteredOrders]);

    const filteredOrders = useMemo(() => {
        let result = marketFilteredOrders;
        if (filterStatus !== "all") {
            result = result.filter(o => o.status === filterStatus);
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(o =>
                o.customerName.toLowerCase().includes(q) ||
                o.posOrderId.toLowerCase().includes(q) ||
                o.customerPhone.includes(q) ||
                o.trackingCode.toLowerCase().includes(q)
            );
        }
        return result;
    }, [marketFilteredOrders, filterStatus, searchQuery]);

    const handleCopyTracking = (code: string) => {
        navigator.clipboard.writeText(code);
        showToast("📋 Đã copy mã vận đơn");
    };

    return (
        <div className="space-y-4 relative">
            {/* Toast */}
            {toastMsg && (
                <div className="fixed top-20 right-8 z-50 bg-slate-800 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-2xl animate-in slide-in-from-right">
                    {toastMsg}
                </div>
            )}

            {/* ═══ HEADER ═══ */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <span className="text-xl">📦</span> Danh sách Vận Đơn
                        {accountName && (
                            <span className="ml-1 px-2 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px] font-semibold flex items-center border border-rose-100 shadow-sm">
                                👤 POS: {accountName}
                            </span>
                        )}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Đồng bộ từ Pancake POS · Theo dõi trạng thái đơn hàng
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={fetchOrders}
                        disabled={isLoading}
                        className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
                        Tải lại từ POS
                    </button>
                </div>
            </div>

            {/* ═══ LOADING / ERROR ═══ */}
            {isLoading && (
                <div className="flex flex-col items-center justify-center py-20 rounded-xl border border-slate-200 bg-white">
                    <Loader2 className="h-8 w-8 animate-spin text-rose-500 mb-3" />
                    <p className="text-sm text-slate-500 font-medium">Đang tải đơn hàng từ POS...</p>
                    <p className="text-[10px] text-slate-400 mt-1">Đang kết nối {markets.length || 12} shops</p>
                </div>
            )}

            {error && !isLoading && (
                <div className="flex flex-col items-center justify-center py-16 rounded-xl border border-red-200 bg-red-50/50">
                    <AlertTriangle className="h-8 w-8 text-red-400 mb-3" />
                    <p className="text-sm text-red-600 font-medium">Lỗi kết nối POS</p>
                    <p className="text-xs text-red-500 mt-1">{error}</p>
                    <button onClick={fetchOrders} className="mt-3 px-4 py-1.5 bg-red-600 text-white text-xs rounded-lg font-semibold hover:bg-red-700 transition">
                        Thử lại
                    </button>
                </div>
            )}

            {/* ═══ MAIN CONTENT ═══ */}
            {!isLoading && !error && (
                <>
                    {/* ═══ STATS CARDS ═══ */}
                    <div className="grid grid-cols-4 md:grid-cols-9 gap-2">
                        {[
                            { key: "total", label: "Tổng", value: stats.total, color: "text-slate-700", bg: "bg-white", border: "border-slate-200", iconBg: "bg-slate-100", icon: Package },
                            { key: "ordered", label: "Đã đặt", value: stats.ordered, color: "text-cyan-700", bg: "bg-cyan-50/50", border: "border-cyan-200/60", iconBg: "bg-cyan-100", icon: Package },
                            { key: "packing", label: "Đang đóng", value: stats.packing, color: "text-amber-700", bg: "bg-amber-50/50", border: "border-amber-200/60", iconBg: "bg-amber-100", icon: Clock },
                            { key: "pushed", label: "Chờ chuyển", value: stats.pushed, color: "text-pink-700", bg: "bg-pink-50/50", border: "border-pink-200/60", iconBg: "bg-pink-100", icon: Upload },
                            { key: "shipped", label: "Đã gửi", value: stats.shipped, color: "text-blue-700", bg: "bg-blue-50/50", border: "border-blue-200/60", iconBg: "bg-blue-100", icon: Truck },
                            { key: "received", label: "Đã nhận", value: stats.received, color: "text-emerald-700", bg: "bg-emerald-50/50", border: "border-emerald-200/60", iconBg: "bg-emerald-100", icon: CheckCircle2 },
                            { key: "returning", label: "Đang hoàn", value: stats.returning, color: "text-orange-700", bg: "bg-orange-50/50", border: "border-orange-200/60", iconBg: "bg-orange-100", icon: RotateCw },
                            { key: "returned", label: "Đã hoàn", value: stats.returned, color: "text-slate-600", bg: "bg-slate-50", border: "border-slate-200", iconBg: "bg-slate-200", icon: RotateCw },
                            { key: "failed", label: "Thất bại", value: stats.failed, color: "text-red-600", bg: "bg-red-50", border: "border-red-200", iconBg: "bg-red-100", icon: XCircle },
                        ].map(s => (
                            <button
                                key={s.key}
                                onClick={() => setFilterStatus(filterStatus === s.key as OrderStatus ? "all" : s.key === "total" ? "all" : s.key as OrderStatus)}
                                className={cn(
                                    "rounded-xl border p-2 text-left hover:shadow-md transition-all",
                                    s.border, s.bg,
                                    (filterStatus === s.key || (s.key === "total" && filterStatus === "all")) && "ring-2 ring-rose-400/40 shadow-md scale-[1.02]"
                                )}
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <div className={cn("h-6 w-6 rounded flex items-center justify-center", s.iconBg)}>
                                        <s.icon className={cn("h-3 w-3", s.color)} />
                                    </div>
                                    <span className={cn("text-sm font-black font-mono", s.color)}>{s.value}</span>
                                </div>
                                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wide truncate">{s.label}</p>
                            </button>
                        ))}
                    </div>

                    {/* ═══ FILTER BAR ═══ */}
                    <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-4 py-2.5 shadow-sm">
                        <div className="relative flex-1 max-w-xs">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Tìm mã đơn, tên KH, SĐT, tracking..."
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-400/30"
                            />
                        </div>

                        <div className="relative">
                            <select
                                value={filterMarket}
                                onChange={e => setFilterMarket(e.target.value)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 font-medium focus:outline-none focus:ring-2 focus:ring-rose-400/30 appearance-none pr-7"
                            >
                                <option value="all">🌍 Tất cả thị trường</option>
                                {markets.map(m => (
                                    <option key={m.name} value={m.name}>{m.flag} {m.name}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
                        </div>

                        {(filterStatus !== "all" || filterMarket !== "all" || searchQuery) && (
                            <button
                                onClick={() => { setFilterStatus("all"); setFilterMarket("all"); setSearchQuery(""); }}
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold bg-red-50 border border-red-200 text-red-500 hover:bg-red-100 transition"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        )}

                        <span className="text-[10px] text-slate-400 ml-auto font-mono">{filteredOrders.length} / {orders.length} đơn</span>
                    </div>

                    {/* ═══ ORDER TABLE ═══ */}
                    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                        <div className="grid grid-cols-[130px_1fr_140px_100px_90px_130px_100px] gap-2 px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 text-[9px] font-bold text-slate-500 uppercase tracking-wider items-center">
                            <span>Mã đơn POS</span>
                            <span>Khách hàng</span>
                            <span>Sản phẩm</span>
                            <span className="text-right">Giá trị</span>
                            <span className="text-center">Trạng thái</span>
                            <span>Mã vận đơn</span>
                            <span className="text-center">Cập nhật</span>
                        </div>

                        <div className="max-h-[calc(100vh-420px)] overflow-y-auto divide-y divide-slate-50">
                            {filteredOrders.map(order => {
                                const sc = STATUS_CONFIG[order.status];
                                return (
                                    <div
                                        key={order.id}
                                        className={cn(
                                            "grid grid-cols-[130px_1fr_140px_100px_90px_130px_100px] gap-2 px-4 py-2.5 items-center transition-colors hover:bg-slate-50/60",
                                            order.status === "failed" && "bg-red-50/20",
                                            order.status === "returned" && "bg-slate-50/40"
                                        )}
                                    >
                                        {/* POS Order ID */}
                                        <div>
                                            <p className="text-[11px] font-bold text-slate-700 font-mono">{order.posOrderId}</p>
                                            <p className="text-[9px] text-slate-400">{order.marketFlag} {order.market}</p>
                                        </div>

                                        {/* Customer */}
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-slate-700 truncate">{order.customerName}</p>
                                            <div className="flex flex-col gap-0.5 mt-0.5">
                                                <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                                                    <Phone className="h-2.5 w-2.5" /> {order.customerPhone || "—"}
                                                </span>
                                                <span className="text-[10px] text-slate-400 flex items-start gap-1">
                                                    <MapPin className="h-2.5 w-2.5 mt-0.5 flex-shrink-0" />
                                                    <span className="line-clamp-2 leading-tight">{order.address}</span>
                                                </span>
                                            </div>
                                            {order.note && (
                                                <p className="text-[9px] text-amber-600 bg-amber-50 rounded px-1.5 py-0.5 mt-0.5 inline-block border border-amber-100">
                                                    💬 {order.note}
                                                </p>
                                            )}
                                        </div>

                                        {/* Products */}
                                        <div>
                                            <p className="text-[11px] text-slate-600 truncate">{order.products}</p>
                                            <p className="text-[9px] text-slate-400">x{order.quantity}</p>
                                        </div>

                                        {/* Value */}
                                        <p className="text-xs font-bold text-slate-700 text-right font-mono">
                                            {formatCurrency(order.totalValue, order.currency)}
                                        </p>

                                        {/* Status */}
                                        <div className="flex justify-center">
                                            <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold border flex items-center gap-1", sc.bg, sc.text, sc.border)}>
                                                <sc.icon className="h-2.5 w-2.5" />
                                                {sc.label}
                                            </span>
                                        </div>

                                        {/* Tracking */}
                                        <div>
                                            {order.trackingCode ? (
                                                <div>
                                                    <p className="text-[9px] font-semibold text-slate-500 mb-0.5">{order.carrier}</p>
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-[10px] font-mono text-rose-600 truncate max-w-[110px]">{order.trackingCode}</span>
                                                        <button onClick={() => handleCopyTracking(order.trackingCode)} className="text-slate-400 hover:text-rose-500 transition" title="Copy">
                                                            <Copy className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-[10px] text-slate-300">— Chưa có —</span>
                                            )}
                                        </div>

                                        {/* Updated time */}
                                        <p className="text-[10px] text-slate-400 text-center">{formatDate(order.updatedAt)}</p>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Empty state */}
                        {filteredOrders.length === 0 && !isLoading && (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                                <Truck className="h-10 w-10 mb-3 text-slate-300" />
                                <p className="text-sm font-medium">{orders.length === 0 ? "Chưa có đơn hàng nào từ POS" : "Không có đơn hàng phù hợp"}</p>
                                <p className="text-xs mt-1">{orders.length === 0 ? "Hãy tạo đơn trên Pancake POS" : "Thử thay đổi bộ lọc"}</p>
                            </div>
                        )}

                        {/* Footer */}
                        {filteredOrders.length > 0 && (
                            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-t border-slate-100">
                                <span className="text-[10px] text-slate-400">
                                    Hiển thị: {filteredOrders.length} / {orders.length}
                                </span>
                                <div className="flex items-center gap-3 text-[10px]">
                                    <span className="text-slate-400 flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-red-400" /> {stats.failed} thất bại</span>
                                    <span className="text-slate-400 flex items-center gap-1"><Clock className="h-3 w-3 text-amber-400" /> {stats.packing + stats.ordered} chờ xử lý</span>
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
