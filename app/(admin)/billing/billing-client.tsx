"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  DollarSign,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  Plus,
  Search,
  Download,
  Eye,
  Send,
  ChevronLeft,
  ChevronRight,
  Building2,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  Loader2,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { dayLabel } from "@/lib/day";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { toast } from "sonner";
import { createInvoice, sendInvoice, exportInvoicesToCSV, InvoiceDisplay, BillingStats } from "@/lib/actions/billing";

type InvoiceStatus = "draft" | "open" | "paid" | "uncollectible" | "void";

interface RevenueDataPoint {
  month: string;
  collected: number;
  outstanding: number;
}

interface BillingClientProps {
  stats: BillingStats;
  invoices: InvoiceDisplay[];
  clients: { id: string; name: string; hasStripeCustomer: boolean }[];
  revenueHistory?: RevenueDataPoint[];
  /** What could not be read, in plain words ("the invoices"). Empty when everything loaded. */
  failed?: string[];
}

export function BillingClient({ stats, invoices, clients, revenueHistory, failed = [] }: BillingClientProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSending, setIsSending] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [selectedClient, setSelectedClient] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceDescription, setInvoiceDescription] = useState("");
  const amountInputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [invoiceType, setInvoiceType] = useState<"recurring" | "one-time">("one-time");
  const [dueDate, setDueDate] = useState("");

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch = invoice.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (invoice.number?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesStatus = statusFilter === "all" || invoice.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusIcon = (status: InvoiceStatus) => {
    switch (status) {
      case "draft":
        return Clock;
      case "open":
        return Send;
      case "paid":
        return CheckCircle;
      case "uncollectible":
        return AlertTriangle;
      case "void":
        return XCircle;
    }
  };

  const getStatusColor = (status: InvoiceStatus) => {
    switch (status) {
      case "draft":
        return "bg-gray-100 text-gray-700";
      case "open":
        return "bg-blue-100 text-blue-700";
      case "paid":
        return "bg-green-100 text-green-700";
      case "uncollectible":
        return "bg-red-100 text-red-600";
      case "void":
        return "bg-gray-200 text-gray-600";
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleCreateInvoice = async (autoSend: boolean) => {
    // Get values from refs as fallback (for browser automation compatibility)
    const amountValue = amountInputRef.current?.value || invoiceAmount;
    const descValue = descriptionRef.current?.value || invoiceDescription;

    if (!selectedClient || !amountValue || !descValue) {
      setError("Please fill in all required fields");
      return;
    }

    setIsCreating(true);
    setError(null);

    // Debug logging
    console.log("[handleCreateInvoice] invoiceAmount state:", invoiceAmount);
    console.log("[handleCreateInvoice] amountValue (ref):", amountValue);
    console.log("[handleCreateInvoice] parseFloat result:", parseFloat(amountValue));
    console.log("[handleCreateInvoice] descValue:", descValue);

    try {
      const invoiceData = {
        clientId: selectedClient,
        items: [
          {
            description: descValue,
            amount: parseFloat(amountValue),
          },
        ],
        dueDate: dueDate ? new Date(dueDate) : undefined,
        autoSend,
        type: invoiceType,
      };
      console.log("[handleCreateInvoice] Sending data:", JSON.stringify(invoiceData, null, 2));

      const result = await createInvoice(invoiceData);

      if (result.success) {
        toast.success(autoSend ? "Invoice made and sent to the client." : "Saved as a draft. Nothing was sent. Press Send when it is ready.");
        setShowInvoiceModal(false);
        setSelectedClient("");
        setInvoiceAmount("");
        setInvoiceDescription("");
        setDueDate("");
        router.refresh();
      } else {
        setError(result.error || "Failed to create invoice");
      }
    } catch (err) {
      setError("An error occurred while creating the invoice");
    } finally {
      setIsCreating(false);
    }
  };

  const handleSendInvoice = async (stripeInvoiceId: string) => {
    if (!confirm("Email this invoice to the client now? It can't be changed after it is sent.")) return;
    setIsSending(stripeInvoiceId);
    try {
      const result = await sendInvoice(stripeInvoiceId);
      if (result.success) {
        toast.success("Sent to the client.");
        router.refresh();
      } else {
        toast.error(result.error || "The invoice didn't send. Try again.");
      }
    } catch {
      toast.error("That didn't go through. Check your connection, then load the page again before you try again.");
    } finally {
      setIsSending(null);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const result = await exportInvoicesToCSV({
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
      if (result.success && result.data) {
        // Create and download CSV file
        const blob = new Blob([result.data], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `invoices_${new Date().toISOString().split("T")[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        alert(result.error || "Failed to export invoices");
      }
    } catch {
      alert("Failed to export invoices");
    } finally {
      setIsExporting(false);
    }
  };

  // Only what was really paid, month by month. No made-up bars when the months didn't load.
  const revenueData = (revenueHistory ?? []).slice(-6).map((item) => ({
    month: dayLabel(`${item.month}-01`, { month: "short" }),
    revenue: item.collected,
    outstanding: item.outstanding,
  }));
  const maxRevenue = Math.max(...revenueData.map((d) => d.revenue + (d.outstanding || 0)), 1);

  return (
    <div className="space-y-6">
      {failed.length > 0 && (
        <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
          Some of this page didn&apos;t load: {failed.join(", ")}. Refresh to try again. Don&apos;t read those parts as empty or as $0.
        </p>
      )}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Billing</h1>
          <p className="text-[var(--ff-muted)]">
            Manage invoices and track revenue
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleExport} disabled={isExporting}>
            {isExporting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Export
          </Button>
          <Button onClick={() => setShowInvoiceModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Monthly contracts, active clients",
            value: `$${stats.mrr.toLocaleString()}`,
            icon: TrendingUp,
            color: "text-[var(--ff-secondary)]",
            bg: "bg-[#E8EEFB] ff-light",
          },
          {
            label: "Collected This Month",
            value: `$${stats.collectedThisMonth.toLocaleString()}`,
            icon: CheckCircle,
            color: "text-green-600",
            bg: "bg-green-50",
          },
          {
            label: "Outstanding",
            value: `$${stats.outstanding.toLocaleString()}`,
            icon: DollarSign,
            color: "text-[var(--ff-accent)]",
            bg: "bg-[#FEF4E2] ff-light",
          },
          {
            label: "Overdue",
            value: `$${stats.overdue.toLocaleString()}`,
            icon: AlertTriangle,
            color: "text-red-500",
            bg: "bg-red-50",
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white ff-light rounded-xl p-4 border border-[#CBD2E3]"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-[var(--ff-subtle)]">{stat.label}</p>
                <p className="text-2xl font-bold text-[#0F1E45] mt-1">{stat.value}</p>
              </div>
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Revenue Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
      >
        <h2 className="font-semibold text-[#0F1E45] mb-4">Invoices paid, last 6 months</h2>
        {revenueData.length === 0 && (
          <p className="text-sm text-[var(--ff-subtle)]">The months didn&apos;t load, so there is no chart to show.</p>
        )}
        <div className={revenueData.length === 0 ? "hidden" : "h-48 flex items-end justify-between gap-4"}>
          {revenueData.map((item) => (
            <div key={item.month} className="flex-1 flex flex-col items-center gap-2">
              <div className="relative w-full flex justify-center">
                <div
                  className="w-full max-w-[40px] bg-gradient-to-t from-[#F2A93B] to-[#FFC85C] rounded-t-lg transition-all hover:from-[#2B4C9B] hover:to-[#5B7FD1]"
                  style={{ height: `${(item.revenue / maxRevenue) * 160}px` }}
                />
              </div>
              <span className="text-xs text-[var(--ff-subtle)]">{item.month}</span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Filters */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ff-subtle)]" />
            <Input
              placeholder="Search invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {["all", "draft", "open", "paid", "void"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
                  statusFilter === status
                    ? "bg-[#F2A93B] text-[#0F1E45]"
                    : "bg-white ff-light text-[var(--ff-muted)] border border-[#CBD2E3] hover:border-[#F2A93B]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-[#F5F7FC] ff-light border-b border-[#CBD2E3]">
                <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                  Invoice
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                  Client
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                  Amount
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                  Due Date
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <FileText className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                    <p className="text-[var(--ff-subtle)]">
                      {invoices.length === 0
                        ? "No invoices yet. Create your first invoice to get started."
                        : "No invoices match your search."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((invoice) => {
                  const StatusIcon = getStatusIcon(invoice.status);
                  return (
                    <motion.tr
                      key={invoice.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-b border-[#CBD2E3] hover:bg-[#F5F7FC]"
                    >
                      <td className="px-4 py-4">
                        <Link href={`/billing/${invoice.id}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                          <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                            <CreditCard className="h-4 w-4 text-[var(--ff-accent)]" />
                          </div>
                          <div>
                            <p className="font-medium text-sm text-[#0F1E45] hover:text-[var(--ff-accent)] transition-colors">
                              {invoice.number || "Draft"}
                            </p>
                            <p className="text-xs text-[var(--ff-subtle)] capitalize">{invoice.type}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-[var(--ff-subtle)]" />
                          <span className="text-sm text-[var(--ff-muted)]">{invoice.clientName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="font-semibold text-[#0F1E45]">
                          ${invoice.amount.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full capitalize ${getStatusColor(
                            invoice.status
                          )}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {invoice.status}
                        </span>
                        {(invoice.status === "draft" || invoice.status === "open") && !invoice.sentAt && (
                          <span className="ml-2 inline-flex rounded-full bg-[#FEF4E2] px-2 py-1 text-xs font-medium text-[#8A5A00]">Not sent</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-4 w-4 text-[var(--ff-subtle)]" />
                          <span className="text-sm text-[var(--ff-subtle)]">
                            {formatDate(invoice.dueDate)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1">
                          {invoice.hostedInvoiceUrl && (
                            <a
                              href={invoice.hostedInvoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-lg hover:bg-[#ECEFF7] transition-colors"
                              title="View Invoice"
                            >
                              <Eye className="h-4 w-4 text-[var(--ff-subtle)]" />
                            </a>
                          )}
                          {(invoice.status === "draft" || (invoice.status === "open" && !invoice.sentAt)) && (
                            <button
                              aria-label={`Send invoice ${invoice.number ?? ""} to ${invoice.clientName}`}
                              onClick={() => handleSendInvoice(invoice.stripeInvoiceId)}
                              disabled={isSending === invoice.stripeInvoiceId}
                              className="p-2 rounded-lg hover:bg-[#ECEFF7] transition-colors disabled:opacity-50"
                              title="Send Invoice"
                            >
                              {isSending === invoice.stripeInvoiceId ? (
                                <Loader2 className="h-4 w-4 text-[var(--ff-subtle)] animate-spin" />
                              ) : (
                                <Send className="h-4 w-4 text-[var(--ff-subtle)]" />
                              )}
                            </button>
                          )}
                          {invoice.pdfUrl && (
                            <a
                              href={invoice.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-lg hover:bg-[#ECEFF7] transition-colors"
                              title="Download PDF"
                            >
                              <Download className="h-4 w-4 text-[var(--ff-subtle)]" />
                            </a>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-[#CBD2E3] flex items-center justify-between">
          <p className="text-sm text-[var(--ff-subtle)]">
            Showing {filteredInvoices.length} of {invoices.length} invoices
          </p>
          {invoices.length >= 100 && <p className="text-sm font-medium text-[#8A5A00]">Only the newest 100 invoices load on this page. Use Export for all of them.</p>}
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showInvoiceModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white ff-light rounded-xl max-w-lg w-full p-6"
          >
            <div className="flex items-center gap-2 mb-6">
              <CreditCard className="h-6 w-6 text-[var(--ff-accent)]" />
              <h2 className="text-xl font-bold text-[#0F1E45]">Create Invoice</h2>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200">
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                  Client *
                </label>
                <select
                  value={selectedClient}
                  onChange={(e) => setSelectedClient(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD2E3] bg-white ff-light text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]"
                >
                  <option value="">Select client...</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                  Invoice Type
                </label>
                <select
                  value={invoiceType}
                  onChange={(e) => setInvoiceType(e.target.value as "recurring" | "one-time")}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD2E3] bg-white ff-light text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]"
                >
                  <option value="recurring">Monthly service (this one invoice; it does not repeat by itself)</option>
                  <option value="one-time">One-time</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                  Amount *
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ff-subtle)]" />
                  <Input
                    ref={amountInputRef}
                    type="number"
                    placeholder="0.00"
                    value={invoiceAmount}
                    onChange={(e) => setInvoiceAmount(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                  Due Date
                </label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                  Description *
                </label>
                <textarea
                  ref={descriptionRef}
                  value={invoiceDescription}
                  onChange={(e) => setInvoiceDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD2E3] bg-white ff-light text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]"
                  rows={3}
                  placeholder="Invoice description..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowInvoiceModal(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => handleCreateInvoice(false)}
                disabled={isCreating}
              >
                {isCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Draft"}
              </Button>
              <Button
                className="flex-1"
                onClick={() => handleCreateInvoice(true)}
                disabled={isCreating}
              >
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Send className="h-4 w-4 mr-2" />
                )}
                Create & Send
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
