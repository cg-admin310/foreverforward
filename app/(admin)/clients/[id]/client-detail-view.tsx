"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  User,
  Mail,
  Phone,
  Edit,
  FileText,
  DollarSign,
  Users,
  Clock,
  CheckCircle,
  Send,
  Wrench,
  CreditCard,
  Trash2,
  MapPin,
  Globe,
  Sparkles,
  Target,
  AlertTriangle,
  Server,
  Cloud,
  Shield,
  TrendingUp,
  Heart,
  Ticket,
  CheckSquare,
  Square,
  Crown,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { dayLabel } from "@/lib/day";
import { ONBOARDING_STEPS, type OnboardingStep } from "@/lib/staff/lists";
import { Textarea } from "@/components/ui/textarea";
import {
  updateClient,
  updatePipelineStage,
  deleteClient,
  getClientDeleteCheck,
  setOnboardingStep,
  getClientWorkforce,
  assignTechnician,
  removeTechnician,
  type ClientDeleteCheck,
  type ClientWorker,
} from "@/lib/actions/clients";
import { analyzeClientWebsite } from "@/lib/actions/website-scraper";
import { generateProposal, generateContract, getClientDocuments, type Document } from "@/lib/actions/documents";
import {
  getClientBillingData,
  createInvoice,
  sendInvoice,
  enableRecurringBilling,
  disableRecurringBilling,
  getClientPaymentPortalUrl,
  InvoiceDisplay,
} from "@/lib/actions/billing";
import type { MspClient, PipelineStage } from "@/types/database";
import { ContactCard, ServiceTagPills } from "@/components/admin/crm";

interface Activity {
  id: string;
  activity_type: string;
  description: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

interface ClientDetailViewProps {
  client: MspClient;
  activities: Activity[];
}

const pipelineStages: { key: PipelineStage; label: string }[] = [
  { key: "new_lead", label: "New Lead" },
  { key: "discovery", label: "Discovery" },
  { key: "assessment", label: "Assessment" },
  { key: "proposal", label: "Proposal" },
  { key: "negotiation", label: "Negotiation" },
  { key: "contract", label: "Contract" },
  { key: "onboarding", label: "Onboarding" },
  { key: "active", label: "Active" },
  { key: "churned", label: "Churned" },
];

const servicePackageLabels: Record<string, string> = {
  foundation: "Foundation Package",
  growth: "Growth Package (Managed IT)",
  project: "Project-Based",
  custom: "Custom",
};

type TabType = "overview" | "contacts" | "documents" | "billing" | "workforce" | "activity";

/** Which onboarding steps are ticked: the newest history line for each step wins. (History arrives newest first.) */
function onboardingTicks(activities: Activity[]): Record<string, boolean> {
  const ticks: Record<string, boolean> = {};
  for (const a of activities) {
    if (a.activity_type !== "onboarding_step") continue;
    const step = a.metadata?.step;
    if (typeof step === "string" && !(step in ticks)) ticks[step] = a.metadata?.done === true;
  }
  return ticks;
}

export function ClientDetailView({ client, activities }: ClientDetailViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isUpdatingStage, setIsUpdatingStage] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [newNote, setNewNote] = useState("");
  const [deleteCheck, setDeleteCheck] = useState<ClientDeleteCheck | "loading" | "failed" | null>(null);
  const [savingStep, setSavingStep] = useState<string | null>(null);
  const [workforce, setWorkforce] = useState<{ assigned: ClientWorker[]; pool: ClientWorker[] } | "loading" | "failed" | null>(null);
  const [pickWorker, setPickWorker] = useState("");
  const [savingWorker, setSavingWorker] = useState(false);
  // Days in the stage are counted from the day the client entered it.
  const [now] = useState(() => Date.now());
  const daysInStage = client.stage_entered_at
    ? Math.max(0, Math.floor((now - new Date(client.stage_entered_at).getTime()) / 86_400_000))
    : null;
  const ticks = onboardingTicks(activities);
  const onboardingItems: { id: string; label: string; done: boolean; step?: OnboardingStep }[] = [
    { id: "assessment", label: "First assessment done", done: !!client.assessment_completed_at },
    { id: "contract", label: "Contract stage passed", done: true },
    ...ONBOARDING_STEPS.map((s) => ({ id: s.key, label: s.label, done: ticks[s.key] === true, step: s.key })),
  ];
  const onboardingDone = onboardingItems.filter((i) => i.done).length;

