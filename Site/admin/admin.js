import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../../portfolio-config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const BUCKET = "portfolio";
const $ = (selector) => document.querySelector(selector);
let highlights = [];

function notify(message, isError = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.className = "on" + (isError ? " err" : "");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => (toast.className = ""), 3000);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

async function resultOf(query, successMessage) {
  const { error } = await query;
  if (error) {
    notify(error.message || "Não foi possível salvar a alteração.", true);
    return false;
  }
  if (successMessage) notify(successMessage);
  return true;
}

function instagramUrl(value) {
  const match = String(value).trim().match(/instagram\.com\/(?:[^/?#]+\/)?(p|reel|reels|tv)\/([\w-]+)/i);
  if (!match) return null;
  const kind = match[1].toLowerCase() === "reels" ? "reel" : match[1].toLowerCase();
  return "https://www.instagram.com/" + kind + "/" + match[2] + "/";
}

async function uploadFile(file, folder) {
  const types = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/quicktime", "video/webm"];
  if (!types.includes(file.type)) throw new Error("Formato não permitido. Use JPG, PNG, WebP, MP4, MOV ou WebM.");
  if (file.size > 50 * 1024 * 1024) throw new Error("O limite por arquivo é 50 MB.");
  const extension = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = folder + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + extension;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type, cacheControl: "31536000", upsert: false
  });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

async function deleteStoredFile(publicUrl) {
  if (!publicUrl) return;
  try {
    const parsed = new URL(publicUrl, location.origin);
    const marker = "/storage/v1/object/public/" + BUCKET + "/";
    const index = parsed.pathname.indexOf(marker);
    if (index < 0) return;
    const objectPath = decodeURIComponent(parsed.pathname.slice(index + marker.length));
    if (objectPath) {
      const { error } = await supabase.storage.from(BUCKET).remove([objectPath]);
      if (error) console.warn("Falha ao remover arquivo do Storage:", error.message);
    }
  } catch (error) {
    console.warn("URL de arquivo inválida:", error);
  }
}

async function loadHighlights() {
  const { data, error } = await supabase
    .from("portfolio_highlights")
    .select("*, portfolio_items(*)")
    .order("position");
  if (error) {
    notify(error.message, true);
    return;
  }
  highlights = (data || []).map((item) => ({
    ...item,
    items: (item.portfolio_items || []).sort((a, b) => a.position - b.position)
  }));
  render();
}

function itemMarkup(item, index, total) {
  const thumb = item.type === "image"
    ? '<div class="media-thumb" style="background-image:url(&quot;' + escapeHtml(item.src) + '&quot;)"></div>'
    : item.type === "video"
      ? '<div class="media-thumb"><video src="' + escapeHtml(item.src) + '#t=0.5" muted preload="metadata"></video><span class="media-play">▶</span></div>'
      : '<div class="media-thumb instagram-thumb"><span>◎</span></div>';
  const kind = item.type === "instagram" ? "Instagram" : item.type === "video" ? "Take / vídeo" : "Frame / foto";
  return '<article class="content-row" data-item-id="' + item.id + '">' + thumb +
    '<div class="content-info"><span class="eyebrow">' + kind + '</span>' +
    '<input class="caption-input" type="text" value="' + escapeHtml(item.caption) + '" placeholder="Adicionar uma legenda..." data-action="caption" aria-label="Legenda do registro"></div>' +
    '<div class="content-actions"><button class="icon-btn" title="Mover para cima" aria-label="Mover para cima" data-action="item-up" ' + (index === 0 ? "disabled" : "") + '>↑</button>' +
    '<button class="icon-btn" title="Mover para baixo" aria-label="Mover para baixo" data-action="item-down" ' + (index === total - 1 ? "disabled" : "") + '>↓</button>' +
    '<button class="icon-btn danger" title="Excluir registro" aria-label="Excluir registro" data-action="item-delete">×</button></div></article>';
}

function render() {
  const list = $("#list");
  const totalItems = highlights.reduce((sum, highlight) => sum + highlight.items.length, 0);
  const published = highlights.filter((highlight) => highlight.published).length;
  $("#statHighlights").textContent = highlights.length;
  $("#statItems").textContent = totalItems;
  $("#statPublished").textContent = published;
  $("#listCount").textContent = highlights.length + (highlights.length === 1 ? " produção" : " produções");

  if (!highlights.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">✳</div><h3>Seu portfólio começa aqui</h3><p>Crie sua primeira produção para organizar os trabalhos por categoria, evento ou estilo.</p><button class="primary-btn" data-action="create-first">＋ Criar primeiro destaque</button></div>';
    return;
  }

  list.innerHTML = highlights.map((highlight, index) => {
    const items = highlight.items.map((item, itemIndex) => itemMarkup(item, itemIndex, highlight.items.length)).join("");
    const cover = highlight.cover_url
      ? '<button type="button" class="collection-cover" data-action="cover" aria-label="Alterar capa" style="background-image:url(&quot;' + escapeHtml(highlight.cover_url) + '&quot;)"><span class="cover-edit">Editar capa</span></button>'
      : '<button type="button" class="collection-cover cover-empty" data-action="cover"><span>＋</span><small>Adicionar capa</small></button>';
    return '<section class="collection-card" data-highlight-id="' + highlight.id + '">' +
      '<div class="collection-head">' + cover +
      '<div class="collection-meta"><div class="collection-title-line"><span class="eyebrow">PRODUÇÃO ' + String(index + 1).padStart(2,"0") + '</span>' +
      '<span class="status-pill ' + (highlight.published ? "is-live" : "is-hidden") + '"><i></i>' + (highlight.published ? "Publicado" : "Oculto") + '</span></div>' +
      '<input class="title-input" type="text" maxlength="80" value="' + escapeHtml(highlight.title) + '" data-action="title" aria-label="Nome do destaque">' +
      '<div class="collection-subline"><span>' + highlight.items.length + (highlight.items.length === 1 ? " registro" : " registros") + '</span><label class="publish-toggle"><input type="checkbox" data-action="published" ' + (highlight.published ? "checked" : "") + '><span class="toggle-track"></span><span>Exibir no site</span></label></div></div>' +
      '<div class="collection-actions"><button class="icon-btn" title="Mover produção para cima" aria-label="Mover para cima" data-action="highlight-up" ' + (index === 0 ? "disabled" : "") + '>↑</button>' +
      '<button class="icon-btn" title="Mover produção para baixo" aria-label="Mover para baixo" data-action="highlight-down" ' + (index === highlights.length - 1 ? "disabled" : "") + '>↓</button>' +
      '<button class="icon-btn danger" title="Excluir produção" aria-label="Excluir produção" data-action="highlight-delete">×</button></div></div>' +
      '<div class="collection-content"><div class="section-label"><span>CONTEÚDOS</span><span>' + String(highlight.items.length).padStart(2,"0") + '</span></div>' +
      (items || '<div class="no-content">Esta produção ainda não possui registros.</div>') +
      '<div class="add-content"><div class="add-heading"><span class="add-symbol">＋</span><div><strong>Adicionar registro</strong><small>Fotos, vídeos ou publicações do Instagram</small></div></div>' +
      '<label class="upload-zone"><input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" data-action="file"><span class="upload-icon">↥</span><span><b>Escolher arquivo</b><small>JPG, PNG, WebP, MP4, MOV ou WebM · até 50 MB</small></span></label>' +
      '<div class="or-divider"><span>OU ADICIONE UM LINK</span></div>' +
      '<input class="link-input" type="url" placeholder="https://www.instagram.com/reel/..." data-action="instagram">' +
      '<input class="caption-new" type="text" placeholder="Legenda (opcional)" data-action="new-caption">' +
      '<div class="add-footer"><div class="prog" hidden><i></i></div><button class="primary-btn add-btn" data-action="add">Adicionar à produção <span>↗</span></button></div></div></div></section>';
  }).join("");
}
async function moveItem(table, collection, index, nextIndex) {
  if (nextIndex < 0 || nextIndex >= collection.length) return;
  const current = collection[index];
  const adjacent = collection[nextIndex];
  const currentPosition = current.position;
  const adjacentPosition = adjacent.position;
  const first = await resultOf(supabase.from(table).update({ position: adjacentPosition }).eq("id", current.id));
  if (!first) return;
  const second = await resultOf(supabase.from(table).update({ position: currentPosition }).eq("id", adjacent.id));
  if (second) await loadHighlights();
}

let coverTarget = null;
$("#coverFile").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file || !coverTarget) return;
  if (!file.type.startsWith("image/")) return notify("A capa precisa ser uma imagem.", true);
  try {
    notify("Enviando capa…");
    const url = await uploadFile(file, coverTarget);
    const saved = await resultOf(
      supabase.from("portfolio_highlights").update({ cover_url: url }).eq("id", coverTarget),
      "Capa atualizada."
    );
    if (saved) await loadHighlights();
  } catch (error) {
    notify(error.message, true);
  }
});

