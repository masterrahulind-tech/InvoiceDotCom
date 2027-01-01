"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  Eye,
  Mail,
  Phone,
  Save,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";

interface BranchItem {
  id: string;
  name: string;
  isMain: boolean;
}

interface MemberItem {
  id: string;
  role: string;
  status: string;
  createdAt?: string;
  user: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    createdAt?: string;
  };
  branch: { id: string; name: string } | null;
}

const ROLE_PERMISSIONS: Record<string, string[]> = {
  OWNER: ["Full Workspace Access", "Billing & GST Invoices", "Team & Branches", "Reports & Settings"],
  MANAGER: ["Invoices & Parties", "Inventory & Expenses", "Team Management", "Business Reports"],
  ACCOUNTANT: ["GST Reports & GSTR-1", "Expenses & Input Tax", "Party Ledger & Reconciliation"],
  CASHIER: ["POS & Billing", "Payment Collection", "Receipts & Settlement"],
  WAITER: ["Table Orders", "KOT Dispatch"],
  KITCHEN: ["KDS Order Queue", "Prep Status"],
  STAFF: ["Standard Billing", "Inventory Viewing"],
};

export default function TeamSettingsPage() {
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "STAFF",
    branchId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const [selectedMember, setSelectedMember] = useState<MemberItem | null>(null);
  const [editingMember, setEditingMember] = useState<MemberItem | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    role: "STAFF",
    status: "ACTIVE",
    branchId: "",
  });
  const [deletingMember, setDeletingMember] = useState<MemberItem | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadTeam = useCallback(async () => {
    try {
      const res = await fetch("/api/settings/team", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members || []);
        setBranches(data.branches || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteForm.name.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/settings/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inviteForm.name.trim(),
          email: inviteForm.email.trim() || null,
          phone: inviteForm.phone.trim() || null,
          role: inviteForm.role,
          branchId: inviteForm.branchId || null,
          status: "ACTIVE",
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to invite member");
      }
      setInviteForm({ name: "", email: "", phone: "", role: "STAFF", branchId: "" });
      setInviteOpen(false);
      await loadTeam();
      notify("Team member added!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not invite member");
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (member: MemberItem) => {
    setEditingMember(member);
    setEditForm({
      name: member.user.name || "",
      email: member.user.email || "",
      phone: member.user.phone || "",
      role: member.role,
      status: member.status || "ACTIVE",
      branchId: member.branch?.id || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        id: editingMember.id,
        name: editForm.name.trim(),
        email: editForm.email.trim() || null,
        phone: editForm.phone.trim() || null,
        branchId: editForm.branchId || null,
      };
      if (editingMember.role !== "OWNER") {
        payload.role = editForm.role;
        payload.status = editForm.status;
      }
      const res = await fetch("/api/settings/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update member");
      }
      const updated = await res.json();
      setEditingMember(null);
      if (selectedMember?.id === editingMember.id && updated.member) {
        setSelectedMember(updated.member);
      }
      await loadTeam();
      notify("Member details updated!");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not update member");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRoleChange = async (id: string, role: string) => {
    const res = await fetch("/api/settings/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role }),
    });
    if (res.ok) {
      await loadTeam();
      notify("Role updated");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to update role");
    }
  };

  const handleToggleStatus = async (member: MemberItem) => {
    if (member.role === "OWNER") return;
    const nextStatus = member.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const res = await fetch("/api/settings/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.id, status: nextStatus }),
    });
    if (res.ok) {
      const updated = await res.json();
      if (selectedMember?.id === member.id && updated.member) {
        setSelectedMember(updated.member);
      }
      await loadTeam();
      notify(nextStatus === "ACTIVE" ? "Member activated" : "Member suspended");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to update status");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingMember) return;
    const res = await fetch(`/api/settings/team?id=${deletingMember.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (selectedMember?.id === deletingMember.id) {
        setSelectedMember(null);
      }
      setDeletingMember(null);
      await loadTeam();
      notify("Team member removed");
    } else {
      const err = await res.json().catch(() => ({}));
      notify(err.error || "Failed to remove member");
    }
  };

  const filteredMembers = members.filter((m) => {
    const matchesRole = roleFilter === "ALL" || m.role === roleFilter;
    const q = search.trim().toLowerCase();
    if (!q) return matchesRole;
    return (
      matchesRole &&
      (m.user.name.toLowerCase().includes(q) ||
        (m.user.email || "").toLowerCase().includes(q) ||
        (m.user.phone || "").toLowerCase().includes(q) ||
        (m.branch?.name || "").toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Team Members</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage who has access to your business workspace and their permissions.
          </p>
        </div>
        <button
          onClick={() => setInviteOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] hover:opacity-95 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4" /> Invite Member
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or branch..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500 cursor-pointer"
        >
          <option value="ALL">All Roles ({members.length})</option>
          <option value="OWNER">Owner</option>
          <option value="MANAGER">Manager</option>
          <option value="ACCOUNTANT">Accountant</option>
          <option value="CASHIER">Cashier</option>
          <option value="WAITER">Waiter</option>
          <option value="KITCHEN">Kitchen</option>
          <option value="STAFF">Staff</option>
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/70">
            <tr>
              <th className="px-5 py-3.5">Member</th>
              <th className="px-4 py-3.5">Role</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-xs text-slate-400">
                  Loading team members...
                </td>
              </tr>
            ) : filteredMembers.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-xs text-slate-400">
                  No team members found. Click &ldquo;Invite Member&rdquo; to add your first team member.
                </td>
              </tr>
            ) : (
              filteredMembers.map((member) => {
                const initials = member.user.name
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase())
                  .join("");
                const contact = [member.user.email, member.user.phone].filter(Boolean).join(" · ") || "No contact";
                return (
                  <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedMember(member)}
                        className="flex items-center gap-3 text-left cursor-pointer group"
                      >
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/70 text-[#6730e3] font-extrabold text-xs flex items-center justify-center shrink-0">
                          {initials || "TM"}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                            {member.user.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {contact}
                            {member.branch ? ` · ${member.branch.name}` : ""}
                          </div>
                        </div>
                      </button>
                    </td>
                    <td className="px-4 py-4">
                      {member.role === "OWNER" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                          <Shield className="h-3 w-3" /> OWNER
                        </span>
                      ) : (
                        <select
                          value={member.role}
                          onChange={(e) => void handleQuickRoleChange(member.id, e.target.value)}
                          className="h-8 px-2.5 rounded-full bg-indigo-50 border border-indigo-200/70 text-[11px] font-bold text-indigo-700 cursor-pointer focus:outline-none"
                        >
                          <option value="MANAGER">MANAGER</option>
                          <option value="ACCOUNTANT">ACCOUNTANT</option>
                          <option value="CASHIER">CASHIER</option>
                          <option value="WAITER">WAITER</option>
                          <option value="KITCHEN">KITCHEN</option>
                          <option value="STAFF">STAFF</option>
                        </select>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                          member.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : member.status === "SUSPENDED"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(member)}
                          className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="View member details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(member)}
                          className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Edit member"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        {member.role !== "OWNER" && (
                          <button
                            type="button"
                            onClick={() => setDeletingMember(member)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remove member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Invite Member Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Invite Team Member</h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleInvite} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={inviteForm.name}
                  onChange={(e) => setInviteForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Rohan Verma"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="rohan@company.com"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={inviteForm.phone}
                    onChange={(e) => setInviteForm((p) => ({ ...p, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Role</label>
                  <select
                    value={inviteForm.role}
                    onChange={(e) => setInviteForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="MANAGER">Manager</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="WAITER">Waiter</option>
                    <option value="KITCHEN">Kitchen</option>
                    <option value="STAFF">Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Branch / Outlet</label>
                  <select
                    value={inviteForm.branchId}
                    onChange={(e) => setInviteForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">All Branches</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-xs font-bold text-white shadow-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "Adding..." : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Details Modal */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Member Details</h3>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 text-xs">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200/70 text-[#6730e3] font-extrabold text-sm flex items-center justify-center shrink-0">
                  {selectedMember.user.name
                    .split(" ")
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join("") || "TM"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-extrabold text-slate-900 truncate">
                    {selectedMember.user.name}
                  </div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-700">
                      <Shield className="h-3 w-3" /> {selectedMember.role}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border ${
                        selectedMember.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : selectedMember.status === "SUSPENDED"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {selectedMember.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 border border-slate-200/70 p-4">
                <div className="flex items-center gap-2.5 text-slate-900">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-500 w-16">Email:</span>
                  <span className="font-bold truncate">{selectedMember.user.email || "Not set"}</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-900">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-500 w-16">Phone:</span>
                  <span className="font-bold">{selectedMember.user.phone || "Not set"}</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-900">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-500 w-16">Branch:</span>
                  <span className="font-bold">{selectedMember.branch?.name || "All Branches"}</span>
                </div>
                <div className="flex items-center gap-2.5 text-slate-900">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-semibold text-slate-500 w-16">Joined:</span>
                  <span className="font-bold">
                    {selectedMember.createdAt
                      ? new Date(selectedMember.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "Active"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Permissions
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(ROLE_PERMISSIONS[selectedMember.role] || ROLE_PERMISSIONS.STAFF).map((perm) => (
                    <span
                      key={perm}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                {selectedMember.role !== "OWNER" && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(selectedMember)}
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                    >
                      {selectedMember.status === "ACTIVE" ? (
                        <>
                          <UserX className="w-3.5 h-3.5 text-amber-600" /> Suspend
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Activate
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingMember(selectedMember)}
                      className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedMember;
                    setSelectedMember(null);
                    openEdit(target);
                  }}
                  className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Edit Team Member</h3>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Role</label>
                  <select
                    disabled={editingMember.role === "OWNER"}
                    value={editForm.role}
                    onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white disabled:opacity-60"
                  >
                    {editingMember.role === "OWNER" && <option value="OWNER">Owner</option>}
                    <option value="MANAGER">Manager</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="CASHIER">Cashier</option>
                    <option value="WAITER">Waiter</option>
                    <option value="KITCHEN">Kitchen</option>
                    <option value="STAFF">Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Status</label>
                  <select
                    disabled={editingMember.role === "OWNER"}
                    value={editForm.status}
                    onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white disabled:opacity-60"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                    <option value="INVITED">Invited</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Branch</label>
                  <select
                    value={editForm.branchId}
                    onChange={(e) => setEditForm((p) => ({ ...p, branchId: e.target.value }))}
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                  >
                    <option value="">All Branches</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#6730e3] to-[#2563eb] text-xs font-bold text-white shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" /> {submitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Remove Team Member?</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  This revokes workspace access immediately.
                </p>
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
              <div className="font-bold text-slate-900">{deletingMember.user.name}</div>
              <div className="text-slate-500">
                {deletingMember.role} · {deletingMember.user.email || deletingMember.user.phone || "No contact"}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingMember(null)}
                className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
