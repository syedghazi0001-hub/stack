let state = sfLoadDB();

const titles = {
  overview: 'Overview',
  builder: 'Widget Builder',
  waitlist: 'Waitlist',
  preorders: 'Pre-orders',
  outbox: 'Emails & Outbox',
  rules: 'Rules'
};

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2200);
}

function renderTemplate(str, vars) {
  return String(str || '').replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
}

function recountWaiting() {
  state.products.forEach(p => {
    p.waitingCount = state.subscribers.filter(s => s.productId === p.id && s.status === 'waiting').length;
  });
}

function render() {
  state = sfLoadDB();
  recountWaiting();
  const { settings, products, subscribers, preorders, outbox, metrics } = state;
  const totalWaiting = subscribers.filter(s => s.status === 'waiting').length;

  document.getElementById('kpi-rev').textContent = '$' + Number(metrics.recoveredRevenue || 0).toLocaleString();
  document.getElementById('kpi-wait').textContent = totalWaiting;
  document.getElementById('kpi-sent').textContent = metrics.emailsSent || 0;
  document.getElementById('kpi-rate').textContent = `${metrics.openRate}% / ${metrics.clickRate}%`;

  document.querySelector('#products-table tbody').innerHTML = products.map(p => {
    const stockBadge = p.inventory === 0
      ? '<span class="badge badge-sold">Sold out</span>'
      : p.inventory <= settings.lowStockThreshold
        ? `<span class="badge badge-waiting">${p.inventory} left</span>`
        : `<span class="badge badge-ok">${p.inventory} in stock</span>`;
    return `
      <tr>
        <td><strong>${p.title}</strong><br><span style="color:#6b7280;font-size:12px;">${p.variant}</span></td>
        <td>$${p.price}</td>
        <td>${stockBadge}</td>
        <td>${p.waitingCount}</td>
        <td>
          ${p.inventory === 0
            ? `<button class="btn btn-sm btn-accent" onclick="setStock('${p.id}', 10)">Restock +10</button>`
            : `<button class="btn btn-sm btn-secondary" onclick="setStock('${p.id}', 0)">Set Sold Out</button>`}
        </td>
      </tr>
    `;
  }).join('');

  renderWaitlist();

  document.querySelector('#preorders-table tbody').innerHTML = preorders.map(p => `
    <tr>
      <td><strong>${p.title}</strong></td>
      <td>${p.customer}</td>
      <td>$${p.amount}</td>
      <td>${p.shipEta}</td>
    </tr>
  `).join('');

  document.getElementById('outbox-list').innerHTML = outbox.length
    ? outbox.slice(0, 10).map(m => `
      <div class="mail-item">
        <div class="mail-meta">To: <strong>${m.to}</strong> · ${new Date(m.sentAt).toLocaleString()}</div>
        <div><strong>${m.subject}</strong></div>
        <div class="mail-body">${m.body}</div>
      </div>
    `).join('')
    : '<p style="color:#6b7280;font-size:13px;">No emails sent yet.</p>';

  document.getElementById('set-widgetStyle').value = settings.widgetStyle;
  document.getElementById('set-buttonText').value = settings.buttonText;
  document.getElementById('set-buttonRadius').value = settings.buttonRadius;
  document.getElementById('set-buttonPosition').value = settings.buttonPosition;
  document.getElementById('set-preorderEnabled').checked = !!settings.preorderEnabled;
  document.getElementById('set-preorderButtonText').value = settings.preorderButtonText;
  document.getElementById('set-emailSubject').value = settings.emailSubject;
  document.getElementById('set-emailBody').value = settings.emailBody;
  document.getElementById('set-whatsappEnabled').checked = !!settings.whatsappEnabled;
  document.getElementById('set-whatsappNumber').value = settings.whatsappNumber;
  document.getElementById('set-autoSendOnRestock').checked = !!settings.autoSendOnRestock;
  document.getElementById('set-lowStockEnabled').checked = !!settings.lowStockEnabled;
  document.getElementById('set-priceDropEnabled').checked = !!settings.priceDropEnabled;
  document.getElementById('set-minRestockQty').value = String(settings.minRestockQty);
  document.getElementById('set-lowStockThreshold').value = String(settings.lowStockThreshold);

  document.querySelectorAll('#color-swatches .swatch').forEach(sw => {
    sw.classList.toggle('active', sw.dataset.color === settings.buttonColor);
  });

  updatePreview();
}

