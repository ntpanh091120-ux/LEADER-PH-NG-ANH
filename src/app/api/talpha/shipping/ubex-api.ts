// UBEX Shipping API - using native fetch (no axios dependency)
const UBEX_EMAIL = "Info@Cargo-afc.com";
const UBEX_PASS = "PAKindia@001";
const UBEX_API_URL = "https://ubex-clients.apis.delivery/api/v2";

export interface UbexShipmentPayload {
    first_name: string;
    last_name: string;
    mobile: string;
    road: string;
    building: string;
    block: string;
    floor: string;
    unit: string;
    extra_dir: string;
    shipment_reference: string;
    pieces: number;
    weight: number;
    declared_value: number;
    content: string;
}

export async function getUbexToken(): Promise<string> {
    const loginUrl = `${UBEX_API_URL}/account/login`;
    const response = await fetch(loginUrl, {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-logistechs-client": "eship_web/2.0.155",
            "accept": "application/json"
        },
        body: JSON.stringify({
            email: UBEX_EMAIL,
            password: UBEX_PASS
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        console.error("UBEX Login failed:", response.status, errText);
        throw new Error("UBEX Login failed: " + response.status);
    }

    const data = await response.json();
    if (!data.token) {
        console.error("UBEX Login - no token in response:", JSON.stringify(data).slice(0, 200));
        throw new Error("UBEX Login - no token returned");
    }
    return data.token;
}

export async function createUbexShipment(token: string, data: UbexShipmentPayload) {
    const createUrl = `${UBEX_API_URL}/shipments/create`;
    
    const payload = {
        "address_from": "dfc0e0d7-ae6c-47b4-b718-3553fd4f8e16",
        "mobile": data.mobile || "0000000000",
        "mobile2": "",
        "company_name": "",
        "department": "",
        "first_name": data.first_name || "Customer",
        "last_name": data.last_name || "",
        "area": "9eae2cfc-8087-4784-b58d-04ae44350ba2",
        "building": data.building || "0",
        "road": data.road || "",
        "floor": data.floor || "",
        "unit": data.unit || "",
        "extra_dir": data.extra_dir || "",
        "country": "BH",
        "base_product": "d282d62f-69e0-42e3-abfd-64dcd29f26ec",
        "other_products": [
            "120cb1d5-6722-430e-aa03-40cd2d1fac5e"
        ],
        "type": "non-dox",
        "bill_to": "shipper",
        "bill_duties_to": "shipper",
        "content": data.content || "Health/Beauty Product",
        "is_product": false,
        "parcel_value": String(data.declared_value || "10.00"),
        "declared_value": String(data.declared_value || "10.00"),
        "parcel_currency": "BHD",
        "declared_currency": "BHD",
        "paid": 0,
        "pickup_date": new Date().toISOString().split('T')[0],
        "pieces": [
            {
                "weight": String(data.weight || 1),
                "length": "10",
                "width": "10",
                "height": "10",
                "qty": String(data.pieces || 1),
                "value": String(data.declared_value || 10),
                "content": data.content || "Products"
            }
        ],
        "is_gift": false,
        "fragile": false,
        "temperature": false,
        "shipment_reference": data.shipment_reference || "",
        "email": "",
        "extra_note": data.extra_dir
    };

    console.log("[UBEX] Creating shipment for:", data.first_name, data.last_name, "ref:", data.shipment_reference);

    const response = await fetch(createUrl, {
        method: "POST",
        headers: {
            "authorization": `Bearer ${token}`,
            "x-logistechs-client": "eship_web/2.0.155",
            "content-type": "application/json",
            "accept": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const responseText = await response.text();
    console.log("[UBEX] Response status:", response.status, "body:", responseText.slice(0, 300));

    if (!response.ok) {
        throw new Error("UBEX API Error " + response.status + ": " + responseText.slice(0, 200));
    }

    const result = JSON.parse(responseText);
    
    // UBEX sometimes returns HTTP 200 but with validation errors!
    if (result.msg === "Invalid Data" || result.errors) {
        const errorDetails = JSON.stringify(result.errors || result.msg).slice(0, 200);
        console.error("[UBEX] Validation error:", errorDetails);
        throw new Error("UBEX Validation: " + errorDetails);
    }

    // Response structure: { data: { tracking: "UB...", ... }, status: 200, msg: "OK" }
    const shipmentData = result.data || result;
    
    console.log("[UBEX] Tracking:", shipmentData.tracking, "Sender Barcode:", shipmentData.sender_barcode);
    
    return shipmentData;
}
