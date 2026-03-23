const email = "Info@Cargo-afc.com";
const password = "PAKindia@001";

async function run() {
  // 1. Login
  const loginUrl = "https://ubex-clients.apis.delivery/api/v2/account/login";
  const res = await fetch(loginUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-logistechs-client": "eship_web/2.0.155",
      "accept": "application/json"
    },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  const token = data.token;

  // 2. Fetch areas
  const areasUrl = "https://ubex-clients.apis.delivery/api/v2/areas?country=BH&limit=50";
  const resA = await fetch(areasUrl, {
    headers: {
      "authorization": `Bearer ${token}`,
      "x-logistechs-client": "eship_web/2.0.155",
      "accept": "application/json"
    }
  });

  if (resA.ok) {
    const areasData = await resA.json();
    console.log("AREAS:", JSON.stringify(areasData.data || areasData).slice(0, 500));
  } else {
    console.log("AREAS FAILED", resA.status);
  }

  // 3. Fetch default address_from
  const addrUrl = "https://ubex-clients.apis.delivery/api/v2/addresses";
  const resAddr = await fetch(addrUrl, {
    headers: {
      "authorization": `Bearer ${token}`,
      "x-logistechs-client": "eship_web/2.0.155",
      "accept": "application/json"
    }
  });
  if (resAddr.ok) {
    const addrData = await resAddr.text();
    console.log("ADDRESSES:", addrData.slice(0, 500));
  }
}

run();