function renderWaitlist() {
  const q = (document.getElementById('waitlist-search').value || '').toLowerCase();
  const status = document.getElementById('waitlist-filter').value;
  const filtered = state.subscribers.filter(s => {
    const matchQ = !q || s.email.toLowerCase().includes(q) || s.productTitle.toLowerCase().includes(q);
    const matchS = status === 'all' || s.status === status;
    return matchQ && matchS;
  });

  document.querySelector('#waitlist-table tbody').innerHTML = filtered.map(s => `
    <tr>
      <td><strong>${s.productTitle}</strong><br><span style="color:#6b7280;font-size:12px;">${s.variant}</span></td>
      <td>${s.email}</td>
      <td>${s.type === 'price_drop' ? 'Price drop' : 'Restock'}</td>
      <td><span class="badge ${s.status === 'notified' ? 'badge-ok' : 'badge-waiting'}">${s.status}</span></td>
      <td><button class="btn btn-sm btn-secondary" onclick="delSub('${s.id}')">Remove</button></td>
    </tr>
  `).join('') || '<tr><td colspan="5" style="color:#6b7280;">No matching subscribers.</td></tr>';
}

function updatePreview() {
  const s = state.settings;
  const btn = document.getElementById('prev-notify');
  btn.textContent = s.buttonText || 'Notify me when available';
  btn.style.background = s.buttonColor || '#111827';
  btn.style.borderRadius = s.buttonRadius || '8px';
  document.getElementById('prev-soldout').style.display = s.buttonPosition === 'replace_soldout' ? 'none' : 'block';
  document.getElementById('prev-inline').classList.toggle('hidden', s.widgetStyle !== 'inline_form');
  document.getElementById('prev-low-badge').style.display = s.lowStockEnabled ? 'inline-block' : 'none';
  document.getElementById('prev-drop').style.display = s.priceDropEnabled ? 'block' : 'none';
}

function setStock(id, qty) {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  p.inventory = qty;
  let sent = 0;
  if (qty >= Number(state.settings.minRestockQty || 1) && state.settings.autoSendOnRestock) {
    state.subscribers.forEach(s => {
      if (s.productId === id && s.type === 'restock' && s.status === 'waiting') {
        const vars = { product_title: p.title, variant_title: s.variant, product_url: window.location.href.replace('index.html', '') + 'store.html' };
        state.outbox.unshift({
          id: 'mail_' + Date.now() + '_' + sent,
          to: s.email,
          subject: renderTemplate(state.settings.emailSubject, vars),
          body: renderTemplate(state.settings.emailBody, vars),
          sentAt: new Date().toISOString()
        });
        s.status = 'notified';
        sent++;
      }
    });
    if (sent > 0) {
      state.metrics.emailsSent += sent;
      state.metrics.recoveredRevenue += Math.round(sent * p.price * 0.25);
    }
  }
  recountWaiting();
  sfSaveDB(state);
  toast(sent ? `Restocked & sent ${sent} email(s)` : 'Stock updated');
  render();
}

function delSub(id) {
  state.subscribers = state.subscribers.filter(s => s.id !== id);
  recountWaiting();
  sfSaveDB(state);
  toast('Removed');
  render();
}

