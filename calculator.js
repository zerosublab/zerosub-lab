(function () {
  const cfg = window.ZEROSUB_CONFIG || {
    starterUrl: "https://zerosublab.gumroad.com/l/starter-tracker",
    proUrl: "https://zerosublab.gumroad.com/l/finance-os-pro",
    bundleUrl: "https://zerosublab.gumroad.com/l/complete-bundle",
    youtubeUrl: "https://www.youtube.com/@ZeroSubLab",
    proPrice: 19,
    compoundedApy: 0.07,
  };

  // --- UTM Attribution Passthrough ---
  const incoming = new URLSearchParams(window.location.search);
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const utms = new URLSearchParams();
  for (const k of utmKeys) {
    const val = incoming.get(k);
    if (val) utms.set(k, val);
  }

  function appendUtm(baseUrl) {
    try {
      const u = new URL(baseUrl);
      for (const [k, v] of utms.entries()) {
        u.searchParams.set(k, v);
      }
      return u.toString();
    } catch {
      return baseUrl;
    }
  }

  function wireLinks(selector, url, withUtm = true) {
    document.querySelectorAll(selector).forEach((el) => {
      el.setAttribute("href", withUtm ? appendUtm(url) : url);
    });
  }

  wireLinks(".js-cta-starter", cfg.starterUrl);
  wireLinks(".js-cta-pro", cfg.proUrl);
  wireLinks(".js-cta-bundle", cfg.bundleUrl);
  wireLinks(".js-cta-youtube", cfg.youtubeUrl, false);

  // --- Subscription Creep Calculator ---
  const defaultSubs = [
    { id: "netflix", name: "Netflix (Standard)", cat: "Streaming", monthly: 17.99, active: true },
    { id: "spotify", name: "Spotify Duo", cat: "Streaming", monthly: 16.99, active: true },
    { id: "budget", name: "Budgeting SaaS App", cat: "Finance", monthly: 14.99, active: true },
    { id: "cloud", name: "Cloud Storage 2TB", cat: "Cloud", monthly: 9.99, active: false },
    { id: "bundle", name: "Extra Streaming Bundle", cat: "Streaming", monthly: 19.99, active: true },
    { id: "ai", name: "AI Productivity App", cat: "Productivity", monthly: 20.0, active: false },
    { id: "adobe", name: "Creative Suite Plan", cat: "Design", monthly: 59.99, active: false },
    { id: "fitness", name: "Fitness App Pro", cat: "Health", monthly: 14.99, active: true },
  ];

  const state = {
    subs: defaultSubs.map((s) => ({ ...s })),
  };

  const subListEl = document.getElementById("subList");
  const totalMonthlyEl = document.getElementById("totalMonthly");
  const totalAnnualEl = document.getElementById("totalAnnual");
  const totalFiveYearEl = document.getElementById("totalFiveYear");
  const verdictEl = document.getElementById("verdictBox");
  const formEl = document.getElementById("customSubForm");
  const customNameEl = document.getElementById("customName");
  const customPriceEl = document.getElementById("customPrice");
  const customErrorEl = document.getElementById("customError");

  const fmtUsd = (n) =>
    "$" +
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  function calcFutureValue5Yr(monthlyContribution, annualRate) {
    const r = annualRate / 12;
    const n = 60;
    if (monthlyContribution <= 0) return 0;
    return monthlyContribution * ((Math.pow(1 + r, n) - 1) / r);
  }

  function render() {
    subListEl.innerHTML = "";
    state.subs.forEach((sub) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sub-item" + (sub.active ? " active" : "");
      btn.setAttribute("aria-pressed", String(sub.active));
      btn.dataset.subId = sub.id;

      const info = document.createElement("span");
      info.className = "sub-item-info";
      const nm = document.createElement("span");
      nm.className = "sub-item-name";
      nm.textContent = sub.name;
      const ct = document.createElement("span");
      ct.className = "sub-item-cat";
      ct.textContent = sub.cat + (sub.active ? " · Included" : " · Click to add");
      info.appendChild(nm);
      info.appendChild(ct);

      const pr = document.createElement("span");
      pr.className = "sub-item-price mono";
      pr.textContent = fmtUsd(sub.monthly) + "/mo";

      btn.appendChild(info);
      btn.appendChild(pr);
      btn.addEventListener("click", () => {
        sub.active = !sub.active;
        render();
      });
      subListEl.appendChild(btn);
    });

    const monthlyTotal = state.subs.reduce((acc, s) => acc + (s.active ? s.monthly : 0), 0);
    const annualTotal = monthlyTotal * 12;
    const fiveYearFv = calcFutureValue5Yr(monthlyTotal, cfg.compoundedApy || 0.07);

    totalMonthlyEl.textContent = fmtUsd(monthlyTotal);
    totalAnnualEl.textContent = fmtUsd(annualTotal);
    totalFiveYearEl.textContent = fmtUsd(fiveYearFv);

    if (monthlyTotal <= 0) {
      verdictEl.textContent = "Zero recurring drain selected — toggle any app on the left to test your real stack.";
    } else {
      const multiple = (annualTotal / (cfg.proPrice || 19)).toFixed(0);
      verdictEl.textContent = `Cutting just 1–2 of these pays for ZeroSub Pro ($${cfg.proPrice}) fast — your full stack equals ${multiple}× the cost of a one-time OS every single year.`;
    }
  }

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    customErrorEl.hidden = true;
    const name = customNameEl.value.trim();
    const price = parseFloat(customPriceEl.value);
    if (!name) {
      customErrorEl.textContent = "Please enter a subscription name.";
      customErrorEl.hidden = false;
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 10000) {
      customErrorEl.textContent = "Enter a valid monthly amount between $0.01 and $10,000.";
      customErrorEl.hidden = false;
      return;
    }
    state.subs.push({
      id: "custom_" + Date.now(),
      name,
      cat: "Custom",
      monthly: Math.round(price * 100) / 100,
      active: true,
    });
    customNameEl.value = "";
    customPriceEl.value = "";
    render();
  });

  render();
})();
