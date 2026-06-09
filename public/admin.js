async function loadCustomers() {
  const response = await fetch('/api/customers');
  const customers = await response.json();
  const tbody = document.getElementById('customerTable');
  tbody.innerHTML = '';

  for (const customer of customers) {
    const statusClass = customer.order.status === 'Payment Pending' ? 'status-pending' : customer.order.status === 'Processing' ? 'status-processing' : customer.order.status === 'Error' ? 'status-error' : 'status-waiting';
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${customer.nama}</td>
      <td>${customer.paket} (${customer.jumlahTiket} tiket)</td>
      <td class="${statusClass}">${customer.order.status} <br/><small>${customer.order.message || ''}</small></td>
      <td><a href="/order/${customer.id}" target="_blank">Open</a></td>
      <td>
        <button onclick="startCustomer('${customer.id}')">▶ START</button>
        <button onclick="stopCustomer('${customer.id}')">⏹ STOP</button>
      </td>
    `;
    tbody.appendChild(row);
  }
}

async function startCustomer(id) {
  await fetch(`/api/admin/start/${id}`, { method: 'POST' });
  await loadCustomers();
}

async function stopCustomer(id) {
  await fetch(`/api/admin/stop/${id}`, { method: 'POST' });
  await loadCustomers();
}

loadCustomers();
setInterval(loadCustomers, 8000);
