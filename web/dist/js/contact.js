const form = document.querySelector("#contact-form");
const status = document.querySelector("#contact-status");
if (form && status) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const button = form.querySelector("button[type=submit]");
    const data = Object.fromEntries(new FormData(form));
    data.acknowledged = form.elements.acknowledged.checked;
    button.disabled = true;
    status.dataset.state = "";
    status.textContent = "Gönderiliyor…";
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Mesaj gönderilemedi.");
      status.dataset.state = "success";
      status.textContent = result.message;
      form.reset();
    } catch (error) {
      status.dataset.state = "error";
      status.textContent = error.message === "Failed to fetch" ? "Sunucuya ulaşılamadı. Tekrar deneyin." : error.message;
    } finally {
      button.disabled = false;
    }
  });
}
