import type { Order } from '../types';
import type { BrandConfig } from './brandConfig';
import { DEFAULT_BRAND_CONFIG, getDisplayBrandName } from './brandConfig';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadGstInvoice(order: Order, brand: BrandConfig = DEFAULT_BRAND_CONFIG): void {
  const cgst = Number((order.tax / 2).toFixed(2));
  const sgst = Number((order.tax - cgst).toFixed(2));
  const brandName = getDisplayBrandName(brand);
  const dateFormatted = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const rowsHtml = order.items
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e6e2;">${idx + 1}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e6e2;">
          <strong>${escapeHtml(item.name)}</strong>
          ${item.portionLabel ? `<div style="font-size:11px;color:#6e6e6a;">${escapeHtml(item.portionLabel)}</div>` : ''}
          ${item.addonNames.length > 0 ? `<div style="font-size:11px;color:#6e6e6a;">+ ${escapeHtml(item.addonNames.join(', '))}</div>` : ''}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e6e2;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e6e2;text-align:right;">₹${item.unitPrice.toFixed(2)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e6e6e2;text-align:right;font-weight:600;">₹${item.lineTotal.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Tax Invoice ${escapeHtml(order.id)} — ${escapeHtml(brandName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111111; background: #f5f5f3; margin: 0; padding: 32px 16px; }
    .sheet { max-width: 720px; margin: 0 auto; background: #fff; border: 1px solid #e6e6e2; border-radius: 12px; padding: 36px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 1.5px solid #111111; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
    .muted { color: #6e6e6a; font-size: 12px; line-height: 1.55; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; font-size: 13px; }
    .meta-box { background: #f8f8f6; border: 1px solid #e6e6e2; border-radius: 8px; padding: 14px 16px; }
    .label { font-size: 11px; letter-spacing: 0.04em; color: #6e6e6a; font-weight: 600; margin-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin: 18px 0; }
    th { text-align: left; font-size: 11px; letter-spacing: 0.03em; color: #555552; padding: 10px 8px; border-bottom: 1px solid #d4d4d0; background: #f8f8f6; }
    .totals { max-width: 300px; margin-left: auto; font-size: 13px; }
    .totals .row { display: flex; justify-content: space-between; padding: 5px 0; color: #444441; }
    .totals .row.total { border-top: 1.5px solid #111111; margin-top: 8px; padding-top: 10px; font-size: 15px; font-weight: 700; color: #111111; }
    .discount { color: #166534 !important; font-weight: 600; }
    .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e6e6e2; font-size: 11px; color: #6e6e6a; text-align: center; }
    .print-btn { margin-bottom: 16px; padding: 9px 18px; border-radius: 8px; background: #111111; color: #fff; border: 0; font-weight: 600; font-size: 12px; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: 0; padding: 0; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    <div class="top">
      <div>
        <div class="brand">${escapeHtml(brandName)}</div>
        <div class="muted">
          ${escapeHtml(brand.address)}<br />
          Phone: ${escapeHtml(brand.phone)} · SAC: 996331 (Restaurant Service)<br />
          GSTIN: 5% Restaurant Supply Tax Summary
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:16px;font-weight:700;letter-spacing:0.04em;">TAX INVOICE</div>
        <div class="muted" style="margin-top:4px;">
          Invoice #: <strong>${escapeHtml(order.id)}</strong><br />
          Date: ${escapeHtml(dateFormatted)}<br />
          Status: <strong>${escapeHtml(order.status.replace(/_/g, ' ').toUpperCase())}</strong>
        </div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-box">
        <div class="label">Billed To</div>
        <div><strong>${escapeHtml(order.customerName)}</strong></div>
        <div class="muted">${escapeHtml(order.customerPhone)}</div>
        <div class="muted">${escapeHtml(order.address)}${order.landmark ? `, ${escapeHtml(order.landmark)}` : ''}</div>
      </div>
      <div class="meta-box">
        <div class="label">Order Details</div>
        <div>Mode: <strong>${
          order.fulfillmentType === 'dine_in'
            ? `Dine-In${order.tableNumber ? ` (Table ${escapeHtml(order.tableNumber)})` : ''}`
            : order.fulfillmentType === 'takeaway'
            ? 'Pickup'
            : 'Delivery'
        }</strong></div>
        <div>Payment: <strong>${escapeHtml(order.paymentMethod.toUpperCase())}</strong>${order.upiHandle ? ` (${escapeHtml(order.upiHandle)})` : ''}</div>
        ${order.scheduledSlot ? `<div>Scheduled: <strong>${escapeHtml(order.scheduledSlot)}</strong></div>` : ''}
        ${order.deliveryTags?.length ? `<div class="muted">Notes: ${escapeHtml(order.deliveryTags.join(', '))}</div>` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:36px;">#</th>
          <th>Item Description</th>
          <th style="text-align:center;width:64px;">Qty</th>
          <th style="text-align:right;width:96px;">Rate</th>
          <th style="text-align:right;width:104px;">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="totals">
      <div class="row"><span>Subtotal</span><span>₹${order.subtotal.toFixed(2)}</span></div>
      ${order.discount > 0 ? `<div class="row discount"><span>Promo (${escapeHtml(order.appliedPromoCode || 'Offer')})</span><span>−₹${order.discount.toFixed(2)}</span></div>` : ''}
      ${order.goldDiscount > 0 ? `<div class="row discount"><span>${escapeHtml(brand.membershipName)}</span><span>−₹${order.goldDiscount.toFixed(2)}</span></div>` : ''}
      <div class="row"><span>Packaging</span><span>₹${order.packagingFee.toFixed(2)}</span></div>
      <div class="row"><span>Delivery</span><span>${order.deliveryFee === 0 ? 'FREE' : `₹${order.deliveryFee.toFixed(2)}`}</span></div>
      <div class="row"><span>CGST (2.5%)</span><span>₹${cgst.toFixed(2)}</span></div>
      <div class="row"><span>SGST (2.5%)</span><span>₹${sgst.toFixed(2)}</span></div>
      ${order.tip > 0 ? `<div class="row"><span>Courier Tip</span><span>₹${order.tip.toFixed(2)}</span></div>` : ''}
      <div class="row total"><span>Total</span><span>₹${order.total.toFixed(2)}</span></div>
    </div>

    <div class="footer">
      Thank you for your order with ${escapeHtml(brandName)}.<br />
      Computer-generated tax invoice for customer records.
    </div>
  </div>
</body>
</html>`;

  const slug = brand.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'restaurant';
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug}-invoice-${order.id}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
