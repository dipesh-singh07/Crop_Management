/**
 * =========================================================================
 * SMART CROP MANAGEMENT - CLIENT JAVASCRIPT (public/js/main.js)
 * =========================================================================
 * 
 * WHAT THIS FILE DOES:
 * Handles client-side user interactions:
 * 1. Delete confirmations via DELETE API fetch requests.
 * 2. Dynamic status & search filtering without full page refresh headaches.
 * 3. Modal/popup triggers for the Stretch Goal Yield & Profit calculator.
 * 4. Automatic dismissal of flash alerts.
 * =========================================================================
 */

// Helper to delete a crop via REST API
async function deleteCrop(cropId, cropName) {
  if (!confirm(`Are you sure you want to delete the crop "${cropName}"? All linked activities will also be deleted.`)) {
    return;
  }

  try {
    const response = await fetch(`/api/crops/${cropId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });

    const result = await response.json();

    if (response.ok && result.success) {
      alert('Crop deleted successfully!');
      window.location.reload();
    } else {
      alert(result.message || 'Failed to delete crop');
    }
  } catch (error) {
    console.error('Delete crop error:', error);
    alert('An unexpected error occurred while deleting the crop.');
  }
}

// Helper to delete an activity via REST API
async function deleteActivity(activityId) {
  if (!confirm('Are you sure you want to delete this activity record?')) {
    return;
  }

  try {
    const response = await fetch(`/api/activities/${activityId}`, {
      method: 'DELETE',
      headers: {
        'Accept': 'application/json'
      }
    });

    const result = await response.json();

    if (response.ok && result.success) {
      alert('Activity deleted successfully!');
      window.location.reload();
    } else {
      alert(result.message || 'Failed to delete activity');
    }
  } catch (error) {
    console.error('Delete activity error:', error);
    alert('An unexpected error occurred while deleting the activity.');
  }
}

// Helper to fetch and display Stretch Goal Yield/Profit Estimate
async function viewCropEstimate(cropId) {
  try {
    const response = await fetch(`/api/crops/${cropId}/estimate`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      alert(data.message || 'Could not calculate estimate');
      return;
    }

    const { crop, estimate } = data;
    const message = `
🌾 Estimate Breakdown for: ${crop.name}
----------------------------------------
📍 Land Area: ${estimate.landArea} units
🌾 Est. Yield: ${estimate.totalYield} units (@ ${estimate.yieldPerUnit} / unit)
💵 Est. Unit Price: ₹${estimate.pricePerUnit}
💰 Gross Revenue: ₹${estimate.estimatedRevenue.toLocaleString()}
📉 Operational Expenses: ₹${estimate.totalExpenses.toLocaleString()}
----------------------------------------
✨ Projected Net Profit: ₹${estimate.estimatedProfit.toLocaleString()}
    `;

    alert(message);
  } catch (err) {
    console.error('Error fetching estimate:', err);
    alert('Failed to load yield & profit calculation.');
  }
}
