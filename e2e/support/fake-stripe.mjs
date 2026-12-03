import http from "node:http";
const intents = new Map();
let n = 0;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const send = (res, code, body) => {
  res.writeHead(code, { "content-type": "application/json", ...cors });
  res.end(JSON.stringify(body));
};
http
  .createServer((req, res) => {
    if (req.method === "OPTIONS") return send(res, 204, {});
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const p = new URL(req.url, "http://x").pathname;
      if (req.method === "POST" && p === "/v1/payment_intents") {
        const f = new URLSearchParams(raw);
        const id = `pi_e2e_${++n}`;
        const i = {
          id, object: "payment_intent", amount: Number(f.get("amount")), amount_received: 0,
          currency: f.get("currency"), livemode: false, status: "requires_payment_method",
          client_secret: `${id}_secret_e2e`,
          metadata: { econsulat_payment_key: f.get("metadata[econsulat_payment_key]") },
        };
        intents.set(id, i);
        return send(res, 200, i);
      }
      let m = p.match(/^\/v1\/payment_intents\/(pi_\w+)$/);
      if (m && req.method === "GET") return intents.has(m[1]) ? send(res, 200, intents.get(m[1])) : send(res, 404, { error: {} });
      m = p.match(/^\/v1\/payment_intents\/(pi_\w+)\/cancel$/);
      if (m && intents.has(m[1])) { intents.get(m[1]).status = "canceled"; return send(res, 200, intents.get(m[1])); }
      m = p.match(/^\/_test\/pay\/(pi_\w+)$/);
      if (m && intents.has(m[1])) { const i = intents.get(m[1]); i.status = "succeeded"; i.amount_received = i.amount; return send(res, 200, i); }
      send(res, 404, { error: { message: "not found" } });
    });
  })
  .listen(12111, "127.0.0.1", () => console.log("fake stripe on 12111"));
