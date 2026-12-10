/* Destaques públicos do portfólio. O conteúdo é carregado do painel e atualizado por Realtime. */
(async () => {
  const row = document.getElementById("hl-row");
  if (!row) return;
  const fallback = [
    { id: "casamentos", title: "Casamentos", cover: "/img/sobre.png", items: [{ type: "video", src: "/videos/video01.mp4", caption: "Casamento • highlights do grande dia" }] },
    { id: "hamburgueria", title: "Hamburgueria", cover: "/img/hero-mobile.png", items: [{ type: "video", src: "/videos/video02.mp4", caption: "Hamburgueria • reels" }] },
    { id: "estetica", title: "Estética", cover: "/img/hero.png", items: [{ type: "video", src: "/videos/video03.mp4", caption: "Estética • bastidores" }] }
  ];
  let highlights = fallback, supabase = null, viewerOpen = false, refreshPending = false;
  let currentHighlight = 0, currentItem = 0, animation = 0, lastFrame = 0, elapsed = 0, muted = true, paused = false;
  const seenKey = "mt_portfolio_highlights_seen";
  const seen = (() => { try { return JSON.parse(localStorage.getItem(seenKey) || "[]"); } catch { return []; } })();
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  async function loadRemote() {
    const [{ createClient }, config] = await Promise.all([
      import("https://esm.sh/@supabase/supabase-js@2.120.0"),
      import("/portfolio-config.js")
    ]);
    supabase = createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY);
    const { data, error } = await supabase.from("portfolio_highlights")
      .select("id,title,cover_url,position,portfolio_items(type,src,caption,position)")
      .eq("published", true).order("position");
    if (error) throw error;
    return (data || []).map((h) => {
      const items = (h.portfolio_items || []).sort((a, b) => a.position - b.position)
        .map((item) => ({ type: item.type, src: item.src, caption: item.caption }));
      return { id: h.id, title: h.title, items,
        cover: h.cover_url || items.find((item) => item.type === "image")?.src || "" };
    }).filter((h) => h.items.length);
  }

  function render() {
    if (!highlights.length) {
      row.innerHTML = '<p class="hl-hint">Novos trabalhos em breve.</p>';
      return;
    }
    row.innerHTML = highlights.map((h, i) =>
      '<button class="hl' + (seen.includes(h.id) ? ' seen' : '') + '" role="listitem" data-index="' + i +
      '" aria-label="Abrir destaque ' + esc(h.title) + '"><span class="hl-ring"><span class="hl-img" style="background-image:url(&quot;' +
      esc(h.cover) + '&quot;)"></span></span><span class="hl-name">' + esc(h.title) + '</span></button>'
    ).join("");
  }

  function markSeen(id) {
    if (!seen.includes(id)) seen.push(id);
    try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch {}
  }

  const viewer = document.createElement("div");
  viewer.className = "hlv";
  viewer.hidden = true;
  viewer.setAttribute("role", "dialog");
  viewer.setAttribute("aria-modal", "true");
  viewer.innerHTML = '<div class="hlv-bg"></div><div class="hlv-card">' +
    '<div class="hlv-bars"></div><div class="hlv-top"><span class="hlv-av"></span><b class="hlv-name"></b>' +
    '<button class="hlv-btn hlv-mute" aria-label="Ativar ou desativar som">🔇</button>' +
    '<button class="hlv-btn hlv-x" aria-label="Fechar">✕</button></div><div class="hlv-stage"></div>' +
    '<button class="hlv-zone hlv-prev" aria-label="Conteúdo anterior"></button>' +
    '<button class="hlv-zone hlv-next" aria-label="Próximo conteúdo"></button>' +
    '<div class="hlv-foot"><p class="hlv-cap"></p><a class="hlv-cta" href="#contact">QUERO UM VÍDEO ASSIM ↗</a></div></div>' +
    '<button class="hlv-nav hlv-pc" aria-label="Destaque anterior">‹</button>' +
    '<button class="hlv-nav hlv-nc" aria-label="Próximo destaque">›</button>';
  document.body.appendChild(viewer);
  const $ = (selector) => viewer.querySelector(selector);
  const stage = $(".hlv-stage"), bars = $(".hlv-bars");
  let media = null;

  function show(highlightIndex, itemIndex) {
    currentHighlight = highlightIndex;
    currentItem = itemIndex;
    const h = highlights[currentHighlight], item = h.items[currentItem];
    markSeen(h.id);
    row.querySelectorAll(".hl")[currentHighlight]?.classList.add("seen");
    $(".hlv-name").textContent = h.title;
    $(".hlv-av").style.backgroundImage = 'url("' + h.cover + '")';
    $(".hlv-cap").textContent = item.caption || "";
    bars.innerHTML = h.items.map((_, index) => '<span><i style="width:' + (index < itemIndex ? 100 : 0) + '%"></i></span>').join("");
    stage.innerHTML = "";
    stage.classList.remove("fail");
    elapsed = 0;
    paused = false;
    $(".hlv-mute").hidden = item.type !== "video";
    viewer.classList.toggle("ig", item.type === "instagram");
    media = document.createElement(item.type === "video" ? "video" : item.type === "instagram" ? "iframe" : "img");
    if (item.type === "instagram") {
      media.src = item.src.replace(/\/$/, "") + "/embed";
      media.allow = "autoplay; encrypted-media";
      media.setAttribute("scrolling", "no");
    } else {
      media.src = item.src;
      media.onerror = () => stage.classList.add("fail");
      if (item.type === "video") {
        media.muted = muted;
        media.playsInline = true;
        media.autoplay = true;
        media.preload = "auto";
        media.onended = next;
        media.play().catch(() => {});
      }
    }
    stage.appendChild(media);
  }

  function next() {
    const group = highlights[currentHighlight];
    if (currentItem < group.items.length - 1) show(currentHighlight, currentItem + 1);
    else if (currentHighlight < highlights.length - 1) show(currentHighlight + 1, 0);
    else closeViewer();
  }

  function previous() {
    if (elapsed > 1200 || (media && media.currentTime > 1.2)) return show(currentHighlight, currentItem);
    if (currentItem > 0) show(currentHighlight, currentItem - 1);
    else if (currentHighlight > 0) show(currentHighlight - 1, 0);
    else show(0, 0);
  }

  function frame(timestamp) {
    const delta = Math.min(timestamp - lastFrame, 60);
    lastFrame = timestamp;
    const item = highlights[currentHighlight]?.items[currentItem];
    let progress = 0;
    if (item?.type === "video" && media?.duration) progress = media.currentTime / media.duration;
    else {
      if (!paused) elapsed += delta;
      progress = elapsed / (item?.type === "instagram" ? 30000 : 5000);
    }
    const bar = bars.children[currentItem]?.firstElementChild;
    if (bar) bar.style.width = Math.min(progress * 100, 100) + "%";
    if (progress >= 1) next();
    animation = requestAnimationFrame(frame);
  }

  function openViewer(index, origin) {
    if (!highlights[index]) return;
    const rect = origin.getBoundingClientRect();
    viewer.style.setProperty("--ox", rect.left + rect.width / 2 + "px");
    viewer.style.setProperty("--oy", rect.top + rect.height / 2 + "px");
    viewer.hidden = false;
    viewerOpen = true;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => viewer.classList.add("on"));
    show(index, 0);
    lastFrame = performance.now();
    cancelAnimationFrame(animation);
    animation = requestAnimationFrame(frame);
    $(".hlv-x").focus({ preventScroll: true });
  }

  function closeViewer() {
    cancelAnimationFrame(animation);
    viewer.classList.remove("on");
    stage.innerHTML = "";
    document.body.style.overflow = "";
    viewerOpen = false;
    setTimeout(() => { viewer.hidden = true; }, 320);
    if (refreshPending) { refreshPending = false; refresh(); }
  }

  function hold(button, action) {
    let timer = 0, held = false;
    button.addEventListener("pointerdown", () => {
      held = false;
      timer = setTimeout(() => { held = true; paused = true; media?.pause?.(); }, 200);
    });
    const up = () => {
      clearTimeout(timer);
      if (held) { paused = false; media?.play?.().catch?.(() => {}); }
      else if (timer) action();
      timer = 0;
    };
    button.addEventListener("pointerup", up);
    button.addEventListener("pointerleave", () => {
      clearTimeout(timer);
      timer = 0;
      if (held) { paused = false; media?.play?.().catch?.(() => {}); }
    });
  }

  hold($(".hlv-prev"), previous);
  hold($(".hlv-next"), next);
  row.addEventListener("click", (event) => {
    const button = event.target.closest(".hl");
    if (button) openViewer(Number(button.dataset.index), button);
  });
  $(".hlv-x").addEventListener("click", closeViewer);
  $(".hlv-bg").addEventListener("click", closeViewer);
  $(".hlv-cta").addEventListener("click", closeViewer);
  $(".hlv-pc").addEventListener("click", () => currentHighlight > 0 && show(currentHighlight - 1, 0));
  $(".hlv-nc").addEventListener("click", () => currentHighlight < highlights.length - 1 && show(currentHighlight + 1, 0));
  $(".hlv-mute").addEventListener("click", () => {
    muted = !muted;
    if (media) media.muted = muted;
    $(".hlv-mute").textContent = muted ? "🔇" : "🔊";
  });
  document.addEventListener("keydown", (event) => {
    if (viewer.hidden) return;
    if (event.key === "Escape") closeViewer();
    else if (event.key === "ArrowRight") next();
    else if (event.key === "ArrowLeft") previous();
  });

  let touchStart = null;
  viewer.addEventListener("touchstart", (event) => { touchStart = event.touches[0].clientY; }, { passive: true });
  viewer.addEventListener("touchend", (event) => {
    if (touchStart !== null && event.changedTouches[0].clientY - touchStart > 110) closeViewer();
    touchStart = null;
  }, { passive: true });

  async function refresh() {
    if (!supabase) return;
    try {
      const latest = await loadRemote();
      if (viewerOpen) { refreshPending = true; return; }
      highlights = latest;
      render();
    } catch (error) {
      console.warn("Não foi possível atualizar os destaques em tempo real.", error);
    }
  }

  try {
    highlights = await loadRemote();
    render();
    supabase.channel("portfolio-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "portfolio_highlights" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "portfolio_items" }, refresh)
      .subscribe();
  } catch (error) {
    console.warn("Destaques: usando a lista local de reserva.", error);
    render();
  }
})();