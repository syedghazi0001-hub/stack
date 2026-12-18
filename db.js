const SF_KEY = 'stokflow_live_db_v2';

function sfDefaultDB() {
  return {
    settings: {
      widgetStyle: 'button_modal',
      buttonText: 'Notify me when available',
      buttonColor: '#111827',
      buttonRadius: '8px',
      buttonPosition: 'below_soldout',
      lowStockEnabled: true,
      lowStockThreshold: 5,
      priceDropEnabled: true,
      preorderEnabled: true,
      preorderButtonText: 'Pre-order (Ships in 7 days)',
      minRestockQty: 3,
      emailSubject: '{{product_title}} is back in stock',
      emailBody: 'Good news — {{product_title}} ({{variant_title}}) is available again.\n\nOrder now: {{product_url}}',
      whatsappEnabled: true,
      whatsappNumber: '+923001234567',
      autoSendOnRestock: true
    },
    products: [
      { id: 'prod_101', title: 'Urban Leather Jacket', variant: 'Black / Large', price: 89, inventory: 0, waitingCount: 2, color: '#1e293b' },
      { id: 'prod_102', title: 'AirStride Runners', variant: 'Cloud White / EU 42', price: 65, inventory: 3, waitingCount: 0, color: '#334155' },
      { id: 'prod_103', title: 'Chrono Steel Watch', variant: 'Silver Mesh', price: 120, inventory: 0, waitingCount: 1, color: '#0f172a' }
    ],
    subscribers: [
      { id: 'sub_1', productId: 'prod_101', productTitle: 'Urban Leather Jacket', variant: 'Black / Large', email: 'sara@example.com', type: 'restock', status: 'waiting', createdAt: '2026-12-17T10:15:00Z' },
      { id: 'sub_2', productId: 'prod_101', productTitle: 'Urban Leather Jacket', variant: 'Black / Large', email: 'ali@example.com', type: 'restock', status: 'waiting', createdAt: '2026-12-17T14:20:00Z' },
      { id: 'sub_3', productId: 'prod_103', productTitle: 'Chrono Steel Watch', variant: 'Silver Mesh', email: 'maya@example.com', type: 'price_drop', status: 'waiting', createdAt: '2026-12-18T08:05:00Z' },
      { id: 'sub_4', productId: 'prod_102', productTitle: 'AirStride Runners', variant: 'Cloud White / EU 42', email: 'john@example.com', type: 'restock', status: 'notified', createdAt: '2026-12-15T12:00:00Z' }
    ],
    preorders: [
      { id: 'pre_1', productId: 'prod_101', title: 'Urban Leather Jacket', customer: 'usman@example.com', amount: 89, shipEta: '7 days' }
    ],
    outbox: [
      { id: 'mail_1', to: 'john@example.com', subject: 'AirStride Runners is back in stock', body: 'Good news — AirStride Runners (Cloud White / EU 42) is available again.', mode: 'demo', sentAt: '2026-12-16T09:00:00Z' }
    ],
    metrics: {
      recoveredRevenue: 314,
      emailsSent: 18,
      openRate: 64,
      clickRate: 29
    }
  };
}

function sfLoadDB() {
  try {
    const raw = localStorage.getItem(SF_KEY);
    if (!raw) {
      const init = sfDefaultDB();
      localStorage.setItem(SF_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw);
  } catch (e) {
    return sfDefaultDB();
  }
}

function sfSaveDB(db) {
  localStorage.setItem(SF_KEY, JSON.stringify(db));
}

function sfResetDB() {
  const init = sfDefaultDB();
  localStorage.setItem(SF_KEY, JSON.stringify(init));
  return init;
}

function sfIsValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}