$("#list").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.tagName === "INPUT") return;
  const action = button.dataset.action;
  if (action === "create-first") {
    $("#newH").click();
    return;
  }
  const section = button.closest("[data-highlight-id]");
  if (!section) return;
  const highlight = highlights.find((item) => item.id === section.dataset.highlightId);
  const itemElement = button.closest("[data-item-id]");
  const item = itemElement && highlight.items.find((entry) => entry.id === itemElement.dataset.itemId);

  if (action === "cover") {
    coverTarget = highlight.id;
    $("#coverFile").click();
    return;
  }
  if (action === "highlight-up" || action === "highlight-down") {
    return moveItem("portfolio_highlights", highlights, highlights.indexOf(highlight),
      highlights.indexOf(highlight) + (action === "highlight-up" ? -1 : 1));
  }
  if (action === "item-up" || action === "item-down") {
    return moveItem("portfolio_items", highlight.items, highlight.items.indexOf(item),
      highlight.items.indexOf(item) + (action === "item-up" ? -1 : 1));
  }
  if (action === "highlight-delete") {
    if (!confirm('Excluir "' + highlight.title + '" e todo o registro dele?')) return;
    for (const entry of highlight.items) if (entry.type !== "instagram") await deleteStoredFile(entry.src);
    await deleteStoredFile(highlight.cover_url);
    if (await resultOf(supabase.from("portfolio_highlights").delete().eq("id", highlight.id), "Destaque excluído.")) {
      await loadHighlights();
    }
    return;
  }
  if (action === "item-delete") {
    if (!confirm("Remover este registro?")) return;
    if (await resultOf(supabase.from("portfolio_items").delete().eq("id", item.id), "Registro removido.")) {
      if (item.type !== "instagram") await deleteStoredFile(item.src);
      await loadHighlights();
    }
    return;
  }
  if (action === "add") {
    const file = section.querySelector('[data-action="file"]').files[0];
    const rawInstagram = section.querySelector('[data-action="instagram"]').value.trim();
    const caption = section.querySelector('[data-action="new-caption"]').value.trim();
    let entry;
    if (file) {
      entry = { type: file.type.startsWith("video/") ? "video" : "image", file };
    } else if (rawInstagram) {
      const src = instagramUrl(rawInstagram);
      if (!src) return notify("Link do Instagram inválido.", true);
      entry = { type: "instagram", src };
    } else {
      return notify("Selecione uma imagem, vídeo ou link de publicação.", true);
    }

    button.disabled = true;
    section.querySelector(".prog").hidden = !entry.file;
    try {
      const src = entry.file ? await uploadFile(entry.file, highlight.id) : entry.src;
      const position = (highlight.items.at(-1)?.position ?? -1) + 1;
      const inserted = await supabase.from("portfolio_items").insert({
        highlight_id: highlight.id, type: entry.type, src, caption, position
      });
      if (inserted.error) throw inserted.error;
      if (!highlight.cover_url && entry.type === "image") {
        await supabase.from("portfolio_highlights").update({ cover_url: src }).eq("id", highlight.id);
      }
      notify("Registro adicionado.");
      await loadHighlights();
    } catch (error) {
      notify(error.message, true);
    } finally {
      button.disabled = false;
      section.querySelector(".prog").hidden = true;
    }
  }
});

