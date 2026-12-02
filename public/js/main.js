/**
 * =========================================================================
 * SMART CROP MANAGEMENT - CLIENT JAVASCRIPT (public/js/main.js)
 * =========================================================================
 *
 * Handles:
 * 1. Dark mode toggle with localStorage persistence.
 * 2. Responsive mobile navigation toggle.
 * 3. Toast notification system & reusable modals (replacing alert/confirm).
 * 4. Yield & Profit Estimator modal popup.
 * 5. Safe event delegation for deleting crops, activities, expenses,
 *    toggling activity statuses, and saving plan customizations.
 * 6. Dashboard live weather loader & location updater.
 * 7. Client-side sowing/harvest date validation.
 * =========================================================================
 */

(function () {
  // ---------------- 1. Theme Initialization & Toggle ----------------
  const THEME_KEY = 'scm-theme';

  const applyTheme = (theme) => {
    const toggleBtn = document.getElementById('themeToggle');
    if (theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      if (toggleBtn) toggleBtn.textContent = '☀️ Light';
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (toggleBtn) toggleBtn.textContent = '🌙 Dark';
    }
  };

  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(savedTheme);

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(localStorage.getItem(THEME_KEY) || 'light');

    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    }

    // ---------------- 2. Mobile Navbar Toggle ----------------
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    if (navToggle && navLinks) {
      navToggle.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(isOpen));
      });
    }

    // ---------------- 3. Auto-dismiss Success Alerts ----------------
    document.querySelectorAll('.alert-success').forEach((el) => {
      setTimeout(() => {
        el.style.transition = 'opacity 0.4s ease';
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 400);
      }, 4500);
    });

    // ---------------- 4. Date Order Validation on Crop Forms ----------------
    const sowingInput = document.getElementById('sowingDate');
    const harvestInput = document.getElementById('expectedHarvestDate');
    if (sowingInput && harvestInput) {
      const validateDates = () => {
        if (sowingInput.value && harvestInput.value && harvestInput.value < sowingInput.value) {
          harvestInput.setCustomValidity('Expected harvest date cannot be earlier than sowing date.');
        } else {
          harvestInput.setCustomValidity('');
        }
      };
      sowingInput.addEventListener('change', validateDates);
      harvestInput.addEventListener('change', validateDates);
    }

    // ---------------- 5. Tabs on Plan Detail Page ----------------
    document.querySelectorAll('[data-tab-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const group = btn.closest('[data-tabs-root]') || document;
        group.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        group.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        const panel = document.getElementById(btn.getAttribute('data-tab-target'));
        if (panel) panel.classList.add('active');
      });
    });

    // ---------------- 6. Catalog Preview on /plan Page ----------------
    const catalogSelect = document.getElementById('cropCatalogId');
    const catalogPreview = document.getElementById('catalogPreview');
    if (catalogSelect && catalogPreview && window.__CATALOG_MAP__) {
      const renderCatalogPreview = () => {
        const selected = window.__CATALOG_MAP__[catalogSelect.value];
        if (!selected) {
          catalogPreview.style.display = 'none';
          return;
        }
        const areaInput = document.getElementById('landArea');
        const unitInput = document.getElementById('landUnit');
        const area = parseFloat(areaInput ? areaInput.value : '1') || 1;
        const unit = unitInput ? unitInput.value : 'acres';
        const factor = unit === 'hectares' ? 2.47105 : unit === 'bigha' ? 0.625 : 1;
        const acres = area * factor;
        const estSeed = Math.round((selected.seedRequirementPerAcre?.quantity || 0) * acres * 100) / 100;
        const estPerAcreCost = (selected.recommendedActivities || []).reduce(
          (s, a) => s + (a.estimatedCostPerAcre || 0),
          0
        );
        const totalEstCost = Math.round(estPerAcreCost * acres);

        catalogPreview.style.display = 'block';
        catalogPreview.innerHTML = `
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
            <strong>${escapeHtml(selected.name)} (${escapeHtml(selected.scientificName || '')})</strong>
            <span class="badge badge-growing">${escapeHtml(selected.season)} • ${selected.durationDays} days</span>
          </div>
          <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:0.75rem; font-size:0.88rem;">
            <div><strong>Sowing Window:</strong><br>${escapeHtml(selected.recommendedSowingPeriod)}</div>
            <div><strong>Water Need:</strong><br>${escapeHtml(selected.waterRequirement || 'Medium')}</div>
            <div><strong>Est. Seed Needed:</strong><br>${estSeed} ${escapeHtml(selected.seedRequirementPerAcre?.unit || 'kg')}</div>
            <div><strong>Est. Reference Budget:</strong><br>₹${totalEstCost.toLocaleString()}</div>
          </div>
          ${selected.soilTypes && selected.soilTypes.length ? `<div style="margin-top:0.65rem; font-size:0.85rem;"><strong>Suitable Soils:</strong> ${escapeHtml(selected.soilTypes.join(', '))}</div>` : ''}
          ${selected.expectedYieldRangePerAcre ? `<div style="margin-top:0.35rem; font-size:0.85rem;"><strong>Typical Yield Reference:</strong> ${escapeHtml(selected.expectedYieldRangePerAcre)}</div>` : ''}
          <p style="margin-top:0.65rem; font-size:0.78rem; color:var(--gray);">${escapeHtml(selected.disclaimer || '')}</p>
        `;
      };

      catalogSelect.addEventListener('change', renderCatalogPreview);
      const areaEl = document.getElementById('landArea');
      const unitEl = document.getElementById('landUnit');
      if (areaEl) areaEl.addEventListener('input', renderCatalogPreview);
      if (unitEl) unitEl.addEventListener('change', renderCatalogPreview);
    }

    // ---------------- 7. Dashboard Live Weather Loader ----------------
    const weatherContainer = document.getElementById('weatherWidgetBody');
    if (weatherContainer) {
      loadWeather();
    }

    const weatherForm = document.getElementById('weatherLocationForm');
    if (weatherForm) {
      weatherForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('weatherLocationInput');
        const btn = weatherForm.querySelector('button[type="submit"]');
        if (!input || !input.value.trim()) return;

        if (btn) btn.disabled = true;
        try {
          const res = await fetch('/api/weather/location', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ location: input.value.trim() })
          });
          const result = await res.json();
          if (!res.ok || !result.success) {
            showToast(result.message || 'Could not update farm location', 'error');
            return;
          }
          showToast(result.message || 'Farm location updated');
          renderWeatherWidget(result.data.forecast);
        } catch (err) {
          showToast('Unable to reach weather service right now.', 'error');
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    // ---------------- 8. Event Delegation for Actions ----------------
    document.body.addEventListener('click', (e) => {
      const estimateBtn = e.target.closest('[data-estimate-crop]');
      if (estimateBtn) {
        viewCropEstimate(estimateBtn.getAttribute('data-estimate-crop'));
        return;
      }

      const deleteCropBtn = e.target.closest('[data-delete-crop]');
      if (deleteCropBtn) {
        const id = deleteCropBtn.getAttribute('data-delete-crop');
        const name = deleteCropBtn.getAttribute('data-crop-name') || 'this crop';
        confirmAction(
          'Delete Crop Record',
          `Are you sure you want to delete "${name}"? All linked activities and expenses will also be deleted.`,
          () => performDelete(`/api/crops/${id}`, 'Crop deleted successfully!')
        );
        return;
      }

      const deleteActBtn = e.target.closest('[data-delete-activity]');
      if (deleteActBtn) {
        const id = deleteActBtn.getAttribute('data-delete-activity');
        confirmAction(
          'Delete Activity',
          'Are you sure you want to delete this activity record?',
          () => performDelete(`/api/activities/${id}`, 'Activity deleted successfully!')
        );
        return;
      }

      const deleteExpBtn = e.target.closest('[data-delete-expense]');
      if (deleteExpBtn) {
        const id = deleteExpBtn.getAttribute('data-delete-expense');
        confirmAction(
          'Delete Expense',
          'Are you sure you want to delete this expense entry?',
          () => performDelete(`/api/expenses/${id}`, 'Expense deleted successfully!')
        );
        return;
      }

      const statusBtn = e.target.closest('[data-activity-status-btn]');
      if (statusBtn) {
        const id = statusBtn.getAttribute('data-activity-id');
        const status = statusBtn.getAttribute('data-activity-status-btn');
        toggleActivityStatus(id, status, statusBtn);
        return;
      }

      if (e.target.closest('[data-modal-close]') || e.target.id === 'appModal') {
        closeModal();
      }
    });

    // ---------------- 9. Save Plan Checklist Changes ----------------
    const savePlanBtn = document.getElementById('savePlanChecklistBtn');
    if (savePlanBtn) {
      savePlanBtn.addEventListener('click', async () => {
        const cropId = savePlanBtn.getAttribute('data-crop-id');
        const rows = document.querySelectorAll('[data-plan-activity-row]');
        const activities = [];
        rows.forEach((row) => {
          const activityId = row.getAttribute('data-plan-activity-row');
          const checkbox = row.querySelector('[data-plan-selected]');
          const costInput = row.querySelector('[data-plan-est-cost]');
          const dateInput = row.querySelector('[data-plan-date]');
          activities.push({
            activityId,
            isSelected: checkbox ? checkbox.checked : true,
            estimatedCost: costInput ? parseFloat(costInput.value) || 0 : 0,
            scheduledDate: dateInput ? dateInput.value : undefined
          });
        });

        savePlanBtn.disabled = true;
        try {
          const res = await fetch(`/api/plans/${cropId}/activities`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ activities })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            showToast('Crop plan checklist updated!');
            setTimeout(() => window.location.reload(), 600);
          } else {
            showToast(data.message || 'Failed to save plan changes', 'error');
          }
        } catch (err) {
          showToast('Error saving plan checklist', 'error');
        } finally {
          savePlanBtn.disabled = false;
        }
      });
    }

    // ---------------- 10. Quick Crop Status Updater on Plan Detail ----------------
    const cropStatusSelect = document.getElementById('planCropStatusSelect');
    if (cropStatusSelect) {
      cropStatusSelect.addEventListener('change', async () => {
        const cropId = cropStatusSelect.getAttribute('data-crop-id');
        try {
          const res = await fetch(`/api/crops/${cropId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ status: cropStatusSelect.value })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            showToast(`Crop status updated to "${cropStatusSelect.value}"`);
            setTimeout(() => window.location.reload(), 500);
          } else {
            showToast(data.message || 'Could not update crop status', 'error');
          }
        } catch (err) {
          showToast('Network error updating crop status', 'error');
        }
      });
    }
  });

  // ---------------- Helper Utilities ----------------
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function ensureToastContainer() {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'success') {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  function ensureModal() {
    let modal = document.getElementById('appModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'appModal';
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="appModalTitle">
          <div class="modal-header">
            <h3 id="appModalTitle" style="font-size:1.1rem;"></h3>
            <button type="button" class="btn btn-outline btn-sm" data-modal-close aria-label="Close">✕</button>
          </div>
          <div id="appModalBody" class="modal-body"></div>
          <div id="appModalFooter" class="modal-footer"></div>
        </div>
      `;
      document.body.appendChild(modal);
    }
    return modal;
  }

  function openModal(title, bodyHtml, footerHtml) {
    const modal = ensureModal();
    document.getElementById('appModalTitle').textContent = title;
    document.getElementById('appModalBody').innerHTML = bodyHtml;
    document.getElementById('appModalFooter').innerHTML = footerHtml;
    modal.classList.add('open');
  }

  function closeModal() {
    const modal = document.getElementById('appModal');
    if (modal) modal.classList.remove('open');
  }

  function confirmAction(title, message, onConfirm) {
    openModal(
      title,
      `<p style="color:var(--dark);">${escapeHtml(message)}</p>`,
      `
        <button type="button" class="btn btn-outline btn-sm" data-modal-close>Cancel</button>
        <button type="button" id="modalConfirmBtn" class="btn btn-danger btn-sm">Confirm Delete</button>
      `
    );
    const confirmBtn = document.getElementById('modalConfirmBtn');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        closeModal();
        onConfirm();
      });
    }
  }

  async function performDelete(url, successMsg) {
    try {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: { Accept: 'application/json' }
      });
      const result = await response.json();
      if (response.ok && result.success) {
        showToast(successMsg);
        setTimeout(() => window.location.reload(), 450);
      } else {
        showToast(result.message || 'Delete operation failed', 'error');
      }
    } catch (error) {
      console.error('Delete error:', error);
      showToast('Unexpected error while deleting record.', 'error');
    }
  }

  async function toggleActivityStatus(activityId, status, btn) {
    btn.disabled = true;
    try {
      const res = await fetch(`/api/activities/${activityId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ status })
      });
      const result = await res.json();
      if (res.ok && result.success) {
        showToast(result.message || `Marked as ${status}`);
        setTimeout(() => window.location.reload(), 400);
      } else {
        showToast(result.message || 'Failed to update status', 'error');
      }
    } catch (err) {
      showToast('Network error updating activity status', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async function viewCropEstimate(cropId) {
    try {
      const response = await fetch(`/api/crops/${cropId}/estimate`, {
        headers: { Accept: 'application/json' }
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        showToast(data.message || 'Could not calculate estimate', 'error');
        return;
      }

      const { crop, estimate } = data;
      const profitColor = estimate.estimatedProfit >= 0 ? 'var(--success)' : 'var(--danger)';

      let actualHtml = '';
      if (crop.status === 'harvested' || estimate.actualYield > 0) {
        const actColor = estimate.actualProfit >= 0 ? 'var(--success)' : 'var(--danger)';
        actualHtml = `
          <hr style="margin:0.9rem 0; border:none; border-top:1px solid var(--border);">
          <div style="font-weight:600; margin-bottom:0.4rem;">Harvest Realization (Actual)</div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;"><span>Actual Yield:</span><strong>${estimate.actualYield} units</strong></div>
          <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem;"><span>Actual Revenue:</span><strong>₹${estimate.actualRevenue.toLocaleString()}</strong></div>
          <div style="display:flex; justify-content:space-between;"><span>Realized Net Profit:</span><strong style="color:${actColor};">₹${estimate.actualProfit.toLocaleString()}</strong></div>
        `;
      }

      openModal(
        `🌾 Yield & Profit Estimate — ${crop.name}`,
        `
          <div style="display:flex; flex-direction:column; gap:0.45rem; font-size:0.94rem;">
            <div style="display:flex; justify-content:space-between;"><span>Land Area:</span><strong>${estimate.landArea} ${escapeHtml(crop.landUnit || 'acres')}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Est. Total Yield:</span><strong>${estimate.totalYield} units (@ ${estimate.yieldPerUnit}/area)</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Est. Selling Price:</span><strong>₹${estimate.pricePerUnit.toLocaleString()} / unit</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Projected Gross Revenue:</span><strong>₹${estimate.estimatedRevenue.toLocaleString()}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Planned Budget:</span><strong>₹${estimate.totalEstimatedCosts.toLocaleString()}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Actual Recorded Expenses:</span><strong>₹${estimate.totalExpenses.toLocaleString()}</strong></div>
            <hr style="margin:0.4rem 0; border:none; border-top:1px solid var(--border);">
            <div style="display:flex; justify-content:space-between; font-size:1.05rem;">
              <span>Projected Net Profit:</span>
              <strong style="color:${profitColor};">₹${estimate.estimatedProfit.toLocaleString()}</strong>
            </div>
            ${actualHtml}
          </div>
          <p style="margin-top:0.85rem; font-size:0.78rem; color:var(--gray);">
            Projection uses actual recorded expenses if available, otherwise planned budget.
          </p>
        `,
        `
          <a href="/plan/${crop.id}" class="btn btn-outline btn-sm">Open Plan & Budget</a>
          <button type="button" class="btn btn-primary btn-sm" data-modal-close>Close</button>
        `
      );
    } catch (err) {
      console.error('Error fetching estimate:', err);
      showToast('Failed to load yield & profit calculation.', 'error');
    }
  }

  async function loadWeather() {
    try {
      const res = await fetch('/api/weather', { headers: { Accept: 'application/json' } });
      const result = await res.json();
      if (res.ok && result.success) {
        renderWeatherWidget(result.data);
      }
    } catch (err) {
      renderWeatherWidget({
        available: false,
        reason: 'Live weather service is currently unreachable.'
      });
    }
  }

  function renderWeatherWidget(data) {
    const el = document.getElementById('weatherWidgetBody');
    if (!el || !data) return;

    if (!data.available) {
      el.innerHTML = `
        <div class="alert alert-info" style="margin-bottom:0;">
          ${escapeHtml(data.reason || 'Weather information unavailable.')}
        </div>
      `;
      return;
    }

    const daysHtml = (data.daily || [])
      .map(
        (d) => `
        <div class="weather-day-pill">
          <div style="font-weight:600;">${escapeHtml(new Date(d.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }))}</div>
          <div style="font-size:1.3rem; margin:0.25rem 0;">${d.icon}</div>
          <div><strong>${Math.round(d.tempMax)}°</strong> / ${Math.round(d.tempMin)}°C</div>
          <div style="color:var(--gray); font-size:0.76rem;">Rain: ${d.precipitationProbability}%</div>
        </div>
      `
      )
      .join('');

    const advisoriesHtml = (data.advisories || [])
      .map((adv) => `<li style="margin-bottom:0.25rem;">${escapeHtml(adv)}</li>`)
      .join('');

    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
        <div style="display:flex; align-items:center; gap:0.85rem;">
          <span style="font-size:2.3rem;">${data.current.icon}</span>
          <div>
            <div style="font-size:1.35rem; font-weight:700;">${data.current.temperature}°C — ${escapeHtml(data.current.condition)}</div>
            <div style="font-size:0.86rem; color:var(--gray);">
              📍 ${escapeHtml(data.locationName)} • Humidity: ${data.current.humidity}% • Wind: ${data.current.windSpeed} km/h
            </div>
          </div>
        </div>
        <span style="font-size:0.75rem; color:var(--gray);">Source: ${escapeHtml(data.source)}</span>
      </div>
      <div class="weather-days-grid">${daysHtml}</div>
      ${
        advisoriesHtml
          ? `<div style="margin-top:0.9rem; padding-top:0.75rem; border-top:1px solid var(--border); font-size:0.86rem;">
               <strong>Field Operational Guidance:</strong>
               <ul style="margin-left:1.25rem; margin-top:0.35rem; color:var(--gray);">${advisoriesHtml}</ul>
             </div>`
          : ''
      }
    `;
  }

  // Expose globally for any inline handlers if needed
  window.viewCropEstimate = viewCropEstimate;
})();
