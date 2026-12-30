export const round2 = (num: number): number =>
  Math.round((num + Number.EPSILON) * 100) / 100;

export interface TaxLineInput {
  itemId?: string | null;
  description: string;
  hsnCode?: string | null;
  qty: number;
  unit?: string | null;
  rate: number;
  discountPercent?: number;
  taxPercent?: number;
}

export interface ComputedTaxLine {
  itemId: string | null;
  description: string;
  hsnCode: string;
  qty: number;
  unit: string;
  rate: number;
  discountPercent: number;
  taxPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  amount: number;
}

export function computeInvoiceTotals(
  lineItems: TaxLineInput[],
  options: {
    hasGst: boolean;
    supplierStateCode: string;
    placeOfSupplyCode: string;
  }
) {
  const isIntraState = options.supplierStateCode === options.placeOfSupplyCode;

  let totalTaxableAmount = 0;
  let totalDiscountAmount = 0;
  let totalCgstAmount = 0;
  let totalSgstAmount = 0;
  let totalIgstAmount = 0;

  const computedLineItems: ComputedTaxLine[] = lineItems.map((item) => {
    const rate = Number.isFinite(Number(item.rate)) ? Math.max(0, Number(item.rate)) : 0;
    const qty = Number.isFinite(Number(item.qty)) ? Math.max(0, Number(item.qty)) : 0;
    const rawDiscount = Number.isFinite(Number(item.discountPercent))
      ? Number(item.discountPercent)
      : 0;
    const discountPercent = Math.min(100, Math.max(0, rawDiscount));
    const rawTax = Number.isFinite(Number(item.taxPercent)) ? Number(item.taxPercent) : 0;
    const taxPercent = options.hasGst ? Math.min(100, Math.max(0, rawTax)) : 0;

    const baseAmount = rate * qty;
    const discountAmount = round2(baseAmount * (discountPercent / 100));
    const taxableValue = round2(baseAmount - discountAmount);
    totalDiscountAmount = round2(totalDiscountAmount + discountAmount);
    totalTaxableAmount = round2(totalTaxableAmount + taxableValue);

    const taxValue = round2(taxableValue * (taxPercent / 100));

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isIntraState) {
      cgst = round2(taxValue / 2);
      sgst = round2(taxValue / 2);
      totalCgstAmount = round2(totalCgstAmount + cgst);
      totalSgstAmount = round2(totalSgstAmount + sgst);
    } else {
      igst = taxValue;
      totalIgstAmount = round2(totalIgstAmount + igst);
    }

    return {
      itemId: item.itemId || null,
      description: item.description,
      hsnCode: item.hsnCode || "8517",
      qty,
      unit: item.unit || "Pcs",
      rate,
      discountPercent,
      taxPercent,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: igst,
      amount: taxableValue,
    };
  });

  const grandTotal = round2(
    totalTaxableAmount + totalCgstAmount + totalSgstAmount + totalIgstAmount
  );

  return {
    computedLineItems,
    totalTaxableAmount,
    totalDiscountAmount,
    totalCgstAmount,
    totalSgstAmount,
    totalIgstAmount,
    grandTotal,
  };
}
