const fs = require('fs');

const shopId = '100943483';
const apiKey = '72ab4b141a4842579308e2b8cd4d5831';
const base = 'https://pos.pages.fm/api/v1';
const ids = [378, 379, 380, 381, 382, 383];

async function run() {
    console.log('=== Step 1: Check current status ===');
    const statuses = {};
    for (const id of ids) {
        const r = await fetch(`${base}/shops/${shopId}/orders/${id}?api_key=${apiKey}`);
        const d = await r.json();
        statuses[id] = d.data?.status;
        console.log(`  ${id}: status=${d.data?.status} track=${d.data?.partner?.extend_code}`);
    }

    console.log('\n=== Step 2: Move orders to status 8 (packing) first ===');
    for (const id of ids) {
        if (statuses[id] === 8) {
            console.log(`  ${id}: already at status 8, skip`);
            continue;
        }
        const r = await fetch(`${base}/shops/${shopId}/orders/${id}?api_key=${apiKey}`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ status: 8 })
        });
        const d = await r.json();
        if (r.status === 200) {
            console.log(`  ${id}: moved to status 8 OK`);
            statuses[id] = 8;
        } else {
            console.log(`  ${id}: FAILED to move to 8 (${r.status}), trying via 1->8...`);
            // Try going through status 1 first
            const r1 = await fetch(`${base}/shops/${shopId}/orders/${id}?api_key=${apiKey}`, {
                method: 'PUT', headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ status: 1 })
            });
            if (r1.status === 200) {
                const r2 = await fetch(`${base}/shops/${shopId}/orders/${id}?api_key=${apiKey}`, {
                    method: 'PUT', headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ status: 8 })
                });
                if (r2.status === 200) {
                    console.log(`  ${id}: moved 1->8 OK`);
                    statuses[id] = 8;
                } else {
                    console.log(`  ${id}: FAILED 1->8 (${r2.status})`);
                }
            } else {
                console.log(`  ${id}: FAILED to move to 1 (${r1.status})`);
            }
        }
    }

    console.log('\n=== Step 3: Move orders from 8 to 9 (Chờ chuyển hàng) ===');
    for (const id of ids) {
        if (statuses[id] !== 8) {
            console.log(`  ${id}: NOT at status 8, skipping (current: ${statuses[id]})`);
            continue;
        }
        const r = await fetch(`${base}/shops/${shopId}/orders/${id}?api_key=${apiKey}`, {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ status: 9 })
        });
        const d = await r.json();
        if (r.status === 200) {
            console.log(`  ${id}: moved to status 9 (Chờ chuyển hàng) OK`);
        } else {
            console.log(`  ${id}: FAILED to move to 9 (${r.status}) ${JSON.stringify(d).slice(0, 100)}`);
        }
    }

    console.log('\n=== Step 4: Verify final status ===');
    for (const id of ids) {
        const r = await fetch(`${base}/shops/${shopId}/orders/${id}?api_key=${apiKey}`);
        const d = await r.json();
        console.log(`  ${id}: final status=${d.data?.status} track=${d.data?.partner?.extend_code}`);
    }
}

run().catch(e => console.error('ERROR:', e.message));
