(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rs = n => "₹" + Number(n).toLocaleString("en-IN");
  const fullName = `${S.name} ${S.tagline}`;
  const waLink = text => `https://wa.me/${S.whatsapp}` + (text ? `?text=${encodeURIComponent(text)}` : "");
  const fallbackImg = name => "data:image/svg+xml;utf8," + encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'><rect width='400' height='400' fill='#eef3ef'/><path d='M150 110l50-20 50 20 50 40-30 40-20-15v135H150V175l-20 15-30-40z' fill='#1f6b35' opacity='.85'/><text x='200' y='370' font-family='sans-serif' font-size='20' text-anchor='middle' fill='#333'>${name.replace(/[<&'"]/g, "")}</text></svg>`).replace(/'/g, "%27");

  // ---------- fill shop details ----------
  document.title = `${fullName} | Style for Everyone`;
  $$("[data-name]").forEach(e => e.textContent = S.name);
  $$("[data-tagline]").forEach(e => e.textContent = S.tagline);
  $$("[data-fullname]").forEach(e => e.textContent = fullName);
  $$("[data-phone]").forEach(e => e.textContent = S.phoneDisplay);
  $$("[data-free]").forEach(e => e.textContent = S.freeDeliveryAbove);
  $$("[data-address]").forEach(e => e.textContent = S.storeAddress);
  $$("[data-tel]").forEach(e => e.href = "tel:+" + S.whatsapp);
  $$("[data-map]").forEach(e => e.href = S.mapLink);
  $$("[data-wa]").forEach(e => e.href = waLink(`Hi ${fullName}, mujhe aapke products ke baare me jaankari chahiye.`));
  $$("[data-cat]").forEach(e => { const u = (S.categoryImages || {})[e.dataset.cat]; if (u) e.src = u; else e.hidden = true; });
  $("#year").textContent = new Date().getFullYear();
  const credit = $("#credit"); credit.textContent = S.credit.text; credit.href = S.credit.link;

  // ---------- hero slider ----------
  const slides = $("#slides"), dots = $("#dots");
  S.heroSlides.forEach((h, i) => {
    slides.insertAdjacentHTML("beforeend", `
      <div class="slide" style="background:${h.bg}">
        <img src="${h.img}" alt="" onerror="this.remove()">
        <div class="txt">
          <div class="kicker">${h.kicker}</div>
          <h1>${h.title}<em>${h.highlight}</em></h1>
          <p>${h.text}</p>
          <a href="#shop" class="btn-dark">Shop Now →</a>
        </div>
      </div>`);
    dots.insertAdjacentHTML("beforeend", `<button aria-label="Slide ${i + 1}"></button>`);
  });
  let cur = 0, timer;
  const go = i => {
    cur = (i + S.heroSlides.length) % S.heroSlides.length;
    slides.style.transform = `translateX(-${cur * 100}%)`;
    $$("button", dots).forEach((d, k) => d.classList.toggle("on", k === cur));
    clearInterval(timer); timer = setInterval(() => go(cur + 1), 5000);
  };
  $("#prev").onclick = () => go(cur - 1);
  $("#next").onclick = () => go(cur + 1);
  $$("button", dots).forEach((d, k) => d.onclick = () => go(k));
  go(0);

  // ---------- products ----------
  let filter = "all", query = "";
  const wish = new Set(JSON.parse(safeGet("wish") || "[]"));
  const grid = $("#grid");
  function render() {
    const list = S.products.filter(p =>
      (filter === "all" || p.category === filter) &&
      p.name.toLowerCase().includes(query));
    $("#empty").hidden = list.length > 0;
    grid.innerHTML = list.map(p => {
      const off = Math.round((1 - p.price / p.mrp) * 100);
      return `<article class="card">
        <div class="pic" data-open="${p.id}">
          <img src="${p.img}" alt="${p.name}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackImg(p.name)}'">
          <button class="heart ${wish.has(p.id) ? "on" : ""}" data-wish="${p.id}" aria-label="Wishlist"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg></button>
        </div>
        <div class="info">
          <h4>${p.name}</h4>
          <div class="price-row"><b>${rs(p.price)}</b><s>${rs(p.mrp)}</s>${off > 0 ? `<span class="off">${off}% OFF</span>` : ""}</div>
          <button class="btn-dark" data-open="${p.id}">🛒 Add to Cart</button>
        </div>
      </article>`;
    }).join("");
  }
  grid.addEventListener("click", e => {
    const w = e.target.closest("[data-wish]");
    if (w) {
      e.stopPropagation();
      const id = +w.dataset.wish;
      wish.has(id) ? wish.delete(id) : wish.add(id);
      w.classList.toggle("on"); safeSet("wish", JSON.stringify([...wish])); return;
    }
    const o = e.target.closest("[data-open]");
    if (o) openModal(+o.dataset.open);
  });
  const setFilter = f => {
    filter = f;
    $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === f));
    render();
  };
  $$("#tabs button").forEach(b => b.onclick = () => setFilter(b.dataset.tab));
  $$("[data-filter]").forEach(a => a.addEventListener("click", () => { setFilter(a.dataset.filter); $("#nav").classList.remove("open"); }));
  render();

  // nav + search
  $("#menuBtn").onclick = () => $("#nav").classList.toggle("open");
  $$("#nav a").forEach(a => a.addEventListener("click", () => {
    $$("#nav a").forEach(x => x.classList.remove("active")); a.classList.add("active");
    $("#nav").classList.remove("open");
  }));
  $("#searchBtn").onclick = () => { $("#searchBar").classList.toggle("open"); $("#searchInput").focus(); };
  $("#searchInput").oninput = e => {
    query = e.target.value.trim().toLowerCase();
    if (query) setFilter("all"); else render();
    $("#shop").scrollIntoView({ behavior: "smooth" });
  };

  // ---------- size modal ----------
  let mProd, mSize, mQty;
  const modal = $("#modal");
  function openModal(id) {
    mProd = S.products.find(p => p.id === id); mSize = null; mQty = 1;
    const img = $("#mImg");
    img.onerror = () => { img.onerror = null; img.src = fallbackImg(mProd.name); };
    img.src = mProd.img; img.alt = mProd.name;
    $("#mName").textContent = mProd.name;
    $("#mPrice").innerHTML = `${rs(mProd.price)} <s>${rs(mProd.mrp)}</s>`;
    $("#mSizes").innerHTML = mProd.sizes.map(s => `<button>${s}</button>`).join("");
    $$("#mSizes button").forEach(b => b.onclick = () => {
      mSize = b.textContent; $$("#mSizes button").forEach(x => x.classList.toggle("on", x === b));
    });
    $("#qVal").textContent = 1;
    modal.hidden = false;
  }
  const closeModal = () => modal.hidden = true;
  $("#closeModal").onclick = closeModal;
  modal.onclick = e => { if (e.target === modal) closeModal(); };
  $("#qMinus").onclick = () => $("#qVal").textContent = mQty = Math.max(1, mQty - 1);
  $("#qPlus").onclick = () => $("#qVal").textContent = mQty = Math.min(20, mQty + 1);
  const needSize = () => { if (!mSize) { toast("Pehle size select karo"); return true; } };
  $("#mAdd").onclick = () => {
    if (needSize()) return;
    addToCart(mProd.id, mSize, mQty); closeModal(); toast("Cart me add ho gaya ✓");
  };
  $("#mBuy").onclick = () => {
    if (needSize()) return;
    addToCart(mProd.id, mSize, mQty); closeModal(); openCart();
  };

  // ---------- cart ----------
  let cart = JSON.parse(safeGet("cart") || "[]");
  const save = () => { safeSet("cart", JSON.stringify(cart)); drawCart(); };
  function addToCart(id, size, qty) {
    const ex = cart.find(c => c.id === id && c.size === size);
    ex ? ex.qty += qty : cart.push({ id, size, qty });
    save();
  }
  const totals = () => {
    const sub = cart.reduce((s, c) => s + (S.products.find(p => p.id === c.id)?.price || 0) * c.qty, 0);
    const del = sub === 0 || sub >= S.freeDeliveryAbove ? 0 : S.deliveryCharge;
    return { sub, del, total: sub + del };
  };
  function drawCart() {
    cart = cart.filter(c => S.products.some(p => p.id === c.id));
    $("#cartCount").textContent = cart.reduce((s, c) => s + c.qty, 0);
    const body = $("#cartItems");
    $("#cartFoot").hidden = !cart.length;
    if (!cart.length) { body.innerHTML = `<p class="cart-empty">Cart khali hai 🛍️</p>`; return; }
    body.innerHTML = cart.map((c, i) => {
      const p = S.products.find(x => x.id === c.id);
      return `<div class="ci">
        <img src="${p.img}" alt="" onerror="this.onerror=null;this.src='${fallbackImg(p.name)}'">
        <div><b>${p.name}</b><br><small>Size: ${c.size} · ${rs(p.price)}</small><br>
          <span class="qty"><button data-dec="${i}">−</button><span>${c.qty}</span><button data-inc="${i}">+</button></span></div>
        <button class="rm" data-rm="${i}">Remove</button>
      </div>`;
    }).join("");
    const t = totals();
    $("#subtotal").textContent = rs(t.sub);
    $("#delivery").textContent = t.del ? rs(t.del) : "FREE";
    $("#total").textContent = rs(t.total);
  }
  $("#cartItems").onclick = e => {
    const d = e.target.dataset;
    if (d.inc) cart[d.inc].qty++;
    else if (d.dec) cart[d.dec].qty > 1 ? cart[d.dec].qty-- : cart.splice(d.dec, 1);
    else if (d.rm) cart.splice(d.rm, 1);
    else return;
    save();
  };
  const openCart = () => { $("#drawer").classList.add("on"); $("#overlay").classList.add("on"); };
  const closeCart = () => { $("#drawer").classList.remove("on"); $("#overlay").classList.remove("on"); };
  $("#cartBtn").onclick = openCart; $("#closeCart").onclick = closeCart; $("#overlay").onclick = closeCart;
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeCart(); closeModal(); } });
  drawCart();

  // ---------- checkout -> WhatsApp ----------
  $("#checkout").onsubmit = e => {
    e.preventDefault();
    if (!cart.length) return;
    const f = Object.fromEntries(new FormData(e.target));
    const t = totals();
    const orderId = "ORD" + Date.now().toString().slice(-6);
    const lines = cart.map((c, i) => {
      const p = S.products.find(x => x.id === c.id);
      return `${i + 1}. ${p.name}\n   Size: ${c.size} | Qty: ${c.qty} | ${rs(p.price * c.qty)}`;
    });
    const msg =
`🛍️ *NEW ORDER — ${fullName}*
Order ID: ${orderId}

${lines.join("\n")}

Subtotal: ${rs(t.sub)}
Delivery: ${t.del ? rs(t.del) : "FREE"}
*Total: ${rs(t.total)}*
Payment: ${f.payment}

👤 *Customer Details*
Name: ${f.name}
Mobile: ${f.phone}
Address: ${f.address}, ${f.city} - ${f.pincode}`;
    window.open(waLink(msg), "_blank");
    cart = []; save(); e.target.reset(); closeCart();
    toast("Order WhatsApp par bhej diya ✓");
  };

  // ---------- helpers ----------
  function toast(t) {
    const el = $("#toast"); el.textContent = t; el.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 2200);
  }
  function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
})();