$("#list").addEventListener("change", async (event) => {
  const input = event.target;
  const section = input.closest("[data-highlight-id]");
  if (!section) return;
  const highlight = highlights.find((item) => item.id === section.dataset.highlightId);
  if (input.dataset.action === "title") {
    const title = input.value.trim();
    if (!title) return notify("O nome não pode ficar vazio.", true);
    if (title.length > 80) return notify("O nome pode ter até 80 caracteres.", true);
    await resultOf(supabase.from("portfolio_highlights").update({ title }).eq("id", highlight.id), "Nome salvo.");
  }
  if (input.dataset.action === "published") {
    const saved = await resultOf(supabase.from("portfolio_highlights").update({ published: input.checked }).eq("id", highlight.id),
      input.checked ? "Destaque publicado." : "Destaque ocultado.");
    if (saved) await loadHighlights();
  }
  if (input.dataset.action === "caption") {
    const itemId = input.closest("[data-item-id]").dataset.itemId;
    await resultOf(supabase.from("portfolio_items").update({ caption: input.value.trim() }).eq("id", itemId), "Legenda salva.");
  }
});

$("#newH").addEventListener("click", async () => {
  const title = prompt("Nome da produção (ex.: Casamentos)");
  if (!title || !title.trim()) return;
  if (title.trim().length > 80) return notify("O nome pode ter até 80 caracteres.", true);
  const position = (highlights.at(-1)?.position ?? -1) + 1;
  if (await resultOf(supabase.from("portfolio_highlights").insert({
    title: title.trim(), position
  }), "Destaque criado.")) await loadHighlights();
});

async function openPanel(session) {
  const { data, error } = await supabase.from("portfolio_admins")
    .select("user_id").eq("user_id", session.user.id).maybeSingle();
  if (error || !data) {
    await supabase.auth.signOut();
    $("#login").hidden = false;
    $("#lerr").textContent = "Este usuário não está autorizado como administrador.";
    return;
  }
  $("#login").hidden = true;
  $("#panel").hidden = false;
  await loadHighlights();
}

$("#login").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("#lerr").textContent = "";
  const { data, error } = await supabase.auth.signInWithPassword({
    email: $("#em").value.trim(), password: $("#pw").value
  });
  if (error) $("#lerr").textContent = "E-mail ou senha incorretos.";
  else await openPanel(data.session);
});

$("#out").addEventListener("click", async () => {
  await supabase.auth.signOut();
  location.reload();
});

const { data: sessionData } = await supabase.auth.getSession();
if (sessionData.session) await openPanel(sessionData.session);
else $("#login").hidden = false;