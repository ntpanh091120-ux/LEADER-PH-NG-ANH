const email = "Info@Cargo-afc.com";
const password = "PAKindia@001";

async function testLogin() {
  const loginUrl = "https://ubex-clients.apis.delivery/api/v2/account/login";
  
  const payload = {
    email: email,
    password: password
  };

  const headers = {
    "content-type": "application/json",
    "x-logistechs-client": "eship_web/2.0.155",
    "accept": "application/json"
  };

  try {
    const res = await fetch(loginUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    console.log("LOGIN RESPONSE STATUS:", res.status);
    console.log("LOGIN RESPONSE DATA:", JSON.stringify(data, null, 2));
  } catch(e) {
    console.error(e);
  }
}

testLogin();
