import { NextRequest, NextResponse } from "next/server";
import { SHIPPING_POS_CONFIG } from "./config";
import { getUbexToken, createUbexShipment } from "./ubex-api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface POSOrderItem {
    product_id?: string | number;
    product_name?: string;
    variation_info?: string;
    quantity?: number;
    price?: number;
    discount?: number;
}

interface POSOrder {
    id: string | number;
    number?: string;
    customer_name?: string;
    customer_phone?: string;
    bill_full_name?: string;
    bill_phone_number?: string;
    customer?: {
        name?: string;
        phone_numbers?: string[];
    };
    shipping_address?: string | {
        address?: string;
        full_address?: string;
        commune_name?: string;
        district_name?: string;
        province_name?: string;
    };
    city?: string;
    province?: string;
    district?: string;
    ward?: string;
    status?: string | number;
    status_name?: string;
    payment_status?: string;
    shipping_status?: string;
    note?: string;
    total?: number;
    money_to_collect?: number;
    total_price_after_sub_discount?: number;
    discount?: number;
    shipping_fee?: number;
    created_at?: string;
    updated_at?: string;
    inserted_at?: string;
    order_items?: Extract<POSOrderItem, any>[];
    items?: any[];
    total_quantity?: number;
    tracking_number?: string;
    carrier?: string;
    partner?: {
        partner_name?: string;
        extend_code?: string;
    };
    tags?: Array<any>;
}

// ─── Market flags ─────────────────────────────────────────────────────────────
const MARKET_FLAGS: Record<string, string> = {
    USA: "🇺🇸", Australia: "🇦🇺", UAE: "🇦🇪", Saudi: "🇸🇦", Kuwait: "🇰🇼",
    Qatar: "🇶🇦", Oman: "🇴🇲", Bahrain: "🇧🇭", Japan: "🇯🇵",
    Romania: "🇷🇴", Europe: "🇪🇺", Taiwan: "🇹🇼"
};

// ─── Status mapping from POS ──────────────────────────────────────────────────
function mapStatus(posStatus?: any, shippingStatus?: any): string {
    const pStatus = typeof posStatus === 'number' ? String(posStatus) : (posStatus || "");
    const sStatus = typeof shippingStatus === 'number' ? String(shippingStatus) : (shippingStatus || "");
    const s = (sStatus || pStatus).toLowerCase();
    
    if (pStatus === "20") return "ordered"; // Đã đặt hàng
    if (pStatus === "8") return "packing"; // Đang đóng hàng
    if (pStatus === "2") return "shipped"; // Đã gửi hàng
    if (pStatus === "3") return "received"; // Đã nhận / Delivered
    if (pStatus === "4") return "returning"; // Đang hoàn
    if (pStatus === "15") return "pushed"; // Chờ chuyển hàng
    if (pStatus === "5" || pStatus === "6" || pStatus === "7") return "failed"; // 5=Hủy, 6=Đã hủy, 7=Thất bại
    if (pStatus === "0" || pStatus === "1") return "new"; // Mới / Đã xác nhận
    if (pStatus === "16") return "received"; // Đã thu tiền (COD collected)
    if (pStatus === "11") return "other"; // Chờ hàng
    if (pStatus === "9" || pStatus === "19" || pStatus === "12" || pStatus === "13") return "other"; // Đã đổi / Khác

    if (s.includes("đã đặt") || s.includes("order")) return "ordered";
    if (s.includes("đang đóng") || s.includes("pack")) return "packing";
    if (s.includes("đã gửi") || s.includes("ship") || s.includes("transit") || s.includes("sent")) return "shipped";
    if (s.includes("đã nhận") || s.includes("receive") || s.includes("deliver") || s.includes("complete") || s.includes("success")) return "received";
    if (s.includes("đang hoàn") || s.includes("returning")) return "returning";
    if (s.includes("đã hoàn") || s.includes("returned") || s.includes("return")) return "returned";
    if (s.includes("fail") || s.includes("cancel")) return "failed";
    
    return "other"; 
}

