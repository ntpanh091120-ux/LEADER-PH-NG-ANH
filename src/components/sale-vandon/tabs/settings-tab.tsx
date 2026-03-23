"use client";

import { Settings, Info } from "lucide-react";

export default function SettingsTab() {
    return (
        <div className="space-y-6">
            <div className="rounded-xl border border-slate-200/60 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded-xl bg-rose-50 flex items-center justify-center">
                        <Settings className="h-5 w-5 text-rose-500" />
                    </div>
                    <div>
                        <h3 className="text-sm font-bold text-slate-800">Cài đặt chung</h3>
                        <p className="text-xs text-slate-400">Cấu hình hệ thống vận đơn</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                        <div className="flex items-start gap-3">
                            <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-medium text-blue-800">Chờ cấu hình POS</p>
                                <p className="text-xs text-blue-600 mt-1">
                                    Khi bạn sẵn sàng tích hợp POS, hãy bảo tôi. Tôi sẽ thiết lập kết nối API, 
                                    đồng bộ trạng thái đơn hàng, và cấu hình webhook tự động.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-lg border border-slate-200 p-4">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                                Tên dự án
                            </label>
                            <input
                                type="text"
                                value="SALE - VẬN ĐƠN"
                                readOnly
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                            />
                        </div>
                        <div className="rounded-lg border border-slate-200 p-4">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                                Người quản lý
                            </label>
                            <input
                                type="text"
                                value="Tôi"
                                readOnly
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                            />
                        </div>
                        <div className="rounded-lg border border-slate-200 p-4">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                                Đơn vị tiền tệ
                            </label>
                            <input
                                type="text"
                                value="VND"
                                readOnly
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                            />
                        </div>
                        <div className="rounded-lg border border-slate-200 p-4">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                                Trạng thái POS
                            </label>
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                                <span className="text-sm text-amber-600 font-medium">Chờ kết nối</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
