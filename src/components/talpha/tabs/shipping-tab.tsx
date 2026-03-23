"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
    Truck, Package, CheckCircle2, XCircle, Clock, AlertTriangle,
    Search, ChevronDown, RefreshCw, Upload, Phone, MapPin,
    MessageSquare, RotateCw, Check,
    ExternalLink, Copy, X, Loader2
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
const STATUS_CONFIG: Record<OrderStatus, { label: string; bg: string; text: string; border: string; icon: typeof Clock | typeof Package | typeof CheckCircle2 | typeof XCircle | typeof Truck | typeof Upload | typeof RotateCw }> = {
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
    
    // Fallbacks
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
interface ShippingTabProps {
    dateRange?: { from: Date; to: Date };
}

export default function ShippingTab({ dateRange }: ShippingTabProps) {
    const [orders, setOrders] = useState<ShippingOrder[]>([]);
    const [markets, setMarkets] = useState<MarketInfo[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [filterStatus, setFilterStatus] = useState<OrderStatus | "all">("all");
    const [filterMarket, setFilterMarket] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isPushing, setIsPushing] = useState(false);
    const [isPushingUbex, setIsPushingUbex] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const [toastMsg, setToastMsg] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [accountName, setAccountName] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [isAutoLoading, setIsAutoLoading] = useState(false);
    const [autoPushEnabled, setAutoPushEnabled] = useState(false);
    const [autoPushLog, setAutoPushLog] = useState<string | null>(null);
    const autoPushRef = useRef<NodeJS.Timeout | null>(null);

    // ── Fetch orders from POS API ──
    const fetchOrders = useCallback(async (pageNum = 1, append = false) => {
        if (append) setIsLoadingMore(true);
        else setIsLoading(true);
        
        setError(null);
        try {
            let url = `/api/talpha/shipping?page=${pageNum}&t=${Date.now()}`;
            if (dateRange?.from) url += `&from=${dateRange.from.toISOString()}`;
            if (dateRange?.to) url += `&to=${dateRange.to.toISOString()}`;
            
            const res = await fetch(url);
            const data = await res.json();
            if (data.error) {
                setError(data.error);
                return;
            }
            if (append) {
                setOrders(prev => {
                    // prevent duplicates
                    const existingIds = new Set(prev.map(o => o.id));
                    const newOrders = (data.orders || []).filter((o: any) => !existingIds.has(o.id));
                    return [...prev, ...newOrders];
                });
            } else {
                setOrders(data.orders || []);
            }
            setMarkets(data.markets || []);
            setAccountName(data.account || null);
            setPage(pageNum);
            setHasMore((data.orders || []).length > 0);
        } catch (err: any) {
            console.error("[shipping-tab] Fetch error:", err);
            setError(err.message || "Không kết nối được POS API");
        } finally {
            setIsLoading(false);
            setIsLoadingMore(false);
        }
    }, [dateRange]);

    useEffect(() => { fetchOrders(1, false); }, [fetchOrders]);

    // ── Auto-Push Bahrain Packing → UBEX ──
    useEffect(() => {
        if (!autoPushEnabled) {
            if (autoPushRef.current) clearInterval(autoPushRef.current);
            autoPushRef.current = null;
            return;
        }

        const runAutoPush = async () => {
            try {
                const res = await fetch("/api/talpha/shipping", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ action: "auto_push_bahrain" })
                });
                const data = await res.json();
                if (data.success && data.pushed > 0) {
                    showToast(`🚀 Tự động đẩy ${data.pushed}/${data.total} đơn Bahrain lên UBEX!`);
                    setAutoPushLog(`Đã đẩy ${data.pushed} đơn lúc ${new Date().toLocaleTimeString()}`);
                    // Refresh orders to reflect new tracking codes
                    fetchOrders(1, false);
                } else if (data.pushed === 0) {
                    setAutoPushLog(`Kiểm tra lúc ${new Date().toLocaleTimeString()} — không có đơn mới`);
                }
            } catch (e: any) {
                console.error("Auto-push error:", e);
                setAutoPushLog(`Lỗi: ${e.message}`);
            }
        };

        // Run immediately on enable
        runAutoPush();
        // Then poll every 30 seconds
        autoPushRef.current = setInterval(runAutoPush, 30000);

        return () => {
            if (autoPushRef.current) clearInterval(autoPushRef.current);
        };
    }, [autoPushEnabled]);

    // ── Filters & Stats ──
    const marketFilteredOrders = useMemo(() => {
        let result = orders;
        if (filterMarket !== "all") result = result.filter(o => o.market === filterMarket);
        return result;
    }, [orders, filterMarket]);

    const stats = useMemo(() => {
        const s: Record<string, number> = { total: marketFilteredOrders.length, packing: 0, ordered: 0, pushed: 0, shipped: 0, received: 0, returning: 0, returned: 0, failed: 0, other: 0, new: 0 };
        marketFilteredOrders.forEach(o => { 
            if (s[o.status] !== undefined) {
                s[o.status]++; 
            } else {
                // fallbacks mapping for stats
                if (o.status === 'pending') s.packing++;
                if (o.status === 'in_transit') s.shipped++;
                if (o.status === 'delivered') s.received++;
            }
        });
        return s;
    }, [marketFilteredOrders]);

    const filteredOrders = useMemo(() => {
        let result = marketFilteredOrders;
        if (filterStatus !== "all") {
            result = result.filter(o => o.status === filterStatus || (filterStatus === "packing" && o.status === "pending") || (filterStatus === "shipped" && o.status === "in_transit") || (filterStatus === "received" && o.status === "delivered"));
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
    }, [orders, filterStatus, filterMarket, searchQuery]);

    // ── Selection ──
    const toggleSelect = (id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === filteredOrders.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(filteredOrders.map(o => o.id)));
        }
    };

    const showToast = (msg: string) => {
        setToastMsg(msg);
        setTimeout(() => setToastMsg(null), 3000);
    };

    // ── Auto Load All Pages ──
    const handleAutoLoadAll = async () => {
        setIsAutoLoading(true);
        let currentPage = page + 1;
        let currentHasMore = true;
        
        while (currentHasMore && currentPage <= 50) { // Safety limit 50 pages = max 60,000 orders
            try {
                let url = `/api/talpha/shipping?page=${currentPage}&t=${Date.now()}`;
                if (dateRange?.from) url += `&from=${dateRange.from.toISOString()}`;
                if (dateRange?.to) url += `&to=${dateRange.to.toISOString()}`;
                
                const res = await fetch(url);
                const data = await res.json();
                
                if (data.error) throw new Error(data.error);
                
                const newOrders = data.orders || [];
                
                if (newOrders.length === 0) {
                    currentHasMore = false;
                } else {
                    setOrders(prev => {
                        const existingIds = new Set(prev.map(o => o.id));
                        const uniqueNew = newOrders.filter((o: any) => !existingIds.has(o.id));
                        return [...prev, ...uniqueNew];
                    });
                    setPage(currentPage);
                    currentPage++;
                }
            } catch (err: any) {
                console.error("Auto load error", err);
                showToast("❌ Lỗi khi tải tự động: " + err.message);
                break;
            }
        }
        
        setHasMore(false);
        setIsAutoLoading(false);
        showToast("✅ Đã tải toàn bộ đơn hàng hiện có!");
    };

    // ── Actions (Mock for now — will integrate carrier API later) ──
    const handlePushOrders = async () => {
        if (selectedIds.size === 0) return;
        setIsPushing(true);
        await new Promise(r => setTimeout(r, 1500));
        setOrders(prev => prev.map(o => {
            if (selectedIds.has(o.id) && (o.status === "packing" || o.status === "ordered" || o.status === "pending")) {
                return { ...o, status: "pushed" as OrderStatus, trackingCode: `ARX-${o.market.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-8)}`, updatedAt: new Date().toISOString() };
            }
            return o;
        }));
        const count = selectedIds.size;
        setSelectedIds(new Set());
        setIsPushing(false);
        showToast(`✅ Đã đẩy ${count} đơn lên Aramex`);
    };

    const handlePushUbex = async () => {
        if (selectedIds.size === 0) return;
        setIsPushingUbex(true);
        const toPush = orders.filter(o => selectedIds.has(o.id) && (o.status === "packing" || o.status === "ordered" || o.status === "pending"));
        try {
            const res = await fetch("/api/talpha/shipping", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "push_ubex", orders: toPush })
            });
            const data = await res.json();
            if (data.success) {
                setOrders(prev => prev.map(o => {
                    const r = data.results?.find((x: any) => x.id === o.id);
                    if (r && r.success) {
                        return { ...o, status: "pushed" as OrderStatus, trackingCode: r.trackingCode, updatedAt: new Date().toISOString() };
                    }
                    if (r && !r.success) {
                        return { ...o, note: o.note + " | UBEX Err: " + r.error };
                    }
                    return o;
                }));
                const successCount = data.results?.filter((x:any)=>x.success).length || 0;
                showToast(`✅ Đã đẩy ${successCount}/${toPush.length} đơn lên UBEX`);
            } else {
                showToast("❌ Lỗi UBEX API: " + (data.error || "Lỗi hệ thống"));
            }
        } catch (e: any) {
             showToast("❌ Lỗi mạng: " + e.message);
        } finally {
            setSelectedIds(new Set());
            setIsPushingUbex(false);
        }
    };

    const handleSyncTracking = async () => {
        setIsSyncing(true);
        await new Promise(r => setTimeout(r, 1200));
        setIsSyncing(false);
        showToast("✅ Đã cập nhật mã vận đơn vào POS");
    };

    const handleRetryOrder = (id: string) => {
        setOrders(prev => prev.map(o => {
            if (o.id === id && (o.status === "failed" || o.status === "returned")) {
                return { ...o, status: "pushed" as OrderStatus, attempts: o.attempts + 1, updatedAt: new Date().toISOString(), note: o.note + " | Giao lại" };
            }
            return o;
        }));
        showToast("🔄 Đã yêu cầu giao lại");
    };

    const handleCopyTracking = (code: string) => {
        navigator.clipboard.writeText(code);
        showToast("📋 Đã copy mã vận đơn");
    };

    const pendingSelected = [...selectedIds].filter(id => {
        const s = orders.find(o => o.id === id)?.status;
        return s === "packing" || s === "ordered" || s === "pending";
    }).length;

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
                        <span className="text-xl">🚚</span> Quản lý Vận Đơn
                        {accountName && (
                            <span className="ml-1 px-2 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-semibold flex items-center border border-blue-100 shadow-sm">
                                👤 POS: {accountName}
                            </span>
                        )}
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Đẩy đơn POS → Aramex · Theo dõi giao hàng · Follow đơn thất bại
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => fetchOrders(1, false)}
                        disabled={isLoading}
                        className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
                        Tải lại
                    </button>
                    <button
                        onClick={handleSyncTracking}
                        disabled={isSyncing}
                        className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw className={cn("h-3.5 w-3.5", isSyncing && "animate-spin")} />
                        Sync Tracking → POS
                    </button>
                    {/* Nút Đẩy Aramex đã ẩn — không dùng */}
                    {(filterMarket === "all" || filterMarket === "Bahrain" || filterMarket === "Saudi") && (
                        <button
                            onClick={handlePushUbex}
                            disabled={isPushingUbex || pendingSelected === 0}
                            className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isPushingUbex ? <RotateCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                            Đẩy {pendingSelected > 0 ? `${pendingSelected} đơn` : "đơn"} → UBEX
                        </button>
                    )}
                    {/* Auto-Push Toggle */}
                    <button
                        onClick={() => setAutoPushEnabled(prev => !prev)}
                        className={cn(
                            "flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition shadow-sm border",
                            autoPushEnabled
                                ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                                : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                        )}
                    >
                        <span className={cn("h-2 w-2 rounded-full", autoPushEnabled ? "bg-emerald-500 animate-pulse" : "bg-slate-300")} />
                        {autoPushEnabled ? "Auto-Push BH ✓" : "Auto-Push BH"}
                    </button>
                </div>
            </div>

            {/* ═══ LOADING / ERROR STATE ═══ */}
            {isLoading && (
                <div className="flex flex-col items-center justify-center py-20 rounded-xl border border-slate-200 bg-white">
                    <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-3" />
                    <p className="text-sm text-slate-500 font-medium">Đang tải đơn hàng từ POS...</p>
                    <p className="text-[10px] text-slate-400 mt-1">Đang kết nối {markets.length || 8} shops</p>
                </div>
            )}

            {error && !isLoading && (
                <div className="flex flex-col items-center justify-center py-16 rounded-xl border border-red-200 bg-red-50/50">
                    <AlertTriangle className="h-8 w-8 text-red-400 mb-3" />
                    <p className="text-sm text-red-600 font-medium">Lỗi kết nối POS</p>
                    <p className="text-xs text-red-500 mt-1">{error}</p>
                    <button onClick={() => fetchOrders(1, false)} className="mt-3 px-4 py-1.5 bg-red-600 text-white text-xs rounded-lg font-semibold hover:bg-red-700 transition">
                        Thử lại
                    </button>
                </div>
            )}

            {/* ═══ MAIN CONTENT (only show when loaded) ═══ */}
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
                            { key: "new", label: "Mới/XN", value: stats.new, color: "text-gray-600", bg: "bg-gray-50", border: "border-gray-200", iconBg: "bg-gray-200", icon: Package },
                        ].map(s => (
                            <button
                                key={s.key}
                                onClick={() => setFilterStatus(filterStatus === s.key as OrderStatus ? "all" : s.key === "total" ? "all" : s.key as OrderStatus)}
                                className={cn(
                                    "rounded-xl border p-2 text-left hover:shadow-md transition-all",
                                    s.border, s.bg,
                                    (filterStatus === s.key || (s.key === "total" && filterStatus === "all")) && "ring-2 ring-blue-400/40 shadow-md scale-[1.02]"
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
                        {/* Search */}
                        <div className="relative flex-1 max-w-xs">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                placeholder="Tìm mã đơn, tên KH, SĐT, tracking..."
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30"
                            />
                        </div>

                        {/* Market filter */}
                        <div className="relative">
                            <select
                                value={filterMarket}
                                onChange={e => setFilterMarket(e.target.value)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 font-medium focus:outline-none focus:ring-2 focus:ring-blue-400/30 appearance-none pr-7"
                            >
                                <option value="all">🌍 Tất cả thị trường</option>
                                {markets.map(m => (
                                    <option key={m.name} value={m.name}>{m.flag} {m.name}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
                        </div>

                        {/* Status pills */}
                        <div className="flex items-center gap-1 ml-2 flex-wrap max-w-[400px]">
                            {(["all", "new", "ordered", "packing", "pushed", "shipped", "received", "returning", "returned", "failed", "other"] as const).map(s => {
                                const cfg = s === "all" ? null : STATUS_CONFIG[s];
                                const count = s === "all" ? marketFilteredOrders.length : marketFilteredOrders.filter(o => o.status === s || (s==="packing" && o.status==="pending") || (s==="shipped" && o.status==="in_transit") || (s==="received" && o.status==="delivered")).length;
                                if (s !== "all" && count === 0) return null;
                                return (
                                    <button
                                        key={s}
                                        onClick={() => setFilterStatus(s === "all" ? "all" : s)}
                                        className={cn(
                                            "rounded-full px-2 py-0.5 text-[10px] font-semibold transition border mb-1",
                                            filterStatus === s
                                                ? "bg-blue-100 border-blue-300 text-blue-700"
                                                : cfg ? `${cfg.bg} ${cfg.border} ${cfg.text} hover:opacity-80` : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                                        )}
                                    >
                                        {s === "all" ? "Tất cả" : cfg?.label} ({count})
                                    </button>
                                );
                            })}
                        </div>

                        {/* Clear */}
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
                        {/* Table header */}
                        <div className="grid grid-cols-[36px_130px_1fr_120px_100px_90px_130px_100px_80px] gap-2 px-4 py-2.5 bg-slate-50/80 border-b border-slate-100 text-[9px] font-bold text-slate-500 uppercase tracking-wider items-center">
                            <button onClick={toggleSelectAll} className="flex items-center justify-center">
                                {selectedIds.size === filteredOrders.length && filteredOrders.length > 0
                                    ? <Check className="h-4 w-4 text-blue-600 bg-blue-100 rounded p-0.5" />
                                    : <div className="h-4 w-4 rounded border-2 border-slate-300" />
                                }
                            </button>
                            <span>Mã đơn POS</span>
                            <span>Khách hàng</span>
                            <span>Sản phẩm</span>
                            <span className="text-right">Giá trị</span>
                            <span className="text-center">Trạng thái</span>
                            <span>Mã vận đơn</span>
                            <span className="text-center">Cập nhật</span>
                            <span className="text-center">Hành động</span>
                        </div>

                        {/* Table rows */}
                        <div className="max-h-[calc(100vh-420px)] overflow-y-auto divide-y divide-slate-50">
                            {filteredOrders.map(order => {
                                const isSelected = selectedIds.has(order.id);
                                const sc = STATUS_CONFIG[order.status];
                                return (
                                    <div
                                        key={order.id}
                                        className={cn(
                                            "grid grid-cols-[36px_130px_1fr_120px_100px_90px_130px_100px_80px] gap-2 px-4 py-2.5 items-center transition-colors hover:bg-slate-50/60",
                                            isSelected && "bg-blue-50/40",
                                            order.status === "failed" && "bg-red-50/20",
                                            order.status === "returned" && "bg-slate-50/40"
                                        )}
                                    >
                                        {/* Checkbox */}
                                        <button onClick={() => toggleSelect(order.id)} className="flex items-center justify-center">
                                            {isSelected
                                                ? <Check className="h-4 w-4 text-blue-600 bg-blue-100 rounded p-0.5" />
                                                : <div className="h-4 w-4 rounded border-2 border-slate-300 hover:border-blue-400 transition" />
                                            }
                                        </button>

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
                                                        <span className="text-[10px] font-mono text-indigo-600 truncate max-w-[110px]">{order.trackingCode}</span>
                                                        <button onClick={() => handleCopyTracking(order.trackingCode)} className="text-slate-400 hover:text-indigo-500 transition" title="Copy">
                                                            <Copy className="h-3 w-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-[10px] text-slate-300">— Chưa có —</span>
                                            )}
                                            {order.attempts > 0 && (
                                                <p className="text-[8px] text-slate-400 mt-0.5">Lần giao: {order.attempts}</p>
                                            )}
                                        </div>

                                        {/* Updated time */}
                                        <p className="text-[10px] text-slate-400 text-center">{formatDate(order.updatedAt)}</p>

                                        {/* Actions */}
                                        <div className="flex items-center justify-center gap-1">
                                            {(order.status === "failed" || order.status === "returned") && (
                                                <>
                                                    <button
                                                        onClick={() => handleRetryOrder(order.id)}
                                                        className="h-6 w-6 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 hover:bg-blue-100 transition"
                                                        title="Giao lại"
                                                    >
                                                        <Truck className="h-3 w-3" />
                                                    </button>
                                                    <a
                                                        href={`tel:${order.customerPhone}`}
                                                        className="h-6 w-6 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition"
                                                        title="Gọi khách"
                                                    >
                                                        <Phone className="h-3 w-3" />
                                                    </a>
                                                    <button
                                                        className="h-6 w-6 rounded-lg bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600 hover:bg-violet-100 transition"
                                                        title="Nhắn tin"
                                                    >
                                                        <MessageSquare className="h-3 w-3" />
                                                    </button>
                                                </>
                                            )}
                                            {(order.status === "packing" || order.status === "ordered" || order.status === "pending") && (
                                                <button
                                                    onClick={() => { setSelectedIds(new Set([order.id])); }}
                                                    className="h-6 px-2 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center gap-1 text-amber-600 hover:bg-amber-100 transition text-[9px] font-semibold"
                                                    title="Chọn để đẩy"
                                                >
                                                    <Upload className="h-3 w-3" /> Chọn
                                                </button>
                                            )}
                                            {(order.status === "shipped" || order.status === "in_transit" || order.status === "pushed") && order.trackingCode && (
                                                <a
                                                    href={`https://www.aramex.com/track/results?ShipmentNumber=${order.trackingCode}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="h-6 px-2 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center gap-1 text-indigo-600 hover:bg-indigo-100 transition text-[9px] font-semibold"
                                                    title="Theo dõi"
                                                >
                                                    <ExternalLink className="h-3 w-3" /> Track
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Empty state */}
                        {filteredOrders.length === 0 && !isLoading && (
                            <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                                <Truck className="h-10 w-10 mb-3 text-slate-300" />
                                <p className="text-sm font-medium">{orders.length === 0 ? "Chưa có đơn hàng nào từ POS" : "Không có đơn hàng phù hợp"}</p>
                                <p className="text-xs mt-1">{orders.length === 0 ? "Hãy tạo đơn trên Pancake POS" : "Thử thay đổi bộ lọc hoặc tìm kiếm khác"}</p>
                            </div>
                        )}

                        {/* Footer summary */}
                        {filteredOrders.length > 0 && (
                            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50/80 border-t border-slate-100">
                                <span className="text-[10px] text-slate-400">
                                    Đã chọn: <span className="font-bold text-blue-600">{selectedIds.size}</span> · Hiển thị: {filteredOrders.length} / {orders.length}
                                </span>
                                <div className="flex items-center gap-3 text-[10px]">
                                    {hasMore && (
                                        <>
                                            <button 
                                                onClick={() => fetchOrders(page + 1, true)} 
                                                disabled={isLoadingMore || isAutoLoading}
                                                className="px-3 py-1 bg-white border border-slate-200 shadow-sm rounded-md text-slate-600 font-semibold hover:bg-slate-50 disabled:opacity-50 flex items-center gap-1 transition"
                                            >
                                                {isLoadingMore ? <Loader2 className="h-3 w-3 animate-spin"/> : <RefreshCw className="h-3 w-3" />} 
                                                Tải trang {page + 1}
                                            </button>
                                            <button 
                                                onClick={handleAutoLoadAll} 
                                                disabled={isAutoLoading || isLoadingMore}
                                                className="px-3 py-1 bg-blue-50 border border-blue-200 shadow-sm rounded-md text-blue-700 font-semibold hover:bg-blue-100 disabled:opacity-50 flex items-center gap-1 transition"
                                            >
                                                {isAutoLoading ? <Loader2 className="h-3 w-3 animate-spin"/> : <RefreshCw className="h-3 w-3" />} 
                                                {isAutoLoading ? "Đang tải tự động..." : "Tải toàn bộ đơn (Auto)"}
                                            </button>
                                        </>
                                    )}
                                    <span className="text-slate-400 flex items-center gap-1 ml-2"><AlertTriangle className="h-3 w-3 text-red-400" /> {stats.failed} thất bại</span>
                                    <span className="text-slate-400 flex items-center gap-1"><Clock className="h-3 w-3 text-amber-400" /> {stats.packing + stats.ordered} đơn chờ đẩy</span>
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
