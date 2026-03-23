const axios = require('axios');
const fs = require('fs');

async function debugReturned() {
    const shopId = "1328205226"; // Kuwait
    const apiKey = "165835d9f2f040cfac94580fcb11f4b9";
    
    try {
        const url = `https://pos.pages.fm/api/v1/shops/${shopId}/orders?api_key=${apiKey}&page=1&page_size=5&status=6`;
        const res = await axios.get(url);
        const orders = res.data.data;
        
        fs.writeFileSync('returned_debug.json', JSON.stringify(orders, null, 2));
        console.log("Saved to returned_debug.json");
    } catch (e) {
        console.error(e.message);
    }
}

debugReturned();