function save() {
  const s = state.settings;
  s.widgetStyle = document.getElementById('set-widgetStyle').value;
  s.buttonText = document.getElementById('set-buttonText').value;
  s.buttonRadius = document.getElementById('set-buttonRadius').value;
  s.buttonPosition = document.getElementById('set-buttonPosition').value;
  s.preorderEnabled = document.getElementById('set-preorderEnabled').checked;
  s.preorderButtonText = document.getElementById('set-preorderButtonText').value;
  s.emailSubject = document.getElementById('set-emailSubject').value;
  s.emailBody = document.getElementById('set-emailBody').value;
  s.whatsappEnabled = document.getElementById('set-whatsappEnabled').checked;
  s.whatsappNumber = document.getElementById('set-whatsappNumber').value;
  s.autoSendOnRestock = document.getElementById('set-autoSendOnRestock').checked;
  s.lowStockEnabled = document.getElementById('set-lowStockEnabled').checked;
  s.priceDropEnabled = document.getElementById('set-priceDropEnabled').checked;
  s.minRestockQty = Number(document.getElementById('set-minRestockQty').value);
  s.lowStockThreshold = Number(document.getElementById('set-lowStockThreshold').value);
  sfSaveDB(state);
  updatePreview();
  toast('Saved & synced to demo store!');
}

function exportCSV() {
  const rows = [['Product', 'Variant', 'Email', 'Type', 'Status', 'Created']];
  state.subscribers.forEach(s => rows.push([s.productTitle, s.variant, s.email, s.type, s.status, s.createdAt]));
  const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'stokflow-waitlist.csv';
  a.click();
  URL.revokeObjectURL(url);
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
    document.getElementById('tab-' + tab).classList.remove('hidden');
    document.getElementById('page-title').textContent = titles[tab];
  });
});

document.getElementById('save-btn').addEventListener('click', save);
document.getElementById('export-csv-btn').addEventListener('click', exportCSV);
document.getElementById('waitlist-search').addEventListener('input', renderWaitlist);
document.getElementById('waitlist-filter').addEventListener('change', renderWaitlist);

['set-widgetStyle', 'set-buttonText', 'set-buttonRadius', 'set-buttonPosition', 'set-lowStockEnabled', 'set-priceDropEnabled'].forEach(id => {
  document.getElementById(id).addEventListener('input', () => {
    state.settings.widgetStyle = document.getElementById('set-widgetStyle').value;
    state.settings.buttonText = document.getElementById('set-buttonText').value;
    state.settings.buttonRadius = document.getElementById('set-buttonRadius').value;
    state.settings.buttonPosition = document.getElementById('set-buttonPosition').value;
    state.settings.lowStockEnabled = document.getElementById('set-lowStockEnabled').checked;
    state.settings.priceDropEnabled = document.getElementById('set-priceDropEnabled').checked;
    updatePreview();
  });
});

document.querySelectorAll('#text-chips .chip').forEach(c => {
  c.addEventListener('click', () => {
    state.settings.buttonText = c.dataset.text;
    document.getElementById('set-buttonText').value = c.dataset.text;
    updatePreview();
  });
});

document.querySelectorAll('#color-swatches .swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    state.settings.buttonColor = sw.dataset.color;
    document.querySelectorAll('#color-swatches .swatch').forEach(x => x.classList.remove('active'));
    sw.classList.add('active');
    updatePreview();
  });
});

document.querySelectorAll('#email-chips .chip').forEach(c => {
  c.addEventListener('click', () => {
    const p = c.dataset.preset;
    if (p === 'urgent') {
      document.getElementById('set-emailSubject').value = '{{product_title}} is back — limited stock';
      document.getElementById('set-emailBody').value = '{{product_title}} ({{variant_title}}) just restocked. Grab it before it sells out:\n{{product_url}}';
    } else if (p === 'short') {
      document.getElementById('set-emailSubject').value = 'Back in stock: {{product_title}}';
      document.getElementById('set-emailBody').value = 'Shop now: {{product_url}}';
    } else {
      document.getElementById('set-emailSubject').value = '{{product_title}} is back in stock';
      document.getElementById('set-emailBody').value = 'Good news — {{product_title}} ({{variant_title}}) is available again.\n\nOrder now: {{product_url}}';
    }
    toast('Template applied');
  });
});

// Auto-sync when another tab updates store.html
window.addEventListener('storage', render);

render();
