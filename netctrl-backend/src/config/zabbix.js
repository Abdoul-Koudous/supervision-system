const axios = require("axios");
require("dotenv").config();

let authToken = null;

async function login() {
  try {
    const response = await axios.post(process.env.ZABBIX_URL + "/api_jsonrpc.php", {
      jsonrpc: "2.0",
      method:  "user.login",
      params:  {
        username: process.env.ZABBIX_USER,
        password: process.env.ZABBIX_PASSWORD,
      },
      id: 1,
    });
    authToken = response.data.result;
    console.log("✅ Zabbix connecté");
    return authToken;
  } catch (err) {
    console.error("❌ Zabbix erreur :", err.message);
    return null;
  }
}

async function call(method, params) {
  if (!authToken) await login();
  try {
    const response = await axios.post(process.env.ZABBIX_URL + "/api_jsonrpc.php", {
      jsonrpc: "2.0",
      method,
      params,
      auth: authToken,
      id:   1,
    });
    return response.data.result;
  } catch (err) {
    console.error(`❌ Zabbix appel ${method} erreur :`, err.message);
    return null;
  }
}

module.exports = { login, call };