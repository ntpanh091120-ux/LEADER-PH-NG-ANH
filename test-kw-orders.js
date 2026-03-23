const axios = require('axios');

async function testKuwait() {
    const shopId = "1328205226";
    const apiKey = "165835d9f2f040cfac94580fcb11f4b9";
    
    // Status 6: Đã hoàn
    // Status 7: Thất bại / 5: Hủy
    
    try {
        // Fetch a few returning/returned orders
        const res6 = await axios.get(`https://pos.pages.fm/api/v1/shops/${shopId}/orders?api_key=${apiKey}&page=1&page_size=10&status=6`);
        console.log("=== ĐÃ HOÀN (Status 6) ===");
        const orders6 = res6.data.data || [];
        for (const o of orders6) {
            console.log(`Order: ${o.id} / ${o.display_id} / ${o.number}`);
            console.log(`  Tracking: ${o.tracking_number} | Partner Extend Code: ${o.partner?.extend_code}`);
            console.log(`  Carrier: ${o.carrier}`);
            console.log(`  Status Name: ${o.status_name} (ID: ${o.status})`);
        }

        // Fetch a few failed orders
        const res7 = await axios.get(`https://pos.pages.fm/api/v1/shops/${shopId}/orders?api_key=${apiKey}&page=1&page_size=10&status=7`);
        console.log("\n=== GIAO THẤT BẠI (Status 7) ===");
        const orders7 = res7.data.data || [];
        for (const o of orders7) {
            console.log(`Order: ${o.id} / ${o.display_id} / ${o.number}`);
            console.log(`  Tracking: ${o.tracking_number} | Partner Extend Code: ${o.partner?.extend_code}`);
            console.log(`  Status Name: ${o.status_name} (ID: ${o.status})`);
        }

        const res5 = await axios.get(`https://pos.pages.fm/api/v1/shops/${shopId}/orders?api_key=${apiKey}&page=1&page_size=10&status=5`);
        console.log("\n=== HỦY (Status 5) ===");
        const orders5 = res5.data.data || [];
        for (const o of orders5) {
            console.log(`Order: ${o.id} / ${o.display_id} / ${o.number}`);
            console.log(`  Tracking: ${o.tracking_number} | Partner Extend Code: ${o.partner?.extend_code}`);
            console.log(`  Status Name: ${o.status_name} (ID: ${o.status})`);
        }
        
    } catch (e) {
        console.error(e.message);
    }
}

testKuwait();
