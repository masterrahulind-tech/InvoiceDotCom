"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { 
  Receipt, 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Users, 
  Package, 
  Camera,
  FileText,
  Truck,
  CreditCard,
  ChevronDown
} from "lucide-react";
import { usePhysicalBarcodeScanner } from "@/lib/usePhysicalBarcodeScanner";
import { useScannerStore } from "@/lib/store/useScannerStore";
import { PageHeroBanner } from "@/components/PageHeroBanner";
import { HAPTIC_DETENT_CLASS, RollingNumber } from "@/components/ui/MotionPrimitives";
import { UpiQrPayModal } from "@/components/UpiQrPayModal";

const round2 = (num: number) => Math.round((num + Number.EPSILON) * 100) / 100;

function InvoiceBuilderForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedClientId = searchParams.get("clientId") || "";

  const [parties, setParties] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [businessProfile, setBusinessProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const openScanner = useScannerStore(s => s.openScanner);

  // New Client Modal State
  const [showClientModal, setShowClientModal] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", phone: "", gstin: "" });
  const [isSavingClient, setIsSavingClient] = useState(false);

  // Form State
  const [selectedClientId, setSelectedClientId] = useState(preselectedClientId);
  const [billingType, setBillingType] = useState<"B2B" | "B2C" | "EXPORT">("B2B");
  const [placeOfSupply, setPlaceOfSupply] = useState("27");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [documentType, setDocumentType] = useState<"INVOICE" | "QUOTATION" | "PROFORMA" | "CHALLAN" | "BILL_OF_SUPPLY" | "RENT_RECEIPT" | "COMMISSION_INVOICE" | "BOOKING_RECEIPT">("INVOICE");
  const [transactionType, setTransactionType] = useState<"RENT" | "BUY" | "SELL">("RENT");
  const [notes, setNotes] = useState("Thank you for your business!");
  const [terms, setTerms] = useState("Payment due within 15 days.");
  const [paidAmount, setPaidAmount] = useState("0");
  const [invoicePayMode, setInvoicePayMode] = useState<"cash" | "upi" | "bank" | "card" | "credit">("cash");
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [configuredUpiId, setConfiguredUpiId] = useState("");
  const [configuredMethods, setConfiguredMethods] = useState<
    Array<{ id: string; type: string; value: string; isDefault: boolean }>
  >([]);

  const hasGst = !!businessProfile?.gstin;
  
  // Logistics
  const [vehicleNo, setVehicleNo] = useState("");
  const [ewayBillNo, setEwayBillNo] = useState("");
  const [transportMode, setTransportMode] = useState<"road" | "rail" | "air" | "ship">("road");

  const [lineItems, setLineItems] = useState<any[]>([
    {
      itemId: "",
      description: "",
      hsnCode: "",
      qty: 1,
      unit: "Pcs",
      rate: 0,
      discountPercent: 0,
      taxPercent: 18,
      amount: 0,
    }
  ]);

  // Draft persistence
  useEffect(() => {
    if (searchParams.get("clear") === "true") {
      localStorage.removeItem("invoiceDraft");
      router.replace("/invoices/new");
      return;
    }
    const saved = localStorage.getItem("invoiceDraft");
    if (saved) {
      try {
        const draft = JSON.parse(saved);
        if (draft.lineItems && draft.lineItems.length > 0) setLineItems(draft.lineItems);
        if (draft.selectedClientId && !preselectedClientId) setSelectedClientId(draft.selectedClientId);
        if (draft.billingType) setBillingType(draft.billingType);
        if (draft.placeOfSupply) setPlaceOfSupply(draft.placeOfSupply);
        if (draft.invoiceNo) setInvoiceNo(draft.invoiceNo);
        if (draft.documentType) setDocumentType(draft.documentType);
        if (draft.transactionType) setTransactionType(draft.transactionType);
        if (draft.notes) setNotes(draft.notes);
        if (draft.terms) setTerms(draft.terms);
        if (draft.paidAmount) setPaidAmount(draft.paidAmount);
        if (draft.vehicleNo) setVehicleNo(draft.vehicleNo);
        if (draft.ewayBillNo) setEwayBillNo(draft.ewayBillNo);
        if (draft.transportMode) setTransportMode(draft.transportMode);
      } catch (e) {}
    }
  }, [preselectedClientId]);

  useEffect(() => {
    if (loading) return;
    const draft = {
      lineItems, selectedClientId, billingType, placeOfSupply, invoiceNo, 
      documentType, transactionType, notes, terms, paidAmount, vehicleNo, ewayBillNo, transportMode
    };
    localStorage.setItem("invoiceDraft", JSON.stringify(draft));
  }, [
    lineItems, selectedClientId, billingType, placeOfSupply, invoiceNo, 
    documentType, transactionType, notes, terms, paidAmount, vehicleNo, ewayBillNo, transportMode, loading
  ]);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [partiesRes, itemsRes, profileRes, payRes] = await Promise.all([
          fetch("/api/parties"),
          fetch("/api/items"),
          fetch("/api/business-profiles"),
          fetch("/api/settings/payment"),
        ]);
        const pData = await partiesRes.json();
        const iData = await itemsRes.json();
        const profileData = await profileRes.json();
        if (payRes.ok) {
          const payData = await payRes.json();
          setConfiguredUpiId(payData.upiId || "");
          setConfiguredMethods(payData.paymentMethods || []);
        }

        setParties(pData.parties || []);
        setItems(iData.items || []);
        
        const bProfile = profileData.profiles?.[0] || null;
        if (bProfile?.vertical === "restaurant" && searchParams.get("b2b") !== "1") {
          router.replace("/restaurant/pos");
          return;
        }
        setBusinessProfile(bProfile);
        
        if (!bProfile?.gstin) {
          setDocumentType("INVOICE"); // fallback to invoice
        }

        if (preselectedClientId) {
          setSelectedClientId(preselectedClientId);
        }

        // Auto-sync existing draft line items with the latest inventory values (like tax rate and price)
        const fetchedItems = iData.items || [];
        setLineItems(prev => prev.map(line => {
          if (!line.itemId) return line;
          const inv = fetchedItems.find((i: any) => i.id === line.itemId);
          if (!inv) return line;
          
          const rate = (inv.mrp && inv.mrp > inv.salePrice) ? inv.mrp : inv.salePrice;
          let discountPercent = 0;
          if (inv.mrp && inv.mrp > inv.salePrice) {
            discountPercent = parseFloat((((inv.mrp - inv.salePrice) / inv.mrp) * 100).toFixed(2));
          }
          
          const qty = line.qty || 1;
          const base = rate * qty;
          const amount = round2(base - (base * (discountPercent / 100)));
          
          return {
            ...line,
            description: inv.name,
            hsnCode: inv.hsnCode || "8517",
            unit: inv.unit || "Pcs",
            rate: rate || 0,
            discountPercent: discountPercent,
            taxPercent: !!bProfile?.gstin ? (inv.taxRate || 18) : 0,
            amount: amount
          };
        }));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [preselectedClientId]);

  const selectedParty = parties.find(p => p.id === selectedClientId);

  const handleItemSelect = (index: number, itemId: string) => {
    const invItem = items.find(i => i.id === itemId);
    const updated = [...lineItems];
    if (invItem) {
      const rate = (invItem.mrp && invItem.mrp > invItem.salePrice) ? invItem.mrp : invItem.salePrice;
      let discountPercent = 0;
      if (invItem.mrp && invItem.mrp > invItem.salePrice) {
        discountPercent = parseFloat((((invItem.mrp - invItem.salePrice) / invItem.mrp) * 100).toFixed(2));
      }

      updated[index] = {
        ...updated[index],
        itemId: invItem.id,
        description: invItem.name,
        hsnCode: invItem.hsnCode || "8517",
        unit: invItem.unit || "Pcs",
        rate: rate || 0,
        discountPercent: discountPercent,
        taxPercent: hasGst ? (invItem.taxRate || 18) : 0,
        amount: (invItem.salePrice || 0) * (updated[index].qty || 1),
      };
    } else {
      updated[index].itemId = "";
    }
    setLineItems(updated);
  };

  const handleLineChange = (index: number, field: string, value: any) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };

    const qty = parseFloat(updated[index].qty) || 0;
    const rate = parseFloat(updated[index].rate) || 0;
    const disc = parseFloat(updated[index].discountPercent) || 0;

    const base = rate * qty;
    const taxable = round2(base - (base * (disc / 100)));
    updated[index].amount = taxable;

    setLineItems(updated);
  };

  const addLineItem = () => {
    setLineItems([
      ...lineItems,
      {
        itemId: "",
        description: "",
        hsnCode: "",
        qty: 1,
        unit: "Pcs",
        rate: 0,
        discountPercent: 0,
        taxPercent: hasGst ? 18 : 0,
        amount: 0,
      }
    ]);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length === 1) return;
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const handleBarcodeScan = (barcode: string) => {
    const invItem = items.find(i => i.sku === barcode || i.id === barcode);
    if (invItem) {
      const newItem = {
        itemId: invItem.id,
        description: invItem.name,
        hsnCode: invItem.hsnCode || "8517",
        qty: 1,
        unit: invItem.unit || "Pcs",
        rate: invItem.salePrice || 0,
        discountPercent: 0,
        taxPercent: hasGst ? (invItem.taxRate || 18) : 0,
        amount: invItem.salePrice || 0,
      };
      
      const lastItem = lineItems[lineItems.length - 1];
      if (!lastItem.itemId && !lastItem.description) {
        const updated = [...lineItems];
        updated[updated.length - 1] = newItem;
        setLineItems(updated);
      } else {
        setLineItems([...lineItems, newItem]);
      }
    }
  };

  usePhysicalBarcodeScanner(handleBarcodeScan);

  const totalTaxable = round2(lineItems.reduce((acc, item) => acc + (item.amount || 0), 0));
  const supplierStateCode = "27";
  const partyStateCode = selectedParty?.stateCode || placeOfSupply || supplierStateCode;
  const isIntraState = supplierStateCode === partyStateCode;

  const totalTax = round2(lineItems.reduce((acc, item) => {
    return acc + ((item.amount || 0) * ((item.taxPercent || 0) / 100));
  }, 0));

  const grandTotal = round2(totalTaxable + totalTax);

  const submitInvoice = async (paidOverride?: number) => {
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: selectedClientId,
          documentType,
          billingType,
          placeOfSupply: partyStateCode,
          invoiceNo: invoiceNo || undefined,
          lineItems,
          customFields: [
            { fieldKey: "Transaction Type", fieldValue: transactionType },
            { fieldKey: "Payment Mode", fieldValue: invoicePayMode.toUpperCase() },
          ],
          totalAmount: grandTotal,
          paidAmount: paidOverride !== undefined ? paidOverride : parseFloat(paidAmount) || 0,
          notes,
          terms,
          vehicleNo: vehicleNo || undefined,
          ewayBillNo: ewayBillNo || undefined,
          transportMode,
        }),
      });

      const data = await res.json();
      if (res.ok && data.invoice) {
        localStorage.removeItem("invoiceDraft");
        router.push(`/invoices/${data.invoice.id}`);
      } else {
        alert(data.error || "Failed to create invoice");
      }
    } catch (err) {
      console.error(err);
      alert("Error saving invoice");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) {
      setShowClientModal(true);
      return;
    }
    if (invoicePayMode === "upi" && grandTotal > 0) {
      setUpiModalOpen(true);
      return;
    }
    await submitInvoice();
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
          <span className="text-sm font-medium text-slate-400">Loading Pro Workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* Add New Client Modal */}
      {showClientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-lg font-black text-slate-800 tracking-tight">Add New Client</h2>
              <button type="button" onClick={() => setShowClientModal(false)} className="text-slate-400 hover:text-rose-500 transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Client Name *</label>
                <input 
                  type="text" 
                  value={newClient.name} 
                  onChange={e => setNewClient({...newClient, name: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-800 transition-all"
                  placeholder="Enter business or customer name"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Phone Number</label>
                <input 
                  type="text" 
                  value={newClient.phone} 
                  onChange={e => setNewClient({...newClient, phone: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-800 transition-all"
                  placeholder="Optional"
                />
              </div>
              {hasGst && (
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">GSTIN</label>
                  <input 
                    type="text" 
                    value={newClient.gstin} 
                    onChange={e => setNewClient({...newClient, gstin: e.target.value.toUpperCase()})}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-800 transition-all uppercase"
                    placeholder="Optional (15 digits)"
                  />
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button 
                type="button"
                onClick={() => setShowClientModal(false)}
                className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={async () => {
                  if (!newClient.name) return;
                  setIsSavingClient(true);
                  try {
                    const res = await fetch("/api/parties", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(newClient),
                    });
                    const data = await res.json();
                    if (res.ok && data.id) {
                      setParties(prev => [...prev, data]);
                      setSelectedClientId(data.id);
                      setShowClientModal(false);
                      setNewClient({ name: "", phone: "", gstin: "" });
                    } else {
                      alert(data.error || "Failed to save client");
                    }
                  } catch(e) {
                    console.error(e);
                    alert("An error occurred while saving the client.");
                  } finally {
                    setIsSavingClient(false);
                  }
                }}
                disabled={!newClient.name || isSavingClient}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-bold rounded-lg transition-colors shadow-md shadow-indigo-200"
              >
                {isSavingClient ? "Saving..." : "Save & Continue"}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* LEFT COLUMN: THE ENGINE */}
      <div className="xl:col-span-7 space-y-6 pb-32">
        
        {/* Document Header Card */}
        <div className="bg-white/70 backdrop-blur-xl border border-slate-200/60 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center border border-indigo-100/50">
              <FileText className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 tracking-tight">Document Details</h2>
              <p className="text-xs font-medium text-slate-500">Configure client and invoice parameters</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Client / Party</label>
              <div className="relative">
                <select
                  id="client-select"
                  value={selectedClientId}
                  onChange={(e) => {
                    if (e.target.value === "add_new") {
                      setShowClientModal(true);
                    } else {
                      setSelectedClientId(e.target.value);
                    }
                  }}
                  className="w-full appearance-none bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl pl-4 pr-10 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all cursor-pointer"
                >
                  <option value="" disabled>Select Client...</option>
                  <option value="add_new" className="font-bold text-indigo-600 bg-indigo-50">+ Add New Client...</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.gstin ? `(${p.gstin})` : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
              {selectedParty?.gstin && (
                <div className="mt-2 text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> GSTIN: {selectedParty.gstin}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Document Type</label>
              <div className="relative">
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value as any)}
                  className="w-full appearance-none bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl pl-4 pr-10 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all cursor-pointer"
                >
                  {hasGst && <option value="INVOICE">Tax Invoice</option>}
                  {!hasGst && <option value="INVOICE">Invoice</option>}
                  {!hasGst && <option value="BILL_OF_SUPPLY">Bill of Supply</option>}
                  <option value="RENT_RECEIPT">Rent Receipt</option>
                  <option value="COMMISSION_INVOICE">Commission / Brokerage Invoice</option>
                  <option value="BOOKING_RECEIPT">Booking Amount Receipt</option>
                  <option value="QUOTATION">Quotation / Estimate</option>
                  <option value="PROFORMA">Proforma Invoice</option>
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>

            {businessProfile?.vertical === "realestate" && (
              <div className="space-y-1.5">
                <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Transaction Type</label>
                <div className="relative flex gap-2">
                  {(["RENT", "BUY", "SELL"] as const).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setTransactionType(type)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${transactionType === type ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' : 'bg-slate-50 text-slate-500 border border-slate-200 hover:bg-slate-100 hover:text-slate-700'}`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Invoice Number</label>
              <input
                type="text"
                placeholder="Auto-generated"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="w-full bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Billing Profile</label>
              <div className="relative">
                <select
                  value={billingType}
                  onChange={(e) => setBillingType(e.target.value as any)}
                  className="w-full appearance-none bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl pl-4 pr-10 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all cursor-pointer"
                >
                  <option value="B2B">B2B (Registered)</option>
                  <option value="B2C">B2C (Retail)</option>
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* The Grid: Line Items */}
        <div className="bg-white/70 backdrop-blur-xl border border-slate-200/60 rounded-3xl p-1 shadow-sm overflow-hidden">
          <div className="p-5 flex items-center justify-between border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-fuchsia-50 flex items-center justify-center border border-fuchsia-100/50">
                <Package className="w-5 h-5 text-fuchsia-600" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-800 tracking-tight">Line Items Grid</h2>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Press Tab to navigate cells</p>
              </div>
            </div>
            {businessProfile?.vertical !== "restaurant" && (
              <button
                type="button"
                onClick={() => openScanner(handleBarcodeScan)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 shadow-sm transition-all flex items-center gap-2 group"
              >
                <Camera className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" /> Scan Barcode
              </button>
            )}
          </div>

          <div className="overflow-x-auto pb-4">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider w-[35%]">
                    {businessProfile?.vertical === "realestate" ? "Description / Property Ref" : "Item / Description"}
                  </th>
                  <th className="px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider w-[12%]">HSN/SAC</th>
                  <th className="px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider w-[12%]">Qty</th>
                  <th className="px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider w-[15%]">Rate</th>
                  {hasGst && <th className="px-3 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider w-[12%]">Tax %</th>}
                  <th className="px-5 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right w-[14%]">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lineItems.map((item, idx) => (
                  <tr key={idx} className="group hover:bg-slate-50/80 transition-colors">
                    <td className="p-2 pl-4">
                      <div className="relative">
                        <select
                          value={item.itemId}
                          onChange={(e) => handleItemSelect(idx, e.target.value)}
                          className="absolute inset-y-0 left-0 w-8 opacity-0 cursor-pointer z-10"
                        >
                          <option value="">+</option>
                          {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                        </select>
                        <input
                          type="text"
                          placeholder="Search or type description..."
                          value={item.description}
                          onChange={(e) => handleLineChange(idx, "description", e.target.value)}
                          className="w-full bg-transparent border-0 hover:bg-white focus:bg-white focus:ring-2 focus:ring-indigo-600/20 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-all"
                        />
                      </div>
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        placeholder="8517"
                        value={item.hsnCode}
                        onChange={(e) => handleLineChange(idx, "hsnCode", e.target.value)}
                        className="w-full bg-transparent border-0 hover:bg-white focus:bg-white focus:ring-2 focus:ring-indigo-600/20 rounded-lg px-2 py-2 text-sm font-mono text-slate-600 transition-all"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => handleLineChange(idx, "qty", parseFloat(e.target.value))}
                        className="w-full bg-transparent border-0 hover:bg-white focus:bg-white focus:ring-2 focus:ring-indigo-600/20 rounded-lg px-2 py-2 text-sm font-bold text-slate-700 transition-all text-center"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) => handleLineChange(idx, "rate", parseFloat(e.target.value))}
                        className="w-full bg-transparent border-0 hover:bg-white focus:bg-white focus:ring-2 focus:ring-indigo-600/20 rounded-lg px-2 py-2 text-sm font-bold text-slate-700 transition-all text-right"
                      />
                    </td>
                    {hasGst && (
                      <td className="p-2">
                        <select
                          value={item.taxPercent}
                          onChange={(e) => handleLineChange(idx, "taxPercent", parseFloat(e.target.value))}
                          className="w-full bg-transparent border-0 hover:bg-white focus:bg-white focus:ring-2 focus:ring-indigo-600/20 rounded-lg px-1 py-2 text-sm font-bold text-slate-700 transition-all appearance-none cursor-pointer text-center"
                        >
                          <option value="0">0%</option>
                          <option value="5">5%</option>
                          <option value="12">12%</option>
                          <option value="18">18%</option>
                          <option value="28">28%</option>
                        </select>
                      </td>
                    )}
                    <td className="p-2 pr-4 relative">
                      <div className="text-sm font-black text-slate-800 text-right pr-6">
                        {(item.amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLineItem(idx)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="p-3 border-t border-slate-100 bg-slate-50/50 rounded-b-3xl">
            <button
              type="button"
              onClick={addLineItem}
              className="px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 hover:bg-indigo-50 transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Row
            </button>
          </div>
        </div>

        {/* E-way & Settings (Conditionally hidden for Real Estate Services) */}
        {["INVOICE", "CHALLAN"].includes(documentType) && (
        <div className="bg-white/70 backdrop-blur-xl border border-slate-200/60 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 flex items-center justify-center border border-amber-100/50">
              <Truck className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 tracking-tight">Logistics & E-Way Bill</h2>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Optional shipping details</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Vehicle No.</label>
              <input
                type="text"
                placeholder="MH 12 AB 1234"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                className="w-full bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all placeholder:text-slate-400 placeholder:font-normal"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">E-Way Bill</label>
              <input
                type="text"
                value={ewayBillNo}
                onChange={(e) => setEwayBillNo(e.target.value)}
                className="w-full bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] uppercase tracking-wider font-bold text-slate-500">Transport</label>
              <div className="relative">
                <select
                  value={transportMode}
                  onChange={(e) => setTransportMode(e.target.value as any)}
                  className="w-full appearance-none bg-slate-50/50 border border-slate-200 hover:border-indigo-300 rounded-xl pl-4 pr-10 py-2.5 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-4 focus:ring-indigo-600/10 transition-all cursor-pointer"
                >
                  <option value="road">Road / Truck</option>
                  <option value="rail">Rail / Train</option>
                  <option value="air">Air Cargo</option>
                  <option value="ship">Ship / Sea</option>
                  <option value="courier">Courier / Post</option>
                </select>
                <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
        )}
        
      </div>

      {/* RIGHT COLUMN: LIVE CANVAS & SUMMARY */}
      <div className="xl:col-span-5 sticky top-8 space-y-6">
        
        {/* Dynamic Summary Card */}
        <div className="bg-gradient-to-br from-[#1e0b4b] via-[#311b92] to-[#1d4ed8] rounded-3xl p-1 shadow-2xl shadow-indigo-950/25 border border-white/10 overflow-hidden">
          <div className="p-6 relative">
            <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-fuchsia-500/25 blur-2xl" />
            <div className="absolute top-0 right-0 p-6 opacity-10">
              <Receipt className="w-24 h-24 text-white" />
            </div>
            
            <h2 className="text-indigo-200/80 text-[11px] font-bold uppercase tracking-widest mb-4">Invoice Summary</h2>
            
            <div className="space-y-3 relative z-10">
              <div className="flex justify-between text-white/80 text-sm">
                <span>Taxable Subtotal</span>
                <span className="font-mono">₹{totalTaxable.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
              </div>
              
              {hasGst && (
                isIntraState ? (
                  <>
                    <div className="flex justify-between text-white/70 text-sm">
                      <span>CGST</span>
                      <span className="font-mono">₹{(totalTax / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between text-white/70 text-sm">
                      <span>SGST</span>
                      <span className="font-mono">₹{(totalTax / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between text-white/70 text-sm">
                    <span>IGST</span>
                    <span className="font-mono">₹{totalTax.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                  </div>
                )
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-white/15 flex justify-between items-end relative z-10">
              <span className="text-indigo-200/80 text-xs font-bold uppercase tracking-wider">Grand Total</span>
              <RollingNumber
                value={grandTotal}
                prefix="₹"
                decimals={2}
                className="text-4xl font-black text-white tracking-tight"
              />
            </div>
          </div>

          <div className="p-3 bg-white/10 backdrop-blur-md flex flex-col gap-3 rounded-b-[20px]">
            <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-white/10 border border-white/10">
              {(
                [
                  { id: "cash", label: "Cash" },
                  { id: "upi", label: "UPI QR" },
                  { id: "bank", label: "Bank" },
                  { id: "card", label: "Card" },
                  { id: "credit", label: "Credit" },
                ] as const
              ).map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => {
                    setInvoicePayMode(pm.id);
                    if (pm.id === "credit") setPaidAmount("0");
                    else if (pm.id === "upi" || pm.id === "card") setPaidAmount(String(grandTotal));
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    invoicePayMode === pm.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <CreditCard className="w-4 h-4 text-emerald-300" />
              </div>
              <input
                type="number"
                placeholder="Upfront Payment Received (₹)"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full bg-white/10 border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm font-bold text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all"
              />
            </div>
            <button
              type="submit"
              className={`w-full py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer ${HAPTIC_DETENT_CLASS}`}
            >
              <Receipt className="w-4 h-4 text-[#6730e3]" />{" "}
              {invoicePayMode === "upi" && grandTotal > 0
                ? `Show UPI QR & Generate ${documentType}`
                : `Generate ${documentType} Now`}
            </button>
          </div>
        </div>

        <UpiQrPayModal
          open={upiModalOpen}
          onClose={() => setUpiModalOpen(false)}
          amount={grandTotal}
          upiId={
            configuredUpiId ||
            businessProfile?.upiId ||
            configuredMethods.find((m) => m.type === "UPI")?.value ||
            ""
          }
          businessName={businessProfile?.businessName || "InvoiceDotCom"}
          referenceLabel={invoiceNo || `${documentType} · ${selectedParty?.name || "Customer"}`}
          paymentLink={configuredMethods.find((m) => m.type === "PAYMENT_LINK")?.value || null}
          confirmLabel={`Payment Verified · Generate ${documentType}`}
          onConfirm={async () => {
            setUpiModalOpen(false);
            setPaidAmount(String(grandTotal));
            await submitInvoice(grandTotal);
          }}
        />

        {/* Live PDF Preview Canvas */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] min-h-[400px] flex flex-col hidden lg:flex">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <FileText className="w-3.5 h-3.5" /> Live Document Preview
            </span>
            <span className="text-[9px] bg-emerald-50 text-emerald-600 font-bold px-2 py-0.5 rounded-full border border-emerald-100 uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Syncing
            </span>
          </div>

          <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-[10px] text-slate-600 relative overflow-hidden flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-indigo-600" />
            
            <div className="flex justify-between items-start mb-8 pt-2">
              <div>
                {businessProfile?.logoUrl && (
                  <img src={businessProfile.logoUrl} alt="Logo" loading="lazy" decoding="async" className="max-h-12 object-contain mb-2" />
                )}
                <h1 className="text-xl font-black text-slate-900 tracking-tighter uppercase">
                  {documentType === "INVOICE" && hasGst ? "Tax Invoice" : 
                   documentType === "BILL_OF_SUPPLY" ? "Bill of Supply" : 
                   documentType === "RENT_RECEIPT" ? "Rent Receipt" : 
                   documentType === "COMMISSION_INVOICE" ? "Commission Invoice" : 
                   documentType === "BOOKING_RECEIPT" ? "Booking Receipt" : 
                   documentType.replace("_", " ")}
                </h1>
                <p className="text-slate-400 font-mono mt-0.5">{invoiceNo || "INV-XXXX"}</p>
              </div>
              <div className="text-right text-[10px] text-slate-500 max-w-[140px]">
                <p className="font-bold text-slate-800 uppercase tracking-wider mb-1 text-[9px]">Billed To</p>
                <p className="font-semibold text-slate-700 truncate">{selectedParty?.name || "Client Name"}</p>
                {selectedParty?.gstin && <p className="truncate">GSTIN: {selectedParty.gstin}</p>}
                {selectedParty?.address && <p className="truncate">{selectedParty.address}</p>}
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-2 mb-4 flex font-bold text-slate-800 uppercase tracking-wider text-[9px]">
              <div className="flex-1">Description</div>
              <div className="w-10 text-right">Qty</div>
              <div className="w-16 text-right">Rate</div>
              <div className="w-16 text-right">Total</div>
            </div>

            <div className="space-y-3 min-h-[100px]">
              {lineItems.map((item, idx) => (
                <div key={idx} className="flex text-slate-600 font-medium text-[11px]">
                  <div className="flex-1 truncate pr-2">{item.description || "—"}</div>
                  <div className="w-10 text-right">{item.qty || "0"}</div>
                  <div className="w-16 text-right">{item.rate || "0"}</div>
                  <div className="w-16 text-right text-slate-800 font-bold">{(item.amount || 0).toLocaleString("en-IN")}</div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-4 mt-auto flex justify-end">
              <div className="w-48 space-y-1.5 text-[11px]">
                <div className="flex justify-between text-slate-500 font-medium">
                  <span>Subtotal</span>
                  <span>{totalTaxable.toLocaleString("en-IN")}</span>
                </div>
                {hasGst && (
                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>GST Tax</span>
                    <span>{totalTax.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-indigo-600 text-sm border-t border-slate-200 pt-2 mt-2">
                  <span>Total</span>
                  <span>₹{grandTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>

    </form>
  );
}

export default function NewGstInvoicePage() {
  return (
    <div className="max-w-[1400px] mx-auto pt-2 pb-12">
      <div className="mb-6">
        <PageHeroBanner
          badge="Billing Engine · Pro"
          badgeIcon={<Receipt className="w-3 h-3" />}
          title="Billing Engine"
          titleIcon={<Receipt className="w-4.5 h-4.5" />}
          subtitle="Keyboard-driven document creation with real-time tax compilation."
          actions={
            <Link
              href="/invoices"
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-semibold ${HAPTIC_DETENT_CLASS}`}
            >
              <ArrowLeft className="w-4 h-4" /> Back to Invoices
            </Link>
          }
        />
      </div>

      <Suspense fallback={
        <div className="h-64 flex items-center justify-center">
           <div className="w-8 h-8 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
        </div>
      }>
        <InvoiceBuilderForm />
      </Suspense>
    </div>
  );
}
