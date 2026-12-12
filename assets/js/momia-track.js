(function () {
    var API_URL = "https://momia-dashboard.vercel.app/api/track";
    var STORAGE_KEY = "momia_attr";
    var TIMEOUT_MS = 3000;
    var busy = false;
  
    // 1. Simpan parameter iklan dari halaman pertama kunjungan
    function readParams() {
      var p = new URLSearchParams(window.location.search);
      var keys = ["gclid", "fbclid", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
      var found = {};
      var hasAny = false;
      keys.forEach(function (k) {
        var v = p.get(k);
        if (v) { found[k] = v; hasAny = true; }
      });
      return hasAny ? found : null;
    }
  
    function loadAttr() {
      try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}"); } catch (e) { return {}; }
    }
  
    function saveAttr(obj) {
      try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj)); } catch (e) {}
    }
  
    var fresh = readParams();
    if (fresh) {
      fresh.landing_url = window.location.href;
      fresh.referrer = document.referrer || null;
      saveAttr(fresh);
    }

    // Bangunkan server dasbor saat halaman dimuat, supaya klik pertama tidak lambat
    try {
      fetch(API_URL, { mode: "no-cors", cache: "no-store" }).catch(function () {});
    } catch (e) {}
  
    // 2. Kumpulkan data untuk dikirim ke dasbor
    function getCookie(name) {
      var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
      return m ? decodeURIComponent(m[1]) : null;
    }
  
    function buildPayload() {
      var a = loadAttr();
      return {
        gclid: a.gclid || null,
        fbclid: a.fbclid || null,
        fbc: getCookie("_fbc"),
        fbp: getCookie("_fbp"),
        utm_source: a.utm_source || null,
        utm_medium: a.utm_medium || null,
        utm_campaign: a.utm_campaign || null,
        utm_content: a.utm_content || null,
        utm_term: a.utm_term || null,
        landing_url: a.landing_url || window.location.href,
        referrer: a.referrer || document.referrer || null
      };
    }
  
    function requestRefCode() {
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
  
      return fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
        keepalive: true,
        signal: controller ? controller.signal : undefined
      })
        .then(function (r) { return r.json(); })
        .then(function (d) { return d && d.ok ? d.ref_code : null; })
        .catch(function () { return null; })
        .finally(function () { clearTimeout(timer); });
    }
  
    // 3. Tambahkan kode referensi ke teks pesan WhatsApp
    function withRef(href, ref) {
      if (!ref) return href;
      try {
        var url = new URL(href);
        var text = url.searchParams.get("text") || "Halo Momia, saya mau tanya produknya.";
        url.searchParams.set("text", "[Ref: " + ref + "]\n" + text);
        url.search = url.search.replace(/\+/g, "%20");
        return url.toString();
      } catch (e) {
        return href;
      }
    }
  
    // 4. Tangkap klik pada semua tombol/link WhatsApp
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
      if (!a) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; // biarkan perilaku bawaan
  
      e.preventDefault();
      if (busy) return;
      busy = true;
  
      var href = a.href;
      // Tab dibuka lebih awal supaya tidak diblokir popup blocker
      var win = a.target === "_blank" ? window.open("", "_blank") : null;
  
      requestRefCode().then(function (ref) {
        var target = withRef(href, ref);
        if (win && !win.closed) win.location.href = target;
        else window.location.href = target;
        busy = false;
      });
    });
  })();