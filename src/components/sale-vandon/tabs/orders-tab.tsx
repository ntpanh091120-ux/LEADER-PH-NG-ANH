"use client";

import { Package, Search } from "lucide-react";

export default function OrdersTab() {
    return (
        <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Tìm mã đơn, tên khách hàng, SĐT..."
                        className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-rose-300 focus:ring-2 focus:ring-rose-100 outline-none transition-all"
                    />
                </div>
                <select className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 focus:border-rose-300 outline-none">
                    <option>Tất cả trạng thái</option>
                    <option>Đơn mới</option>
                    <option>Đã xác nhận</option>
                    <option>Đang lấy hàng</option>
                    <option>Đang vận chuyển</option>
                    <option>Đã giao</option>
                    <option>Hoàn hàng</option>
                </select>
            </div>

            {/* Table */}
            <div className="rounded-xl border border-slate-200/60 bg-white overflow-hidden shadow-sm">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/80">
                            <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Mã đơn</th>
                            <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                            <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">SĐT</th>
                            <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                            <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Giá trị</th>
                            <th className="text-left px-5 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Ngày tạo</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td colSpan={6}>
                                <div className="flex flex-col items-center justify-center py-20">
                                    <div className="h-16 w-16 rounded-2xl bg-rose-50 flex items-center justify-center mb-4">
                                        <Package className="h-8 w-8 text-rose-300" />
                                    </div>
                                    <h4 className="text-base font-semibold text-slate-600 mb-1">Chưa có dữ liệu vận đơn</h4>
                                    <p className="text-sm text-slate-400 text-center max-w-xs">
                                        Dữ liệu sẽ hiển thị sau khi tích hợp với hệ thống POS. Hãy bảo tôi khi bạn sẵn sàng.
                                    </p>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}