// ─── GET: Fetch orders from all POS shops ─────────────────────────────────────
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
    try {
        const config = SHIPPING_POS_CONFIG;
        const { searchParams } = new URL(req.url);
        const marketFilter = searchParams.get("market") || "";
        const statusFilter = searchParams.get("status") || "";
        const page = searchParams.get("page") || "1";
        const fromDate = searchParams.get("from");
        const toDate = searchParams.get("to");

        // Determine which shops to fetch
        let shops = config.poscake.shops;
        if (marketFilter) {
            shops = shops.filter(s => s.name.toLowerCase() === marketFilter.toLowerCase());
        }

        // Fetch orders from all shops in parallel
        const allOrders: Array<Record<string, unknown>> = [];
        const shopResults: Array<{ shop: string; count: number; error?: string }> = [];

        const fetches = shops.map(async (shop) => {
            try {
                // ─── Pagination: fetch ALL pages for this shop ───
                let currentPage = 1;
                let totalPages = 1;
                const shopOrders: POSOrder[] = [];

                do {
                    let url = `${config.poscake.api_url}/shops/${shop.shop_id}/orders?api_key=${shop.api_key}&page=${currentPage}&page_size=1000`;
                    if (fromDate) url += `&since=${fromDate}&inserted_at_min=${fromDate}`;
                    if (toDate) url += `&until=${toDate}&inserted_at_max=${toDate}`;

                    const res = await fetch(url);
                    if (!res.ok) {
                        shopResults.push({ shop: shop.name, count: 0, error: `HTTP ${res.status}` });
                        return;
                    }

                    const data = await res.json();
                    const pageOrders: POSOrder[] = data.data || data.orders || [];
                    shopOrders.push(...pageOrders);
                    totalPages = data.total_pages || 1;
                    currentPage++;
                } while (currentPage <= totalPages && currentPage <= 3); // max 3 pages (15000 orders/shop)

                const orders = shopOrders;

                const mapped = orders.reduce((acc: any[], o) => {
                    const status = mapStatus(o.status, o.shipping_status || o.status_name);
                    if (status === "skipped") return acc;

                    // Build product list
                    const itemsList = o.items || o.order_items || [];
                    const products = itemsList.length > 0 
                        ? itemsList.map((item: any) => item?.variation_info?.name || item?.product_name || "Sản phẩm").join(", ")
                        : "Không rõ SP";
                    const quantity = itemsList.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) || o.total_quantity || 0;

                    // Build address
                    let address = "Chưa có địa chỉ";
                    if (typeof o.shipping_address === 'object' && o.shipping_address !== null) {
                        address = o.shipping_address.full_address || [o.shipping_address.address, o.shipping_address.commune_name, o.shipping_address.district_name, o.shipping_address.province_name].filter(Boolean).join(", ");
                    } else if (typeof o.shipping_address === 'string') {
                        address = o.shipping_address;
                    } else if (o.ward || o.district || o.city || o.province) {
                        address = [o.ward, o.district, o.city || o.province].filter(Boolean).join(", ");
                    }

                    const customerName = o.bill_full_name || o.customer?.name || o.customer_name || "Không rõ tên";
                    const customerPhone = o.bill_phone_number || (o.customer?.phone_numbers && o.customer.phone_numbers[0]) || o.customer_phone || "";
                    let totalValue = o.money_to_collect ?? o.total_price_after_sub_discount ?? o.total ?? 0;

                    // Fix POScake currency scaling (values are * 100 unless JPY/TWD)
                    const DIVIDE_BY_1_MARKETS = ["Japan", "Taiwan"];
                    if (!DIVIDE_BY_1_MARKETS.includes(shop.name)) {
                        totalValue = totalValue / 100;
                    }

                    let trackingCode = o.partner?.extend_code || o.tracking_number || "";
                    let carrier = o.partner?.partner_name || o.carrier || "Aramex";

                    const histories = (o as any).histories;
                    if (!trackingCode && histories && Array.isArray(histories)) {
                        for (let i = histories.length - 1; i >= 0; i--) {
                            const h = histories[i];
                            if (h.extend_code?.new) {
                                trackingCode = h.extend_code.new;
                                break;
                            }
                        }
                    }

                    acc.push({
                        id: `${shop.name}-${o.id}`,
                        posOrderId: o.number || `POS-${shop.name.slice(0, 2).toUpperCase()}-${o.id}`,
                        customerName,
                        customerPhone,
                        address,
                        market: shop.name,
                        marketFlag: MARKET_FLAGS[shop.name] || "🌍",
                        products,
                        quantity,
                        totalValue,
                        currency: getCurrency(shop.name),
                        status,
                        trackingCode,
                        carrier,
                        createdAt: o.inserted_at || o.created_at || "",
                        updatedAt: o.updated_at || o.created_at || "",
                        attempts: 0,
                        note: o.note || "",
                        tags: (o.tags || []).map((t: any) => t?.name || t),
                    });
                    
                    return acc;
                }, []);

                allOrders.push(...mapped);
                shopResults.push({ shop: shop.name, count: mapped.length });
            } catch (err) {
                const msg = err instanceof Error ? err.message : "Network error";
                shopResults.push({ shop: shop.name, count: 0, error: msg });
            }
        });

        await Promise.all(fetches);

        // Sort: packing first, then ordered, then by date desc
        allOrders.sort((a, b) => {
            const statusOrder: Record<string, number> = {
                packing: 0, ordered: 1, pushed: 2, shipped: 3, received: 4, returning: 5, returned: 6, failed: 7, new: 8, other: 9,
                pending: 0, in_transit: 3, delivered: 4 // fallbacks
            };
            const sa = statusOrder[a.status as string] ?? 99;
            const sb = statusOrder[b.status as string] ?? 99;
            if (sa !== sb) return sa - sb;
            return new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime();
        });

        // Filter by status if requested
        let filtered = allOrders;
        if (statusFilter) {
            filtered = allOrders.filter(o => o.status === statusFilter);
        }

        return NextResponse.json({
            success: true,
            account: config.poscake.account_name,
            orders: filtered,
            total: filtered.length,
            totalAll: allOrders.length,
            shops: shopResults,
            markets: config.poscake.shops.map(s => ({ name: s.name, flag: MARKET_FLAGS[s.name] || "🌍" })),
        });
    } catch (error: unknown) {
        console.error("[shipping] GET Error:", error);
        const message = error instanceof Error ? error.message : "Unknown error";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

// ─── POST: Handle pushes to external services (UBEX) ──────────────────────────
export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { action, orders } = body;
        
        if (action === "push_ubex") {
            if (!orders || !Array.isArray(orders) || orders.length === 0) {
                return NextResponse.json({ success: false, error: "Không có đơn hàng nào hợp lệ để đẩy" }, { status: 400 });
            }
            
            const token = await getUbexToken();
            const results = [];
            
            for (const o of orders) {
                try {
                    const ubexRes = await createUbexShipment(token, {
                        first_name: o.customerName?.split(' ').slice(0, -1).join(' ') || "Customer",
                        last_name: o.customerName?.split(' ').pop() || "",
                        mobile: o.customerPhone || "00000000",
                        road: o.address || "Standard Road",
                        building: "",
                        block: "",
                        floor: "",
                        unit: "",
                        extra_dir: o.address || "",
                        shipment_reference: o.posOrderId || String(o.id),
                        pieces: o.quantity || 1,
                        weight: o.quantity || 1,
                        declared_value: parseFloat(o.totalValue) || 10,
                        content: typeof o.products === 'string' ? o.products.slice(0, 100) : "Health/Beauty"
                    });
                    
                    results.push({ id: o.id, success: true, trackingCode: ubexRes.tracking || "UBEX-OK" });
                } catch (e: any) {
                    results.push({ id: o.id, success: false, error: e.message });
                }
            }
            
            return NextResponse.json({ success: true, results });
        }

        // ─── AUTO PUSH: Bahrain Packing orders → UBEX ─────────────────────────
        if (action === "auto_push_bahrain") {
            const config = SHIPPING_POS_CONFIG;
            const bahrain = config.poscake.shops.find(s => s.name === "Bahrain");
            if (!bahrain) {
                return NextResponse.json({ success: false, error: "Không tìm thấy cấu hình shop Bahrain" }, { status: 400 });
            }

            // Fetch Bahrain orders with status=8 (packing) from POS
            const url = `${config.poscake.api_url}/shops/${bahrain.shop_id}/orders?api_key=${bahrain.api_key}&page=1&page_size=100&status=8`;
            const posRes = await fetch(url);
            const posData = await posRes.json();
            const packingOrders = posData.data || [];

            if (packingOrders.length === 0) {
                return NextResponse.json({ success: true, pushed: 0, message: "Không có đơn Bahrain đang đóng hàng mới" });
            }

            // Filter: only orders WITHOUT existing UBEX tracking (partner.extend_code is empty/null)
            const noTrackOrders = packingOrders.filter((o: any) => !o.partner?.extend_code);

            if (noTrackOrders.length === 0) {
                return NextResponse.json({ success: true, pushed: 0, message: "Tất cả đơn đang đóng hàng đã được đẩy UBEX rồi" });
            }

            // ─── DEDUP: Check which orders already exist on UBEX ───
            const token = await getUbexToken();
            let existingRefs = new Set<string>();
            try {
                const ubexListRes = await fetch(`https://ubex-clients.apis.delivery/api/v2/shipments?limit=100&sort=-created_at`, {
                    headers: {
                        "authorization": `Bearer ${token}`,
                        "x-logistechs-client": "eship_web/2.0.155",
                        "accept": "application/json"
                    }
                });
                if (ubexListRes.ok) {
                    const ubexList = await ubexListRes.json();
                    const shipments = ubexList.data || [];
                    shipments.forEach((s: any) => {
                        if (s.sender_barcode) existingRefs.add(String(s.sender_barcode));
                    });
                }
            } catch (e) {
                console.error("[UBEX] Failed to fetch existing shipments for dedup:", e);
            }

            // Filter out orders already pushed to UBEX
            const newOrders = noTrackOrders.filter((o: any) => !existingRefs.has(String(o.id)));

            if (newOrders.length === 0) {
                return NextResponse.json({ success: true, pushed: 0, message: "Tất cả đơn đang đóng hàng đã có trên UBEX rồi (dedup check)", skippedByDedup: noTrackOrders.length });
            }

            // Push each new order to UBEX
            const results = [];

            for (const o of newOrders) {
                try {
                    const customerName = o.bill_full_name || o.customer?.name || "Customer";
                    const nameParts = customerName.trim().split(' ');
                    const lastName = nameParts.length > 1 ? nameParts.pop() : "";
                    const firstName = nameParts.join(' ') || "Customer";

                    const phone = o.bill_phone_number || (o.customer?.phone_numbers && o.customer.phone_numbers[0]) || "";
                    
                    // Parse address from shipping_address object
                    let road = "", building = "0", block = "", floor = "", unit = "", extraDir = "";
                    if (typeof o.shipping_address === 'object' && o.shipping_address !== null) {
                        const rawAddr = o.shipping_address.address || "";
                        extraDir = o.shipping_address.full_address || rawAddr;
                        // Try to extract building/road/block from address text
                        // Common patterns: "House 1046, Road 1618, Block 316"
                        const buildMatch = rawAddr.match(/(?:House|Bldg|Building|Flat|Villa|Apt)\s*(\S+)/i);
                        const roadMatch = rawAddr.match(/(?:Road|Rd)\s*(\S+)/i);
                        const blockMatch = rawAddr.match(/(?:Block)\s*(\S+)/i);
                        building = buildMatch ? buildMatch[1] : "0";
                        road = roadMatch ? roadMatch[1] : rawAddr || "0";
                        block = blockMatch ? blockMatch[1] : "";
                    } else if (typeof o.shipping_address === 'string') {
                        road = o.shipping_address || "0";
                        building = "0";
                        extraDir = o.shipping_address;
                    }

                    // Products
                    const itemsList = o.items || o.order_items || [];
                    const content = itemsList.length > 0
                        ? itemsList.map((item: any) => item?.variation_info?.name || item?.product_name || "Product").join(", ").slice(0, 100)
                        : "Health/Beauty Product";

                    const quantity = itemsList.reduce((sum: number, item: any) => sum + (item.quantity || 1), 0) || o.total_quantity || 1;
                    const codValue = (o.money_to_collect ?? o.total_price_after_sub_discount ?? 0) / 100; // BHD conversion

                    const ubexRes = await createUbexShipment(token, {
                        first_name: firstName,
                        last_name: lastName || "",
                        mobile: phone,
                        road,
                        building,
                        block,
                        floor,
                        unit,
                        extra_dir: extraDir,
                        shipment_reference: String(o.id),
                        pieces: quantity,
                        weight: quantity,
                        declared_value: codValue,
                        content
                    });

                    const trackingCode = ubexRes.tracking || "";

                    // ─── Auto-update POS: tracking + status → Chờ chuyển hàng ───
                    let posUpdated = false;
                    if (trackingCode) {
                        try {
                            const posUpdateUrl = `${config.poscake.api_url}/shops/${bahrain.shop_id}/orders/${o.id}?api_key=${bahrain.api_key}`;
                            const posUpdateRes = await fetch(posUpdateUrl, {
                                method: "PUT",
                                headers: { "content-type": "application/json" },
                                body: JSON.stringify({
                                    partner: {
                                        extend_code: trackingCode,
                                        partner_name: "UBEX Courier Services",
                                        tracking_number: trackingCode
                                    },
                                    status: 15 // Chờ chuyển hàng
                                })
                            });
                            posUpdated = posUpdateRes.ok;
                        } catch (posErr) {
                            console.error("[POS] Failed to update order", o.id, posErr);
                        }
                    }

                    results.push({
                        posId: o.id,
                        success: true,
                        trackingCode: trackingCode || "UBEX-OK",
                        customerName,
                        posUpdated
                    });
                } catch (e: any) {
                    results.push({
                        posId: o.id,
                        success: false,
                        error: e.message,
                        customerName: o.bill_full_name || o.customer?.name || "Unknown"
                    });
                }
            }

            const successCount = results.filter(r => r.success).length;
            return NextResponse.json({
                success: true,
                pushed: successCount,
                total: newOrders.length,
                results,
                message: `Đã tự động đẩy ${successCount}/${newOrders.length} đơn Bahrain lên UBEX`
            });
        }
        
        return NextResponse.json({ success: false, error: "Unknown action" }, { status: 400 });
    } catch(err: any) {
        return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    }
}

// ─── Currency by market ───────────────────────────────────────────────────────
function getCurrency(market: string): string {
    const map: Record<string, string> = {
        USA: "USD", Australia: "AUD",
        Saudi: "SAR", UAE: "AED", Kuwait: "KWD", Oman: "OMR",
        Qatar: "QAR", Bahrain: "BHD", Japan: "JPY", Taiwan: "TWD",
        Romania: "RON", Europe: "EUR"
    };
    return map[market] || "USD";
}
