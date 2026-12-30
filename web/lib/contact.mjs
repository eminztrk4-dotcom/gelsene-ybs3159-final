import { randomUUID } from "node:crypto";
const recent = new Map();

export async function handleContact(req, res) {
  const reply = (status, message) => {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ message }));
  };
  if (req.method !== "POST") return reply(405, "Yalnızca POST desteklenir.");
  if (!req.headers["content-type"]?.startsWith("application/json")) return reply(415, "JSON gerekli.");
  try {
    let data = req.body;
    if (data === undefined) {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += Buffer.byteLength(chunk);
        if (size > 16000) return reply(413, "Mesaj çok uzun.");
        chunks.push(Buffer.from(chunk));
      }
      data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } else if (typeof data === "string") {
      data = JSON.parse(data);
    }
    if (!data || typeof data !== "object") return reply(400, "Geçersiz istek.");
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const subject = typeof data.subject === "string" ? data.subject.trim() : "";
    const message = typeof data.message === "string" ? data.message.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !subject || subject.length > 120 || /[\r\n]/.test(subject) ||
        !message || message.length > 1500) return reply(400, "Lütfen alanları geçerli şekilde doldurun.");
    if (!/^[^@\s]+@example\.(com|net|org)$/i.test(email) || data.acknowledged !== true)
      return reply(400, "Yalnızca örnek e-posta adresi ve test verisi kullanın.");
    const port = Number(process.env.CRM_PORT || 5174);
    if (!Number.isInteger(port) || port<1 || port>65535) return reply(503,"CRM portunu kontrol edin.");
    const key = req.socket.remoteAddress || "unknown";
    const now = Date.now();
    for (const [id, entry] of recent) if (now - entry.time > 60000) recent.delete(id);
    const entry = recent.get(key) || { time: now, count: 0 };
    if (entry.count >= 5) return reply(429, "Çok fazla istek. Lütfen bir dakika sonra tekrar deneyin.");
    entry.count++;
    recent.set(key, entry);
    const origin = 'http://127.0.0.1:' + port;
    const result = await fetch(origin+'/api/public/contact', {
      method: 'POST', redirect: 'error',
      headers: { 'Content-Type':'application/json', Origin:origin },
      body: JSON.stringify({name:'Web demo',email,topic:subject,message,acknowledged:true,requestId:randomUUID()}),
      signal: AbortSignal.timeout(5000)
    });
    if (result.status===429) return reply(429,'Bir dakika sonra tekrar deneyin.');
    if (result.status!==201) return reply(502,'CRM kaydı oluşturulamadı.');
    return reply(201,'Mesajınız demo CRM paneline kaydedildi.');
  } catch (error) {
    if (error instanceof SyntaxError) return reply(400,'Geçersiz istek.');
    return reply(503,'Yerel CRM sunucusuna ulaşılamadı. CRM’i başlatıp tekrar deneyin.');
  }
}
