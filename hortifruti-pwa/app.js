(() => {
  'use strict';

  // ==== CONFIG ====
  const WHATSAPP_NUMBER = '5512988134366'; // 55 (BR) + 12 (DDD) + número

  // ==== STATE ====
  /** @type {{id:string, qty:number, item:string, text:string}[]} */
  let order = [];

  // ==== DOM ====
  const screenOrder   = document.getElementById('screenOrder');
  const screenReview  = document.getElementById('screenReview');
  const ticketFeed    = document.getElementById('ticketFeed');
  const emptyState    = document.getElementById('emptyState');
  const inputForm     = document.getElementById('inputForm');
  const itemInput     = document.getElementById('itemInput');
  const btnPronto     = document.getElementById('btnPronto');
  const btnVoltar     = document.getElementById('btnVoltar');
  const btnEnviar     = document.getElementById('btnEnviar');
  const reviewList    = document.getElementById('reviewList');
  const reviewEmpty   = document.getElementById('reviewEmpty');
  const reviewCount   = document.getElementById('reviewCount');

  // ==== HELPERS ====
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  function parseItem(raw) {
    let text = raw.trim().replace(/\s+/g, ' ');
    if (!text) return null;

    const match = text.match(/^(\d+)\s*(.*)$/);
    let qty = 1;
    let rest = text;

    if (match) {
      qty = parseInt(match[1], 10) || 1;
      rest = match[2].trim();
    }

    // remove "caixa(s) de" / "caixa(s)" caso a pessoa já tenha digitado
    rest = rest.replace(/^caixa(s)?\s*(de\s+)?/i, '').trim();
    if (!rest) return null;

    const item = rest.charAt(0).toUpperCase() + rest.slice(1);
    const word = qty === 1 ? 'caixa' : 'caixas';
    const displayText = `${qty} ${word} de ${item}`;

    return { qty, item, text: displayText };
  }

  function addItem(raw) {
    const parsed = parseItem(raw);
    if (!parsed) return false;
    order.push({ id: uid(), ...parsed });
    renderFeed();
    return true;
  }

  function removeItem(id) {
    order = order.filter(o => o.id !== id);
    renderReview();
  }

  function updateItemText(id, newText) {
    const clean = newText.trim();
    const found = order.find(o => o.id === id);
    if (found && clean) found.text = clean;
  }

  // ==== RENDER: screen 1 (feed, read-only) ====
  function renderFeed() {
    ticketFeed.innerHTML = '';
    order.forEach(o => {
      const el = document.createElement('div');
      el.className = 'ticket';
      el.innerHTML = `<span class="qty">${o.qty}</span>${escapeHtml(stripQty(o.text, o.qty))}`;
      ticketFeed.appendChild(el);
    });
    emptyState.classList.toggle('is-hidden', order.length > 0);
  }

  function stripQty(text, qty) {
    // mostra só a parte "caixa(s) de item" ao lado do badge de quantidade
    return text.replace(new RegExp(`^${qty}\\s*`), '');
  }

  // ==== RENDER: screen 2 (review, editable) ====
  function renderReview() {
    reviewList.innerHTML = '';
    order.forEach(o => {
      const row = document.createElement('div');
      row.className = 'review-item';
      row.dataset.id = o.id;

      const qtyBadge = document.createElement('span');
      qtyBadge.className = 'review-qty';
      qtyBadge.textContent = o.qty;

      const textInput = document.createElement('input');
      textInput.className = 'review-text';
      textInput.type = 'text';
      textInput.value = o.text;
      textInput.addEventListener('input', () => updateItemText(o.id, textInput.value));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-del';
      delBtn.type = 'button';
      delBtn.setAttribute('aria-label', 'Apagar item');
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', () => {
        row.classList.add('is-leaving');
        setTimeout(() => removeItem(o.id), 160);
      });

      row.appendChild(qtyBadge);
      row.appendChild(textInput);
      row.appendChild(delBtn);
      reviewList.appendChild(row);
    });

    reviewCount.textContent = `${order.length} ${order.length === 1 ? 'item' : 'itens'}`;
    reviewEmpty.classList.toggle('is-visible', order.length === 0);
    btnEnviar.disabled = order.length === 0;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ==== SCREEN SWITCHING ====
  function goToReview() {
    itemInput.blur();
    renderReview();
    screenOrder.classList.remove('is-active');
    screenReview.classList.add('is-active');
  }

  function goToOrder() {
    screenReview.classList.remove('is-active');
    screenOrder.classList.add('is-active');
    renderFeed();
    setTimeout(() => itemInput.focus(), 50);
  }

  // ==== EVENTS ====
  inputForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = addItem(itemInput.value);
    itemInput.value = '';
    if (!ok) {
      itemInput.classList.add('shake');
      setTimeout(() => itemInput.classList.remove('shake'), 300);
    }
    // mantém o teclado aberto pro próximo item
    itemInput.focus();
  });

  btnPronto.addEventListener('click', goToReview);
  btnVoltar.addEventListener('click', goToOrder);

  btnEnviar.addEventListener('click', () => {
    if (order.length === 0) return;
    const message = order.map(o => o.text).join('\n');
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.location.href = url;
  });

  // foca no input assim que carrega
  window.addEventListener('load', () => {
    setTimeout(() => itemInput.focus(), 200);
  });

  // ==== PWA: service worker ====
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch(() => {});
    });
  }

  renderFeed();
  renderReview();
})();