  // Document generation state
  const [isGeneratingProposal, setIsGeneratingProposal] = useState(false);
  const [isGeneratingContract, setIsGeneratingContract] = useState(false);
  const [isAnalyzingWebsite, setIsAnalyzingWebsite] = useState(false);
  const [generatedDocument, setGeneratedDocument] = useState<string | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);

  // Billing state
  const [billingData, setBillingData] = useState<{
    invoices: InvoiceDisplay[];
    stats: { totalBilled: number; totalPaid: number; outstanding: number };
    recurringStatus: { enabled: boolean; amount?: number; nextInvoice?: string };
  } | null>(null);
  const [isLoadingBilling, setIsLoadingBilling] = useState(false);
  const [isTogglingRecurring, setIsTogglingRecurring] = useState(false);
  const [showCreateInvoiceModal, setShowCreateInvoiceModal] = useState(false);
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [invoiceDescription, setInvoiceDescription] = useState("");
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [isSendingInvoice, setIsSendingInvoice] = useState<string | null>(null);
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  const currentStageIndex = pipelineStages.findIndex(
    (s) => s.key === client.pipeline_stage
  );

  const tabs: { key: TabType; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "contacts", label: "Contacts" },
    { key: "documents", label: "Documents" },
    { key: "billing", label: "Billing" },
    { key: "workforce", label: "Workforce" },
    { key: "activity", label: "Activity" },
  ];

  const openDeleteBox = async () => {
    setShowDeleteConfirm(true);
    setDeleteCheck("loading");
    const result = await getClientDeleteCheck(client.id);
    setDeleteCheck(result.success && result.data ? result.data : "failed");
  };

  const handleStep = async (step: OnboardingStep, done: boolean) => {
    setSavingStep(step);
    const result = await setOnboardingStep(client.id, step, done);
    if (result.success) router.refresh();
    else toast.error(result.error || "That tick didn't save. Try again.");
    setSavingStep(null);
  };

  const loadWorkforce = async () => {
    setWorkforce("loading");
    const result = await getClientWorkforce(client.id);
    setWorkforce(result.success && result.data ? result.data : "failed");
  };

  const handleAddWorker = async () => {
    if (!pickWorker) return;
    setSavingWorker(true);
    const result = await assignTechnician(client.id, pickWorker);
    if (result.success) {
      toast.success("Added to this client.");
      setPickWorker("");
      await loadWorkforce();
    } else {
      toast.error(result.error || "That didn't save. Try again.");
    }
    setSavingWorker(false);
  };

  const handleRemoveWorker = async (worker: ClientWorker) => {
    if (!confirm(`Take ${worker.name} off ${client.organization_name}? They stay in the workforce pool.`)) return;
    setSavingWorker(true);
    const result = await removeTechnician(client.id, worker.id);
    if (result.success) {
      toast.success(`${worker.name} is off this client.`);
      await loadWorkforce();
    } else {
      toast.error(result.error || "That didn't save. Try again.");
    }
    setSavingWorker(false);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const result = await deleteClient(client.id);
    if (result.success) {
      router.push("/clients");
    } else {
      toast.error(result.error || "Failed to delete client");
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleStageChange = async (newStage: PipelineStage) => {
    if (newStage === client.pipeline_stage) return;
    setIsUpdatingStage(true);
    const result = await updatePipelineStage(client.id, newStage);
    if (!result.success) {
      toast.error(result.error || "Failed to update pipeline stage");
    }
    setIsUpdatingStage(false);
    router.refresh();
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    setIsAddingNote(true);

    const existingNotes = client.notes || "";
    const timestamp = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const updatedNotes = existingNotes
      ? `${existingNotes}\n\n[${timestamp}] ${newNote}`
      : `[${timestamp}] ${newNote}`;

    const result = await updateClient(client.id, { notes: updatedNotes });
    if (result.success) {
      setNewNote("");
      router.refresh();
    } else {
      toast.error(result.error || "Failed to add note");
    }
    setIsAddingNote(false);
  };

  const handleAnalyzeWebsite = async () => {
    if (!client.website) {
      toast.error("Client has no website URL");
      return;
    }
    setIsAnalyzingWebsite(true);
    const result = await analyzeClientWebsite(client.id);
    if (result.success) {
      toast.success("Website read. The notes have what it found.");
      router.refresh();
    } else {
      toast.error(result.error || "Failed to analyze website");
    }
    setIsAnalyzingWebsite(false);
  };

  const handleGenerateProposal = async () => {
    setIsGeneratingProposal(true);
    setGeneratedDocument(null);
    const result = await generateProposal(client.id, {
      includeWebsiteAnalysis: !!client.website,
    });
    if (result.success && result.data) {
      setGeneratedDocument(result.data.content);
      loadDocuments();
    } else {
      toast.error(result.error || "Failed to generate proposal");
    }
    setIsGeneratingProposal(false);
  };

  const handleGenerateContract = async () => {
    if (!client.monthly_value || client.monthly_value <= 0) {
      toast.error("Set the monthly amount for this client first (Edit). A contract can't be written with a guessed price.");
      return;
    }
    setIsGeneratingContract(true);
    setGeneratedDocument(null);
    const result = await generateContract(client.id, {
      servicePackage: client.service_package || "growth",
      monthlyValue: client.monthly_value,
      contractTermMonths: 12,
      startDate: new Date().toISOString().split("T")[0],
      services: client.services || ["Managed IT"],
    });
    if (result.success && result.data) {
      setGeneratedDocument(result.data.content);
      loadDocuments();
    } else {
      toast.error(result.error || "Failed to generate contract");
    }
    setIsGeneratingContract(false);
  };

  const loadDocuments = async () => {
    setIsLoadingDocs(true);
    const result = await getClientDocuments(client.id);
    if (result.success && result.data) {
      setDocuments(result.data);
    }
    setIsLoadingDocs(false);
  };

  const loadBillingData = async () => {
    setIsLoadingBilling(true);
    const result = await getClientBillingData(client.id);
    if (result.success && result.data) {
      setBillingData(result.data);
    }
    setIsLoadingBilling(false);
  };

  const handleToggleRecurringBilling = async () => {
    setIsTogglingRecurring(true);
    if (billingData?.recurringStatus.enabled) {
      const result = await disableRecurringBilling(client.id);
      if (result.success) {
        loadBillingData();
      } else {
        toast.error(result.error || "Failed to disable recurring billing");
      }
    } else {
      const amount = client.monthly_value || 0;
      if (amount <= 0) {
        toast.error("Please set a monthly value for this client first");
        setIsTogglingRecurring(false);
        return;
      }
      const result = await enableRecurringBilling({
        clientId: client.id,
        monthlyAmount: amount,
        description: `Monthly IT Services - ${client.organization_name}`,
      });
      if (result.success) {
        loadBillingData();
      } else {
        toast.error(result.error || "Failed to enable recurring billing");
      }
    }
    setIsTogglingRecurring(false);
  };

  const handleCreateInvoice = async () => {
    if (!invoiceAmount || !invoiceDescription) {
      toast.error("Please fill in all fields");
      return;
    }
    setIsCreatingInvoice(true);
    const result = await createInvoice({
      clientId: client.id,
      items: [{ description: invoiceDescription, amount: parseFloat(invoiceAmount) }],
      type: "one-time",
    });
    if (result.success) {
      toast.success("Saved as a draft. Nothing was sent. Press Send on the invoice when it is ready.");
      setShowCreateInvoiceModal(false);
      setInvoiceAmount("");
      setInvoiceDescription("");
      loadBillingData();
    } else {
      toast.error(result.error || "Failed to create invoice");
    }
    setIsCreatingInvoice(false);
  };

  const handleSendInvoice = async (stripeInvoiceId: string) => {
    if (!confirm("Email this invoice to the client now? It can't be changed after it is sent.")) return;
    setIsSendingInvoice(stripeInvoiceId);
    const result = await sendInvoice(stripeInvoiceId);
    if (result.success) {
      toast.success("Invoice sent.");
      loadBillingData();
    } else {
      toast.error(result.error || "Failed to send invoice");
    }
    setIsSendingInvoice(null);
  };

  const handleOpenPaymentPortal = async () => {
    setIsOpeningPortal(true);
    const result = await getClientPaymentPortalUrl(client.id);
    if (result.success && result.data) {
      window.open(result.data.url, "_blank");
    } else {
      toast.error(result.error || "Failed to open payment portal");
    }
    setIsOpeningPortal(false);
  };

  // Load billing data when billing tab is active
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (tab === "billing" && !billingData && !isLoadingBilling) {
      loadBillingData();
    }
    if (tab === "workforce" && workforce === null) {
      loadWorkforce();
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "client_created":
        return <CheckCircle className="h-4 w-4" />;
      case "pipeline_stage_change":
        return <Send className="h-4 w-4" />;
      case "client_updated":
        return <Edit className="h-4 w-4" />;
      case "document":
        return <FileText className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const fullAddress = [
    client.address_line1,
    client.address_line2,
    client.city && client.state
      ? `${client.city}, ${client.state} ${client.zip_code || ""}`.trim()
      : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href="/clients"
          className="flex items-center gap-2 text-sm text-[var(--ff-subtle)] hover:text-[var(--ff-accent)] transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Clients
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-xl bg-[#E8EEFB] ff-light flex items-center justify-center text-[var(--ff-secondary)] font-bold text-2xl">
              {client.organization_name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0F1E45]">
                {client.organization_name}
              </h1>
              <p className="text-[var(--ff-subtle)]">
                {client.organization_type
                  ? client.organization_type.charAt(0).toUpperCase() +
                    client.organization_type.slice(1).replace("_", " ")
                  : "Organization"}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                {client.assessment_completed_at && (
                  <span className="px-2 py-1 bg-[#E8EEFB] ff-light text-[var(--ff-secondary)] text-xs font-medium rounded-full flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    Assessment Complete
                  </span>
                )}
                {client.services && client.services.map((service) => (
                  <span
                    key={service}
                    className="px-2 py-1 bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-xs font-medium rounded-full"
                  >
                    {service}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Link href={`/clients/${client.id}/edit`}>
              <Button variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              aria-label={`Delete ${client.organization_name}`}
              onClick={openDeleteBox}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800 font-medium mb-2">Delete {client.organization_name}?</p>
          {deleteCheck === "loading" && <p className="text-red-700 text-sm mb-4">Checking what is attached to this client...</p>}
          {deleteCheck === "failed" && (
            <p className="text-red-700 text-sm mb-4">
              Couldn&apos;t check what is attached to this client, so it can&apos;t be deleted right now. Close this and try again.
            </p>
          )}
          {deleteCheck && typeof deleteCheck === "object" && (
            <div className="text-red-700 text-sm mb-4 space-y-2">
              {deleteCheck.blocks.length > 0 ? (
                <>
                  <p className="font-medium">It can&apos;t be deleted yet:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    {deleteCheck.blocks.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                  <p>If they have only stopped being a client, move them to the Churned stage instead. Nothing is lost that way.</p>
                </>
              ) : (
                <>
                  <p>This can&apos;t be undone. Deleting also erases:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>{deleteCheck.documents} {deleteCheck.documents === 1 ? "document" : "documents"} (proposals and contracts)</li>
                    <li>{deleteCheck.history} {deleteCheck.history === 1 ? "line" : "lines"} of history and notes</li>
                  </ul>
                  {deleteCheck.invoices > 0 && (
                    <p>
                      {deleteCheck.invoices} paid or closed {deleteCheck.invoices === 1 ? "invoice stays" : "invoices stay"} in Billing, but with no client name.
                    </p>
                  )}
                  <p>If they have only stopped being a client, move them to the Churned stage instead.</p>
                </>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting || !deleteCheck || typeof deleteCheck !== "object" || deleteCheck.blocks.length > 0}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isDeleting ? "Deleting..." : "Delete Client"}
            </Button>
          </div>
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Health Score */}
        <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-5 flex items-center gap-4">
          <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
            <Clock className="h-4 w-4 text-[var(--ff-accent)]" />
          </div>
          <div>
            <p className="text-xs text-[var(--ff-subtle)] uppercase tracking-wide font-medium">In this stage</p>
            <p className="text-2xl font-bold text-[#0F1E45]">
              {daysInStage === null ? "–" : `${daysInStage} ${daysInStage === 1 ? "day" : "days"}`}
            </p>
            <p className="text-xs text-[var(--ff-subtle)] mt-1">
              {pipelineStages[currentStageIndex]?.label ?? "Stage not set"}
            </p>
          </div>
        </div>

        {/* MRR */}
        <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-[#E8EEFB] ff-light">
              <DollarSign className="h-4 w-4 text-[var(--ff-secondary)]" />
            </div>
            <p className="text-xs text-[var(--ff-subtle)] uppercase tracking-wide font-medium">MRR</p>
          </div>
          <p className="text-2xl font-bold text-[var(--ff-secondary)]">
            ${(client.monthly_value || 0).toLocaleString()}
          </p>
          <p className="text-xs text-[var(--ff-subtle)] mt-1">Monthly recurring</p>
        </div>

        {/* Users */}
        <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
              <Users className="h-4 w-4 text-[var(--ff-accent)]" />
            </div>
            <p className="text-xs text-[var(--ff-subtle)] uppercase tracking-wide font-medium">Users</p>
          </div>
          <p className="text-2xl font-bold text-[#0F1E45]">
            {client.user_count || "—"}
          </p>
          <p className="text-xs text-[var(--ff-subtle)] mt-1">Supported users</p>
        </div>

        {/* Devices */}
        <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-5">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-blue-50">
              <Server className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-xs text-[var(--ff-subtle)] uppercase tracking-wide font-medium">Infrastructure</p>
          </div>
          <p className="text-2xl font-bold text-[#0F1E45]">
            {client.device_count || "—"}
          </p>
          <p className="text-xs text-[var(--ff-subtle)] mt-1">Managed devices</p>
        </div>
      </div>

      {/* Pipeline Progress */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-[#0F1E45]">
            Pipeline Stage
          </span>
          <span className="text-sm text-[var(--ff-subtle)]">
            {client.monthly_value
              ? `$${client.monthly_value.toLocaleString()}/mo potential`
              : "Value TBD"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {pipelineStages.slice(0, -1).map((stage, index) => (
            <div key={stage.key} className="flex-1 relative">
              <div
                className={`h-2 rounded-full ${
                  index <= currentStageIndex
                    ? "bg-gradient-to-r from-[#F2A93B] to-[#2B4C9B]"
                    : "bg-[#CBD2E3]"
                }`}
              />
              {index === currentStageIndex && (
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-[#0F1E45] ff-dark text-white text-xs rounded whitespace-nowrap">
                  {stage.label}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-[var(--ff-subtle)]">
          <span>New Lead</span>
          <span>Active</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#CBD2E3]">
        <nav className="flex gap-6">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab.key
                  ? "border-[#F2A93B] text-[var(--ff-accent)]"
                  : "border-transparent text-[var(--ff-subtle)] hover:text-[var(--ff-muted)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === "overview" && (
            <>
              {/* Contact Info */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
              >
                <h2 className="font-semibold text-[#0F1E45] mb-4">
                  Primary Contact
                </h2>
                <div className="flex items-start gap-4 p-4 bg-[#F5F7FC] ff-light rounded-lg">
                  <div className="w-12 h-12 rounded-full bg-[#F2A93B] flex items-center justify-center text-[#0F1E45] font-semibold">
                    {client.primary_contact_name
                      .split(" ")
                      .map((n) => n.charAt(0))
                      .join("")}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#0F1E45]">
                      {client.primary_contact_name}
                    </p>
                    {client.primary_contact_title && (
                      <p className="text-sm text-[var(--ff-subtle)]">
                        {client.primary_contact_title}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-4 mt-2">
                      <a
                        href={`mailto:${client.primary_contact_email}`}
                        className="flex items-center gap-1 text-sm text-[var(--ff-muted)] hover:text-[var(--ff-accent)]"
                      >
                        <Mail className="h-4 w-4" />
                        {client.primary_contact_email}
                      </a>
                      {client.primary_contact_phone && (
                        <a
                          href={`tel:${client.primary_contact_phone}`}
                          className="flex items-center gap-1 text-sm text-[var(--ff-muted)] hover:text-[var(--ff-accent)]"
                        >
                          <Phone className="h-4 w-4" />
                          {client.primary_contact_phone}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Organization Details */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
              >
                <h2 className="font-semibold text-[#0F1E45] mb-4">
                  Organization Details
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                      <Building2 className="h-4 w-4 text-[var(--ff-accent)]" />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--ff-subtle)]">Type</p>
                      <p className="text-sm text-[#0F1E45]">
                        {client.organization_type
                          ? client.organization_type.charAt(0).toUpperCase() +
                            client.organization_type.slice(1).replace("_", " ")
                          : "Not specified"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                      <Users className="h-4 w-4 text-[var(--ff-accent)]" />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--ff-subtle)]">User Count</p>
                      <p className="text-sm text-[#0F1E45]">
                        {client.user_count || "Not specified"}
                      </p>
                    </div>
                  </div>
                  {client.website && (
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                        <Globe className="h-4 w-4 text-[var(--ff-accent)]" />
                      </div>
                      <div>
                        <p className="text-xs text-[var(--ff-subtle)]">Website</p>
                        <a
                          href={
                            client.website.startsWith("http")
                              ? client.website
                              : `https://${client.website}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-[var(--ff-accent)] hover:underline"
                        >
                          {client.website}
                        </a>
                      </div>
                    </div>
                  )}
                  {fullAddress && (
                    <div className="flex items-center gap-3 sm:col-span-2">
                      <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                        <MapPin className="h-4 w-4 text-[var(--ff-accent)]" />
                      </div>
                      <div>
                        <p className="text-xs text-[var(--ff-subtle)]">Address</p>
                        <p className="text-sm text-[#0F1E45]">{fullAddress}</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Assessment Data - shown if client completed assessment */}
              {client.assessment_completed_at && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="bg-gradient-to-br from-[#FEF4E2] to-white rounded-xl border-2 border-[#F2A93B]/30 p-6"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-[#F2A93B]/20">
                        <Sparkles className="h-5 w-5 text-[var(--ff-accent)]" />
                      </div>
                      <div>
                        <h2 className="font-semibold text-[#0F1E45]">IT Assessment Data</h2>
                        <p className="text-xs text-[var(--ff-subtle)]">
                          Completed {formatDate(client.assessment_completed_at)}
                        </p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#2B4C9B]/10 text-[var(--ff-secondary)] text-xs font-semibold">
                      <CheckCircle className="inline h-3 w-3 mr-1" />
                      Assessment Complete
                    </span>
                  </div>

                  {/* Current IT Spend Comparison */}
                  {client.current_it_spend_monthly && (
                    <div className="mb-6 p-4 rounded-lg bg-white ff-light border border-[#CBD2E3]">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs text-[var(--ff-subtle)]">Their Current IT Spend</p>
                          <p className="text-2xl font-bold text-[#0F1E45]">
                            ${client.current_it_spend_monthly.toLocaleString()}/mo
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[var(--ff-subtle)]">Our Estimate</p>
                          <p className="text-2xl font-bold text-[var(--ff-secondary)]">
                            ${(client.monthly_value || 0).toLocaleString()}/mo
                          </p>
                        </div>
                        {client.current_it_spend_monthly && client.monthly_value && (
                          <div className="text-right">
                            <p className="text-xs text-[var(--ff-subtle)]">Potential Savings</p>
                            <p className={`text-lg font-bold ${
                              client.current_it_spend_monthly > client.monthly_value
                                ? "text-[var(--ff-secondary)]"
                                : "text-[var(--ff-subtle)]"
                            }`}>
                              {client.current_it_spend_monthly > client.monthly_value ? (
                                <>
                                  <TrendingUp className="inline h-4 w-4 mr-1" />
                                  ${(client.current_it_spend_monthly - client.monthly_value).toLocaleString()}/mo
                                </>
                              ) : (
                                "Premium value"
                              )}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* IT Situation Grid */}
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="p-3 rounded-lg bg-white ff-light border border-[#CBD2E3]">
                      <div className="flex items-center gap-2 mb-1">
                        <Shield className="h-4 w-4 text-[var(--ff-accent)]" />
                        <span className="text-xs text-[var(--ff-subtle)]">IT Support</span>
                      </div>
                      <p className="text-sm font-medium text-[#0F1E45]">
                        {client.has_it_staff ? "Has internal IT" : "No internal IT"}
                      </p>
                      {client.current_it_provider && (
                        <p className="text-xs text-[var(--ff-subtle)]">Provider: {client.current_it_provider}</p>
                      )}
                    </div>
                    <div className="p-3 rounded-lg bg-white ff-light border border-[#CBD2E3]">
                      <div className="flex items-center gap-2 mb-1">
                        <Server className="h-4 w-4 text-[var(--ff-accent)]" />
                        <span className="text-xs text-[var(--ff-subtle)]">Infrastructure</span>
                      </div>
                      <p className="text-sm font-medium text-[#0F1E45]">
                        {client.device_count || "?"} devices, {client.server_count || 0} servers
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-white ff-light border border-[#CBD2E3]">
                      <div className="flex items-center gap-2 mb-1">
                        <Cloud className="h-4 w-4 text-[var(--ff-accent)]" />
                        <span className="text-xs text-[var(--ff-subtle)]">Cloud Services</span>
                      </div>
                      <p className="text-sm font-medium text-[#0F1E45]">
                        {client.cloud_services && client.cloud_services.length > 0
                          ? client.cloud_services.slice(0, 2).join(", ") + (client.cloud_services.length > 2 ? ` +${client.cloud_services.length - 2}` : "")
                          : "None specified"}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-white ff-light border border-[#CBD2E3]">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="h-4 w-4 text-[var(--ff-accent)]" />
                        <span className="text-xs text-[var(--ff-subtle)]">Timeline</span>
                      </div>
                      <p className={`text-sm font-medium ${
                        client.decision_timeline === "immediately" ? "text-[var(--ff-secondary)]" :
                        client.decision_timeline === "1-2_weeks" ? "text-[var(--ff-accent)]" : "text-[#0F1E45]"
                      }`}>
                        {client.decision_timeline === "immediately" ? "ASAP (Hot)" :
                         client.decision_timeline === "1-2_weeks" ? "1-2 weeks" :
                         client.decision_timeline === "1_month" ? "Within month" :
                         client.decision_timeline === "3_months_plus" ? "3+ months" :
                         client.decision_timeline === "just_exploring" ? "Exploring" : "Not specified"}
                      </p>
                    </div>
                  </div>

                  {/* Pain Points & Priorities */}
                  <div className="grid sm:grid-cols-2 gap-4 mb-6">
                    {client.pain_points && client.pain_points.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[var(--ff-subtle)] uppercase tracking-wider mb-2">
                          Pain Points
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {client.pain_points.map((point) => (
                            <span
                              key={point}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-50 text-red-700 text-xs"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              {point.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {client.top_priorities && client.top_priorities.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-[var(--ff-subtle)] uppercase tracking-wider mb-2">
                          Top Priorities
                        </p>
                        <div className="space-y-1">
                          {client.top_priorities.map((priority, idx) => (
                            <div
                              key={priority}
                              className="flex items-center gap-2 text-sm"
                            >
                              <span className="w-5 h-5 rounded-full bg-[#2B4C9B] text-white text-xs flex items-center justify-center font-bold">
                                {idx + 1}
                              </span>
                              <span className="text-[#0F1E45]">{priority}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Challenges & Outcomes */}
                  {(client.biggest_challenge || client.ideal_outcome) && (
                    <div className="grid sm:grid-cols-2 gap-4 mb-6">
                      {client.biggest_challenge && (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                          <p className="text-xs font-semibold text-amber-800 mb-1">Biggest Challenge</p>
                          <p className="text-sm text-amber-900 italic">&ldquo;{client.biggest_challenge}&rdquo;</p>
                        </div>
                      )}
                      {client.ideal_outcome && (
                        <div className="p-3 rounded-lg bg-green-50 border border-green-200">
                          <p className="text-xs font-semibold text-green-800 mb-1">Ideal Outcome</p>
                          <p className="text-sm text-green-900 italic">&ldquo;{client.ideal_outcome}&rdquo;</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Services Interested & Budget */}
                  <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-[#CBD2E3]">
                    {client.services_interested && client.services_interested.length > 0 && (
                      <div>
                        <span className="text-xs text-[var(--ff-subtle)] mr-2">Interested in:</span>
                        {client.services_interested.map((service) => (
                          <span
                            key={service}
                            className="inline-flex mr-1 px-2 py-1 rounded-full bg-[#E8EEFB] ff-light text-[var(--ff-secondary)] text-xs font-medium"
                          >
                            {service.replace(/_/g, " ")}
                          </span>
                        ))}
                      </div>
                    )}
                    {client.budget_range && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-[var(--ff-subtle)]" />
                        <span className="text-sm text-[var(--ff-muted)]">
                          Budget: {
                            client.budget_range === "under_500" ? "Under $500/mo" :
                            client.budget_range === "500_1000" ? "$500-1K/mo" :
                            client.budget_range === "1000_2500" ? "$1K-2.5K/mo" :
                            client.budget_range === "2500_5000" ? "$2.5K-5K/mo" :
                            client.budget_range === "5000_plus" ? "$5K+/mo" : "TBD"
                          }
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Onboarding Checklist - Show for onboarding stage */}
              {client.pipeline_stage === "onboarding" && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18 }}
                  className="bg-gradient-to-r from-[#E8EEFB] to-white rounded-xl border-2 border-[#2B4C9B]/30 p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-[#2B4C9B]/20">
                        <CheckSquare className="h-5 w-5 text-[var(--ff-secondary)]" />
                      </div>
                      <h2 className="font-semibold text-[#0F1E45]">Onboarding Checklist</h2>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#2B4C9B]/10 text-[var(--ff-secondary)] text-xs font-semibold">
                      {onboardingDone === onboardingItems.length ? "All done" : "In Progress"}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {onboardingItems.map((item) => {
                      const row = `flex w-full items-center gap-3 p-3 rounded-lg text-left transition-all ${
                        item.done ? "bg-[#2B4C9B]/10" : "bg-white ff-light border border-[#CBD2E3]"
                      }`;
                      const inside = (
                        <>
                          {item.done ? (
                            <CheckCircle className="h-5 w-5 shrink-0 text-[var(--ff-secondary)]" />
                          ) : (
                            <Square className="h-5 w-5 shrink-0 text-[var(--ff-subtle)]" />
                          )}
                          <span className={`text-sm ${item.done ? "text-[var(--ff-secondary)] font-medium" : "text-[var(--ff-muted)]"}`}>
                            {item.label}
                          </span>
                        </>
                      );
                      const step = item.step;
                      return step ? (
                        <button
                          key={item.id}
                          type="button"
                          role="checkbox"
                          aria-checked={item.done}
                          disabled={savingStep !== null}
                          onClick={() => handleStep(step, !item.done)}
                          className={`${row} hover:border-[#2B4C9B] disabled:opacity-60`}
                        >
                          {inside}
                          {savingStep === step && <span className="ml-auto text-xs text-[var(--ff-subtle)]">Saving...</span>}
                        </button>
                      ) : (
                        <div key={item.id} className={row}>
                          {inside}
                        </div>
                      );
                    })}
                    <p className="text-xs text-[var(--ff-subtle)]">
                      Click a step to tick it or untick it. Each tick is saved in this client&apos;s history with your name.
                    </p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-[#CBD2E3]">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--ff-subtle)]">Onboarding Progress</span>
                      <span className="font-medium text-[var(--ff-secondary)]">
                        {onboardingDone} / {onboardingItems.length} complete
                      </span>
                    </div>
                    <div className="mt-2 h-2 bg-[#CBD2E3] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#2B4C9B] to-[#5B7FD1]"
                        style={{ width: `${(onboardingDone / onboardingItems.length) * 100}%` }}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Notes */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
              >
                <h2 className="font-semibold text-[#0F1E45] mb-4">Notes</h2>
                {client.notes ? (
                  <p className="text-sm text-[var(--ff-muted)] bg-[#F5F7FC] ff-light p-3 rounded-lg whitespace-pre-wrap mb-4">
                    {client.notes}
                  </p>
                ) : (
                  <p className="text-sm text-[var(--ff-subtle)] mb-4">No notes yet</p>
                )}
                <div className="space-y-2">
                  <Textarea
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Add a note..."
                    rows={2}
                  />
                  <Button
                    size="sm"
                    onClick={handleAddNote}
                    disabled={isAddingNote || !newNote.trim()}
                  >
                    {isAddingNote ? "Adding..." : "Add Note"}
                  </Button>
                </div>
              </motion.div>
            </>
          )}

          {activeTab === "contacts" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Primary Contact */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-[#0F1E45]">Primary Contact</h2>
                  <span className="px-2 py-1 bg-[#F2A93B] text-[#0F1E45] text-xs font-medium rounded-full flex items-center gap-1">
                    <Crown className="h-3 w-3" />
                    Primary
                  </span>
                </div>
                <ContactCard
                  name={client.primary_contact_name}
                  email={client.primary_contact_email}
                  phone={client.primary_contact_phone || undefined}
                  role={client.primary_contact_title || undefined}
                  isPrimary={true}
                />
              </div>

              {/* Secondary Contacts - Placeholder for future */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-[#0F1E45]">Additional Contacts</h2>
                </div>
                <div className="text-center py-8">
                  <Users className="h-10 w-10 text-[#CBD2E3] mx-auto mb-3" />
                  <p className="text-sm text-[var(--ff-subtle)]">No additional contacts added</p>
                </div>
              </div>

              {/* Contact Summary Card */}
              <div className="bg-gradient-to-r from-[#FEF4E2] to-[#E8EEFB] rounded-xl border border-[#FFC85C] p-6">
                <h3 className="font-semibold text-[#0F1E45] mb-3">Quick Contact Actions</h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  <a
                    href={`mailto:${client.primary_contact_email}`}
                    className="flex items-center gap-2 p-3 bg-white ff-light rounded-lg hover:shadow-sm transition-all"
                  >
                    <Mail className="h-4 w-4 text-[var(--ff-accent)]" />
                    <span className="text-sm text-[var(--ff-muted)]">Send Email</span>
                  </a>
                  {client.primary_contact_phone && (
                    <a
                      href={`tel:${client.primary_contact_phone}`}
                      className="flex items-center gap-2 p-3 bg-white ff-light rounded-lg hover:shadow-sm transition-all"
                    >
                      <Phone className="h-4 w-4 text-[var(--ff-secondary)]" />
                      <span className="text-sm text-[var(--ff-muted)]">Call Contact</span>
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "documents" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Actions */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {client.website && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAnalyzeWebsite}
                      disabled={isAnalyzingWebsite}
                    >
                      <Globe className="h-4 w-4 mr-2" />
                      {isAnalyzingWebsite ? "Analyzing..." : "Analyze Website"}
                    </Button>
                  )}
                  <Button
                    variant={client.assessment_completed_at ? "default" : "outline"}
                    size="sm"
                    onClick={handleGenerateProposal}
                    disabled={isGeneratingProposal}
                    className={client.assessment_completed_at ? "bg-[#2B4C9B] hover:bg-[#1F3A7A]" : ""}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    {isGeneratingProposal ? "Generating..." : (
                      <>
                        Generate Proposal
                        {client.assessment_completed_at && (
                          <Sparkles className="h-3 w-3 ml-1.5" />
                        )}
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateContract}
                    disabled={isGeneratingContract}
                  >
                    {isGeneratingContract ? "Generating..." : "Generate Contract"}
                  </Button>
                </div>
              </div>

              {/* Generated Document Preview */}
              {generatedDocument && (
                <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
                  <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
                    <h2 className="font-semibold text-[#0F1E45]">Generated Document</h2>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setGeneratedDocument(null)}
                    >
                      Close
                    </Button>
                  </div>
                  <div className="p-6 prose prose-sm max-w-none">
                    <pre className="whitespace-pre-wrap text-sm text-[var(--ff-muted)] bg-[#F5F7FC] ff-light p-4 rounded-lg overflow-auto max-h-[600px]">
                      {generatedDocument}
                    </pre>
                  </div>
                </div>
              )}

              {/* Documents List */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
                <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
                  <h2 className="font-semibold text-[#0F1E45]">Documents</h2>
                  <Button variant="outline" size="sm" onClick={loadDocuments}>
                    Refresh
                  </Button>
                </div>
                {isLoadingDocs ? (
                  <div className="p-8 text-center">
                    <p className="text-sm text-[var(--ff-subtle)]">Loading...</p>
                  </div>
                ) : documents.length > 0 ? (
                  <div className="divide-y divide-[#CBD2E3]">
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-4 flex items-center justify-between hover:bg-[#F5F7FC]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                            <FileText className="h-4 w-4 text-[var(--ff-accent)]" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#0F1E45]">
                              {doc.title}
                            </p>
                            <p className="text-xs text-[var(--ff-subtle)]">
                              {doc.document_type} • {doc.status} • {formatDate(doc.created_at)}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setGeneratedDocument(doc.content)}
                        >
                          View
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center">
                    <FileText className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                    <p className="text-sm text-[var(--ff-subtle)]">No documents yet</p>
                    <p className="text-xs text-[var(--ff-subtle)] mt-1">
                      Generate proposals and contracts using the buttons above
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "billing" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {isLoadingBilling ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#F2A93B]" />
                </div>
              ) : (
                <>
                  {/* Billing Summary */}
                  <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="font-semibold text-[#0F1E45]">
                        Billing Summary
                      </h2>
                      <div className="flex items-center gap-2">
                        {client.stripe_customer_id && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleOpenPaymentPortal}
                            disabled={isOpeningPortal}
                          >
                            {isOpeningPortal ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                            ) : (
                              <Globe className="h-4 w-4 mr-2" />
                            )}
                            Payment Portal
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-4 gap-4">
                      <div className="p-4 bg-[#F5F7FC] ff-light rounded-lg">
                        <p className="text-xs text-[var(--ff-subtle)]">Monthly Value</p>
                        <p className="text-2xl font-bold text-[var(--ff-secondary)]">
                          ${(client.monthly_value || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="p-4 bg-[#F5F7FC] ff-light rounded-lg">
                        <p className="text-xs text-[var(--ff-subtle)]">Total Billed</p>
                        <p className="text-2xl font-bold text-[#0F1E45]">
                          ${(billingData?.stats.totalBilled || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="p-4 bg-[#F5F7FC] ff-light rounded-lg">
                        <p className="text-xs text-[var(--ff-subtle)]">Total Paid</p>
                        <p className="text-2xl font-bold text-[var(--ff-secondary)]">
                          ${(billingData?.stats.totalPaid || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="p-4 bg-[#F5F7FC] ff-light rounded-lg">
                        <p className="text-xs text-[var(--ff-subtle)]">Outstanding</p>
                        <p className="text-2xl font-bold text-[var(--ff-accent)]">
                          ${(billingData?.stats.outstanding || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Recurring Billing */}
                  <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold text-[#0F1E45]">Auto-Recurring Billing</h3>
                        <p className="text-sm text-[var(--ff-subtle)] mt-1">
                          {billingData?.recurringStatus.enabled
                            ? `Invoices automatically generated - Next: ${
                                billingData.recurringStatus.nextInvoice
                                  ? formatDate(billingData.recurringStatus.nextInvoice)
                                  : "Pending"
                              }`
                            : "Manually create invoices each billing period"}
                        </p>
                      </div>
                      <Button
                        variant={billingData?.recurringStatus.enabled ? "outline" : "default"}
                        onClick={handleToggleRecurringBilling}
                        disabled={isTogglingRecurring || !client.monthly_value}
                      >
                        {isTogglingRecurring ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                        ) : billingData?.recurringStatus.enabled ? (
                          <AlertTriangle className="h-4 w-4 mr-2" />
                        ) : (
                          <TrendingUp className="h-4 w-4 mr-2" />
                        )}
                        {billingData?.recurringStatus.enabled ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  </div>

                  {/* Invoices */}
                  <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
                    <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
                      <h2 className="font-semibold text-[#0F1E45]">Invoices</h2>
                      <div className="flex gap-2">
                        <Link href="/billing">
                          <Button variant="outline" size="sm">
                            View All
                          </Button>
                        </Link>
                        <Button size="sm" onClick={() => setShowCreateInvoiceModal(true)}>
                          <CreditCard className="h-4 w-4 mr-2" />
                          Create Invoice
                        </Button>
                      </div>
                    </div>
                    {billingData?.invoices && billingData.invoices.length > 0 ? (
                      <div className="divide-y divide-[#CBD2E3]">
                        {billingData.invoices.slice(0, 10).map((invoice) => (
                          <div
                            key={invoice.id}
                            className="p-4 flex items-center justify-between hover:bg-[#F5F7FC]"
                          >
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                                <CreditCard className="h-4 w-4 text-[var(--ff-accent)]" />
                              </div>
                              <div>
                                <Link
                                  href={`/billing/${invoice.id}`}
                                  className="text-sm font-medium text-[#0F1E45] hover:text-[var(--ff-accent)]"
                                >
                                  {invoice.number || "Draft"}
                                </Link>
                                <p className="text-xs text-[var(--ff-subtle)]">
                                  ${invoice.amount.toLocaleString()} • {invoice.type}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span
                                className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${
                                  invoice.status === "paid"
                                    ? "bg-green-100 text-green-700"
                                    : invoice.status === "open"
                                    ? "bg-blue-100 text-blue-700"
                                    : invoice.status === "draft"
                                    ? "bg-gray-100 text-gray-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {invoice.status}
                              </span>
                              {invoice.status === "draft" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleSendInvoice(invoice.stripeInvoiceId)}
                                  disabled={isSendingInvoice === invoice.stripeInvoiceId}
                                >
                                  {isSendingInvoice === invoice.stripeInvoiceId ? (
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current" />
                                  ) : (
                                    <Send className="h-3 w-3" />
                                  )}
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center">
                        <CreditCard className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                        <p className="text-sm text-[var(--ff-subtle)]">No invoices yet</p>
                        <p className="text-xs text-[var(--ff-subtle)] mt-1">
                          Create an invoice or enable recurring billing
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Create Invoice Modal */}
              {showCreateInvoiceModal && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white ff-light rounded-xl max-w-md w-full p-6"
                  >
                    <h2 className="text-lg font-semibold text-[#0F1E45] mb-4">
                      Create Invoice
                    </h2>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                          Amount
                        </label>
                        <div className="relative">
                          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ff-subtle)]" />
                          <input
                            type="number"
                            value={invoiceAmount}
                            onChange={(e) => setInvoiceAmount(e.target.value)}
                            placeholder="0.00"
                            className="w-full pl-10 pr-3 py-2 border border-[#CBD2E3] rounded-lg focus:ring-2 focus:ring-[var(--ff-ring)] focus:border-transparent"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[var(--ff-muted)] mb-1">
                          Description
                        </label>
                        <textarea
                          value={invoiceDescription}
                          onChange={(e) => setInvoiceDescription(e.target.value)}
                          placeholder="Invoice description..."
                          rows={3}
                          className="w-full px-3 py-2 border border-[#CBD2E3] rounded-lg focus:ring-2 focus:ring-[var(--ff-ring)] focus:border-transparent"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3 mt-6">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setShowCreateInvoiceModal(false);
                          setInvoiceAmount("");
                          setInvoiceDescription("");
                        }}
                        disabled={isCreatingInvoice}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={handleCreateInvoice}
                        disabled={isCreatingInvoice || !invoiceAmount || !invoiceDescription}
                      >
                        {isCreatingInvoice ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                        ) : (
                          <CreditCard className="h-4 w-4 mr-2" />
                        )}
                        Create Invoice
                      </Button>
                    </div>
                  </motion.div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "workforce" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
            >
              <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
                <h2 className="font-semibold text-[#0F1E45]">
                  Assigned Workforce
                </h2>
              </div>
              {(workforce === null || workforce === "loading") && (
                <p className="p-8 text-center text-sm text-[var(--ff-subtle)]">Loading...</p>
              )}
              {workforce === "failed" && (
                <div className="p-6 text-center">
                  <p role="alert" className="text-sm text-[#B42318]">The workforce list didn&apos;t load. Don&apos;t read this as nobody assigned.</p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={loadWorkforce}>Try again</Button>
                </div>
              )}
              {workforce && typeof workforce === "object" && (
                <div>
                  {workforce.assigned.length > 0 ? (
                    <ul className="divide-y divide-[#CBD2E3]">
                      {workforce.assigned.map((w) => (
                        <li key={w.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium text-[#0F1E45]">{w.name}</p>
                            <p className="text-xs text-[var(--ff-subtle)]">
                              {[w.email, w.phone, w.certifications.join(", ")].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                          <Button variant="outline" size="sm" disabled={savingWorker} onClick={() => handleRemoveWorker(w)}>
                            Take off this client
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-8 text-center">
                      <Wrench className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                      <p className="text-sm text-[var(--ff-subtle)]">Nobody from the workforce pool is on this client yet.</p>
                    </div>
                  )}
                  <div className="p-4 border-t border-[#CBD2E3]">
                    {workforce.pool.length > 0 ? (
                      <div className="flex flex-wrap items-end gap-3">
                        <label className="text-sm text-[var(--ff-muted)]">
                          <span className="block mb-1 font-medium text-[#0F1E45]">Add someone from the pool</span>
                          <select
                            value={pickWorker}
                            onChange={(e) => setPickWorker(e.target.value)}
                            className="min-w-[16rem] rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45]"
                          >
                            <option value="">Pick a person</option>
                            {workforce.pool.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name}{w.availability === "available" ? "" : w.availability === "assigned" ? " (assigned elsewhere)" : " (not available)"}
                              </option>
                            ))}
                          </select>
                        </label>
                        <Button size="sm" disabled={!pickWorker || savingWorker} onClick={handleAddWorker}>
                          {savingWorker ? "Saving..." : "Add to this client"}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--ff-subtle)]">
                        There is nobody else in the workforce pool.{" "}
                        <Link href="/workforce" className="font-medium text-[var(--ff-secondary)] underline">Add people on the Workforce page.</Link>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "activity" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
            >
              <div className="p-4 border-b border-[#CBD2E3]">
                <h2 className="font-semibold text-[#0F1E45]">
                  Activity Timeline
                </h2>
              </div>
              {activities.length > 0 ? (
                <div className="divide-y divide-[#CBD2E3]">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="p-4 flex items-start gap-3"
                    >
                      <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light text-[var(--ff-accent)]">
                        {getActivityIcon(activity.activity_type)}
                      </div>
                      <div>
                        <p className="text-sm text-[#0F1E45]">
                          {activity.description}
                        </p>
                        <p className="text-xs text-[var(--ff-subtle)] mt-1">
                          {formatDate(activity.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <Clock className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                  <p className="text-sm text-[var(--ff-subtle)]">No activity yet</p>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
          >
            <h3 className="font-semibold text-[#0F1E45] mb-3">Quick Actions</h3>
            <div className="space-y-2">
              {client.primary_contact_phone && (
                <a
                  href={`tel:${client.primary_contact_phone}`}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--ff-muted)] hover:bg-[#ECEFF7] transition-colors"
                >
                  <Phone className="h-4 w-4" />
                  Call Contact
                </a>
              )}
              <a
                href={`mailto:${client.primary_contact_email}`}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-[var(--ff-muted)] hover:bg-[#ECEFF7] transition-colors"
              >
                <Mail className="h-4 w-4" />
                Send Email
              </a>
            </div>
          </motion.div>

          {/* Pipeline Stage */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
          >
            <h3 className="font-semibold text-[#0F1E45] mb-3">
              Move Pipeline Stage
            </h3>
            <select
              value={client.pipeline_stage}
              onChange={(e) => handleStageChange(e.target.value as PipelineStage)}
              disabled={isUpdatingStage}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD2E3] bg-white ff-light text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]"
            >
              {pipelineStages.map((stage) => (
                <option key={stage.key} value={stage.key}>
                  {stage.label}
                </option>
              ))}
            </select>
          </motion.div>

          {/* Service Package */}
          {client.service_package && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
            >
              <h3 className="font-semibold text-[#0F1E45] mb-3">
                Service Package
              </h3>
              <div className="p-3 bg-[#E8EEFB] ff-light rounded-lg">
                <p className="text-sm font-medium text-[var(--ff-secondary)]">
                  {servicePackageLabels[client.service_package] ||
                    client.service_package}
                </p>
              </div>
            </motion.div>
          )}

          {/* Services */}
          {client.services && client.services.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
            >
              <h3 className="font-semibold text-[#0F1E45] mb-3">
                Service Interests
              </h3>
              <div className="space-y-2">
                {client.services.map((service) => (
                  <div
                    key={service}
                    className="flex items-center gap-2 p-2 bg-[#FEF4E2] ff-light rounded-lg"
                  >
                    <Wrench className="h-4 w-4 text-[var(--ff-accent)]" />
                    <span className="text-sm text-[#0F1E45]">{service}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Key Dates */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
          >
            <h3 className="font-semibold text-[#0F1E45] mb-3">Key Dates</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--ff-subtle)]">Created</span>
                <span className="text-[#0F1E45]">
                  {formatDate(client.created_at)}
                </span>
              </div>
              {client.stage_entered_at && (
                <div className="flex justify-between">
                  <span className="text-[var(--ff-subtle)]">Stage entered</span>
                  <span className="text-[#0F1E45]">
                    {formatDate(client.stage_entered_at)}
                  </span>
                </div>
              )}
              {client.contract_start_date && (
                <div className="flex justify-between">
                  <span className="text-[var(--ff-subtle)]">Contract start</span>
                  <span className="text-[#0F1E45]">
                    {dayLabel(client.contract_start_date)}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
