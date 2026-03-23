const axios = require('axios');
const fs = require('fs');

async function test() {
    const url = 'https://pos.pages.fm/api/v1/shops/1328205216/orders?api_key=67e9307adff44070a44d9c2947f0de80&page=1&page_size=100';
    try {
        const res = await axios.get(url);
        const orders = res.data.data || [];
        
        let statuses = new Set();
        
        for (let i = 1; i <= 5; i++) {
            const pageUrl = `https://pos.pages.fm/api/v1/shops/1328205216/orders?api_key=67e9307adff44070a44d9c2947f0de80&page=${i}&page_size=100`;
            const res = await axios.get(pageUrl);
            const orders = res.data.data || [];
            orders.forEach(o => {
                statuses.add(`StatusName: ${o.status_name} (${o.status}) - Sub: ${o.sub_status}`);
            });
        }
        
        fs.writeFileSync('dump.txt', Array.from(statuses).join('\n'));
        fs.writeFileSync('dump.json', JSON.stringify(orders[0], null, 2));
    } catch (e) {
        console.error(e.message);
    }
}

test();
