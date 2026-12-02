const THEME_KEY = 'scm-theme';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function applyTheme(theme) {
  const btn = document.getElementById('themeToggle');
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    if (btn) btn.textContent = '☀️ Light';
  } else {
    document.documentElement.removeAttribute('data-theme');
    if (btn) btn.textContent = '🌙 Dark';
  }
}

function showToast(message, type = 'success') {
  let box = document.getElementById('toastContainer');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toastContainer';
    box.className = 'toast-container';
    document.body.appendChild(box);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function openModal(title, bodyHtml, footerHtml) {
  let modal = document.getElementById('appModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'appModal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="appModalTitle">
        <div class="modal-header">
          <h3 id="appModalTitle" style="font-size:1.1rem;"></h3>
          <button type="button" class="btn btn-outline btn-sm" data-modal-close>✕</button>
        </div>
        <div id="appModalBody" class="modal-body"></div>
        <div id="appModalFooter" class="modal-footer"></div>
      </div>`;
    document.body.appendChild(modal);
  }
  document.getElementById('appModalTitle').textContent = title;
  document.getElementById('appModalBody').innerHTML = bodyHtml;
  document.getElementById('appModalFooter').innerHTML = footerHtml;
  modal.classList.add('open');
}

function closeModal() {
  const modal = document.getElementById('appModal');
  if (modal) modal.classList.remove('open');
}

function confirmDelete(title, message, url, successMsg) {
  openModal(
    title,
    `<p>${escapeHtml(message)}</p>`,
    `<button type="button" class="btn btn-outline btn-sm" data-modal-close>Cancel</button>
     <button type="button" id="modalConfirmBtn" class="btn btn-danger btn-sm">Confirm Delete</button>`
  );
  document.getElementById('modalConfirmBtn').onclick = async () => {
    closeModal();
    const res = await fetch(url, { method: 'DELETE', headers: { Accept: 'application/json' } });
    const data = await res.json();
    if (res.ok && data.success) {
      showToast(successMsg);
      setTimeout(() => window.location.reload(), 400);
    } else {
      showToast(data.message || 'Delete failed', 'error');
    }
  };
}

async function viewCropEstimate(cropId) {
  try {
    const res = await fetch(`/api/crops/${cropId}/estimate`, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    if (!res.ok || !data.success) return showToast(data.message || 'Could not load estimate', 'error');

    const { crop, estimate } = data;
    const color = estimate.estimatedProfit >= 0 ? 'var(--success)' : 'var(--danger)';
    openModal(
      `🌾 Estimate — ${crop.name}`,
      `<div style="display:flex; flex-direction:column; gap:0.45rem; font-size:0.93rem;">
        <div style="display:flex; justify-content:space-between;"><span>Land Area:</span><strong>${estimate.landArea} ${escapeHtml(crop.landUnit || 'acres')}</strong></div>
        <div style="display:flex; justify-content:space-between;"><span>Est. Yield:</span><strong>${estimate.totalYield} units</strong></div>
        <div style="display:flex; justify-content:space-between;"><span>Est. Revenue:</span><strong>₹${estimate.estimatedRevenue.toLocaleString()}</strong></div>
        <div style="display:flex; justify-content:space-between;"><span>Planned Budget:</span><strong>₹${estimate.totalEstimatedCosts.toLocaleString()}</strong></div>
        <div style="display:flex; justify-content:space-between;"><span>Actual Expenses:</span><strong>₹${estimate.totalExpenses.toLocaleString()}</strong></div>
        <hr style="border:none; border-top:1px solid var(--border); margin:0.35rem 0;">
        <div style="display:flex; justify-content:space-between;"><span>Projected Net Profit:</span><strong style="color:${color};">₹${estimate.estimatedProfit.toLocaleString()}</strong></div>
      </div>`,
      `<a href="/plan/${crop.id}" class="btn btn-outline btn-sm">Open Plan</a>
       <button type="button" class="btn btn-primary btn-sm" data-modal-close>Close</button>`
    );
  } catch (err) {
    showToast('Failed to load crop estimate', 'error');
  }
}

function renderWeatherWidget(data) {
  const box = document.getElementById('weatherWidgetBody');
  if (!box || !data) return;
  if (!data.available) {
    box.innerHTML = `<div class="alert alert-info" style="margin-bottom:0;">${escapeHtml(data.reason || 'Weather unavailable.')}</div>`;
    return;
  }

  const days = (data.daily || []).map((d) => `
    <div class="weather-day-pill">
      <div><strong>${escapeHtml(new Date(d.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }))}</strong></div>
      <div style="font-size:1.3rem;">${d.icon}</div>
      <div>${Math.round(d.tempMax)}° / ${Math.round(d.tempMin)}°C</div>
      <div style="color:var(--gray); font-size:0.75rem;">Rain: ${d.precipitationProbability}%</div>
    </div>`).join('');

  const tips = (data.advisories || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('');
  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <span style="font-size:2rem;">${data.current.icon}</span>
        <div>
          <strong style="font-size:1.25rem;">${data.current.temperature}°C — ${escapeHtml(data.current.condition)}</strong>
          <div style="font-size:0.85rem; color:var(--gray);">📍 ${escapeHtml(data.locationName)} • Humidity ${data.current.humidity}% • Wind ${data.current.windSpeed} km/h</div>
        </div>
      </div>
      <small style="color:var(--gray);">${escapeHtml(data.source)}</small>
    </div>
    <div class="weather-days-grid">${days}</div>
    ${tips ? `<ul style="margin:0.8rem 0 0 1.2rem; font-size:0.85rem; color:var(--gray);">${tips}</ul>` : ''}`;
}

applyTheme(localStorage.getItem(THEME_KEY) || 'light');

document.addEventListener('DOMContentLoaded', () => {
  applyTheme(localStorage.getItem(THEME_KEY) || 'light');

  const themeBtn = document.getElementById('themeToggle');
  if (themeBtn) {
    themeBtn.onclick = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
    };
  }

  const navToggle = document.getElementById('navToggle');
  const navLinks = document.getElementById('navLinks');
  if (navToggle && navLinks) {
    navToggle.onclick = () => navLinks.classList.toggle('open');
  }

  document.querySelectorAll('.alert-success').forEach((el) => setTimeout(() => el.remove(), 4500));

  const sowInput = document.getElementById('sowingDate');
  const harvInput = document.getElementById('expectedHarvestDate');
  if (sowInput && harvInput) {
    const check = () => harvInput.setCustomValidity(sowInput.value && harvInput.value && harvInput.value < sowInput.value ? 'Harvest date cannot be before sowing date.' : '');
    sowInput.addEventListener('change', check);
    harvInput.addEventListener('change', check);
  }

  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    btn.onclick = () => {
      const root = btn.closest('[data-tabs-root]') || document;
      root.querySelectorAll('.tab-btn, .tab-panel').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.getAttribute('data-tab-target'))?.classList.add('active');
    };
  });

  const catSelect = document.getElementById('cropCatalogId');
  const catPreview = document.getElementById('catalogPreview');
  if (catSelect && catPreview && window.__CATALOG_MAP__) {
    const updatePreview = () => {
      const item = window.__CATALOG_MAP__[catSelect.value];
      if (!item) return (catPreview.style.display = 'none');
      const area = parseFloat(document.getElementById('landArea')?.value || '1') || 1;
      const unit = document.getElementById('landUnit')?.value || 'acres';
      const acres = area * (unit === 'hectares' ? 2.47105 : unit === 'bigha' ? 0.625 : 1);
      const seed = Math.round((item.seedRequirementPerAcre?.quantity || 0) * acres * 100) / 100;
      const est = Math.round((item.recommendedActivities || []).reduce((s, a) => s + (a.estimatedCostPerAcre || 0), 0) * acres);

      catPreview.style.display = 'block';
      catPreview.innerHTML = `
        <strong>${escapeHtml(item.name)}</strong> (${escapeHtml(item.season)} • ${item.durationDays} days)
        <div style="font-size:0.86rem; margin-top:0.5rem;">
          Sowing: ${escapeHtml(item.recommendedSowingPeriod)} | Seed: ${seed} ${escapeHtml(item.seedRequirementPerAcre?.unit || 'kg')} | Est. Budget: ₹${est.toLocaleString()}
        </div>
        <p style="font-size:0.78rem; color:var(--gray); margin-top:0.4rem;">${escapeHtml(item.disclaimer || '')}</p>`;
    };
    catSelect.addEventListener('change', updatePreview);
    document.getElementById('landArea')?.addEventListener('input', updatePreview);
    document.getElementById('landUnit')?.addEventListener('change', updatePreview);
  }

  if (document.getElementById('weatherWidgetBody')) {
    fetch('/api/weather', { headers: { Accept: 'application/json' } })
      .then((r) => r.json())
      .then((res) => res.success && renderWeatherWidget(res.data))
      .catch(() => renderWeatherWidget({ available: false, reason: 'Weather service unreachable.' }));
  }

  const weatherForm = document.getElementById('weatherLocationForm');
  if (weatherForm) {
    weatherForm.onsubmit = async (e) => {
      e.preventDefault();
      const loc = document.getElementById('weatherLocationInput')?.value.trim();
      if (!loc) return;
      const res = await fetch('/api/weather/location', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ location: loc })
      });
      const data = await res.json();
      if (!res.ok || !data.success) return showToast(data.message || 'Location update failed', 'error');
      showToast(data.message);
      renderWeatherWidget(data.data.forecast);
    };
  }

  document.body.addEventListener('click', async (e) => {
    const estBtn = e.target.closest('[data-estimate-crop]');
    if (estBtn) return viewCropEstimate(estBtn.getAttribute('data-estimate-crop'));

    const delCrop = e.target.closest('[data-delete-crop]');
    if (delCrop) {
      const id = delCrop.getAttribute('data-delete-crop');
      const name = delCrop.getAttribute('data-crop-name') || 'this crop';
      return confirmDelete('Delete Crop', `Delete "${name}" and all linked tasks/expenses?`, `/api/crops/${id}`, 'Crop deleted');
    }

    const delAct = e.target.closest('[data-delete-activity]');
    if (delAct) return confirmDelete('Delete Activity', 'Delete this activity record?', `/api/activities/${delAct.getAttribute('data-delete-activity')}`, 'Activity deleted');

    const delExp = e.target.closest('[data-delete-expense]');
    if (delExp) return confirmDelete('Delete Expense', 'Delete this expense entry?', `/api/expenses/${delExp.getAttribute('data-delete-expense')}`, 'Expense deleted');

    const statusBtn = e.target.closest('[data-activity-status-btn]');
    if (statusBtn) {
      const id = statusBtn.getAttribute('data-activity-id');
      const status = statusBtn.getAttribute('data-activity-status-btn');
      const res = await fetch(`/api/activities/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message);
        setTimeout(() => window.location.reload(), 350);
      } else {
        showToast(data.message || 'Update failed', 'error');
      }
      return;
    }

    if (e.target.closest('[data-modal-close]') || e.target.id === 'appModal') closeModal();
  });

  const savePlanBtn = document.getElementById('savePlanChecklistBtn');
  if (savePlanBtn) {
    savePlanBtn.onclick = async () => {
      const cropId = savePlanBtn.getAttribute('data-crop-id');
      const activities = Array.from(document.querySelectorAll('[data-plan-activity-row]')).map((row) => ({
        activityId: row.getAttribute('data-plan-activity-row'),
        isSelected: row.querySelector('[data-plan-selected]')?.checked ?? true,
        estimatedCost: parseFloat(row.querySelector('[data-plan-est-cost]')?.value || '0') || 0,
        scheduledDate: row.querySelector('[data-plan-date]')?.value
      }));
      const res = await fetch(`/api/plans/${cropId}/activities`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ activities })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('Plan updated!');
        setTimeout(() => window.location.reload(), 400);
      } else {
        showToast(data.message || 'Failed to save', 'error');
      }
    };
  }

  const statusSel = document.getElementById('planCropStatusSelect');
  if (statusSel) {
    statusSel.onchange = async () => {
      const cropId = statusSel.getAttribute('data-crop-id');
      const res = await fetch(`/api/crops/${cropId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ status: statusSel.value })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(`Status updated to ${statusSel.value}`);
        setTimeout(() => window.location.reload(), 400);
      } else {
        showToast(data.message || 'Status update failed', 'error');
      }
    };
  }
});
