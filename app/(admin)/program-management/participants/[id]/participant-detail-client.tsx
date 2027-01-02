"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Edit,
  Bot,
  MessageSquare,
  FileText,
  CheckCircle,
  Award,
  Target,
  Loader2,
  X,
} from "lucide-react";
import { dayLabel, programProgress } from "@/lib/day";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  Participant,
  Checkin,
  Activity,
  Document,
  TravisConversation,
  Cohort,
  User,
} from "@/types/database";
import { addCheckin, updateParticipant, moveCase } from "@/lib/actions/participants";
import { PathForwardEditor, PathForwardPlan } from "@/components/admin/path-forward-editor";

interface ParticipantDetailClientProps {
  participant: Participant;
  checkins: Checkin[];
  activities: Activity[];
  documents: Document[];
  travisConversations: TravisConversation[];
  cohort: Cohort | null;
  caseWorker: User | null;
  availableCohorts: Cohort[];
  /** Who a case can be moved to. Empty unless an admin is looking. */
  caseManagers: { id: string; name: string }[];
}

type TabType =
  | "overview"
  | "path_forward"
  | "checkins"
  | "travis"
  | "certifications"
  | "documents"
  | "activity";

const programNames: Record<string, string> = {
  father_forward: "Father Forward",
  tech_ready_youth: "Tech-Ready Youth",
  making_moments: "Making Moments",
  from_script_to_screen: "From Script to Screen",
  stories_from_my_future: "Stories from My Future",
  lula: "LULA",
};

export function ParticipantDetailClient({
  participant,
  checkins,
  activities,
  documents,
  travisConversations,
  cohort,
  caseWorker,
  availableCohorts,
  caseManagers,
}: ParticipantDetailClientProps) {
  const router = useRouter();
  const [moveTo, setMoveTo] = useState("");
  const [moving, setMoving] = useState(false);
  const handleMoveCase = async () => {
    if (!moveTo) return;
    const to = moveTo === "cohort" ? null : moveTo;
    const toName = to ? caseManagers.find((m) => m.id === to)?.name ?? "them" : "the cohort's case manager";
    if (!confirm(`Move ${participant.first_name}'s case to ${toName}? Follow-ups and flags for this person will show on their list from now on.`)) return;
    setMoving(true);
    const result = await moveCase(participant.id, to);
    if (result.success) {
      toast.success(`The case is now with ${toName}.`);
      setMoveTo("");
      router.refresh();
    } else {
      toast.error(result.error || "The case was not moved. Try again.");
    }
    setMoving(false);
  };
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [newCheckinNotes, setNewCheckinNotes] = useState("");
  const [checkinType, setCheckinType] = useState("weekly");
  const [moodRating, setMoodRating] = useState<number>(3);
  const [engagementRating, setEngagementRating] = useState<number>(3);
  const [isSubmittingCheckin, setIsSubmittingCheckin] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const [localCheckins, setLocalCheckins] = useState<Checkin[]>(checkins);
  // The newest check-in holds the follow-up. A new check-in with no date would quietly cancel it,
  // so the date that is still open is carried into the form.
  const openFollowUp = (list: Checkin[]) => (list[0]?.follow_up_needed && list[0].follow_up_date ? list[0].follow_up_date.slice(0, 10) : "");
  const [followUpDate, setFollowUpDate] = useState(() => openFollowUp(checkins));
  const [showPathForwardEditor, setShowPathForwardEditor] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editStatus, setEditStatus] = useState(participant.status);
  const [editCohortId, setEditCohortId] = useState(participant.cohort_id || "none");
  const [localParticipant, setLocalParticipant] = useState<Participant>(participant);
  // Progress comes from the cohort's dates. The week saved on the person never changes.
  const shownCohort = localParticipant.cohort_id
    ? availableCohorts.find((c) => c.id === localParticipant.cohort_id) ?? (cohort?.id === localParticipant.cohort_id ? cohort : null)
    : null;
  const progress = programProgress(localParticipant.status, shownCohort);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
      case "enrolled":
        return "bg-green-100 text-green-700";
      case "on_hold":
        return "bg-yellow-100 text-yellow-600";
      case "completed":
        return "bg-[#E8EEFB] ff-light text-[var(--ff-secondary)]";
      case "withdrawn":
        return "bg-red-100 text-red-600";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const tabs: { key: TabType; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "path_forward", label: "Path Forward" },
    { key: "checkins", label: "Check-ins" },
    { key: "travis", label: "Travis AI" },
    { key: "certifications", label: "Certifications" },
    { key: "documents", label: "Documents" },
    { key: "activity", label: "Activity" },
  ];

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    return formatDate(dateString);
  };

  // Parse path forward plan from JSON
  const pathForwardPlan = localParticipant.path_forward_plan as PathForwardPlan | null;

  // Handle saving Path Forward plan
  const handleSavePathForwardPlan = async (plan: PathForwardPlan) => {
    const result = await updateParticipant(localParticipant.id, {
      path_forward_plan: plan as unknown as Participant["path_forward_plan"],
    });

    if (result.success && result.data) {
      setLocalParticipant(result.data);
      setShowPathForwardEditor(false);
    } else {
      throw new Error(result.error || "Failed to save plan");
    }
  };

  // Handle check-in submission
  const handleSubmitCheckin = async () => {
    if (!newCheckinNotes.trim()) {
      setCheckinError("Please enter check-in notes");
      return;
    }

    setIsSubmittingCheckin(true);
    setCheckinError(null);

    const result = await addCheckin(participant.id, {
      checkinType,
      notes: newCheckinNotes,
      moodRating,
      engagementRating,
      followUpNeeded: !!followUpDate,
      followUpDate: followUpDate || undefined,
    });

    if (result.success && result.data) {
      setLocalCheckins([result.data, ...localCheckins]);
      setFollowUpDate(openFollowUp([result.data]));
      setNewCheckinNotes("");
      setCheckinType("weekly");
      setMoodRating(3);
      setEngagementRating(3);
    } else {
      setCheckinError(result.error || "Failed to save check-in");
    }

    setIsSubmittingCheckin(false);
  };

  // Handle edit save
  const [editError, setEditError] = useState<string | null>(null);

  const handleSaveEdit = async () => {
    setIsUpdating(true);
    setEditError(null);

    const updates: {
      status?: "applicant" | "enrolled" | "active" | "on_hold" | "completed" | "withdrawn";
      cohort_id?: string | null;
      enrolled_at?: string;
    } = {};

    if (editStatus !== localParticipant.status) {
      updates.status = editStatus as typeof updates.status;
      if (editStatus === "enrolled" && !localParticipant.enrolled_at) {
        updates.enrolled_at = new Date().toISOString();
      }
    }

    if (editCohortId !== (localParticipant.cohort_id || "none")) {
      updates.cohort_id = editCohortId === "none" ? null : editCohortId;
    }

    if (Object.keys(updates).length === 0) {
      setShowEditModal(false);
      setIsUpdating(false);
      return;
    }

    const result = await updateParticipant(localParticipant.id, updates);

    if (result.success && result.data) {
      setLocalParticipant(result.data);
      setShowEditModal(false);
    } else {
      setEditError(result.error || "Failed to update participant");
    }

    setIsUpdating(false);
  };

  // Get activity icon and color
  const getActivityStyle = (activityType: string) => {
    if (activityType.includes("travis") || activityType.includes("ai")) {
      return { bg: "bg-[#FEF4E2] ff-light", text: "text-[var(--ff-accent)]", icon: Bot };
    }
    if (activityType.includes("certification") || activityType.includes("complete")) {
      return { bg: "bg-[#E8EEFB] ff-light", text: "text-[var(--ff-secondary)]", icon: Award };
    }
    if (activityType.includes("check")) {
      return { bg: "bg-blue-50", text: "text-blue-600", icon: MessageSquare };
    }
    return { bg: "bg-blue-50", text: "text-blue-600", icon: CheckCircle };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href="/program-management/participants"
          className="flex items-center gap-2 text-sm text-[var(--ff-subtle)] hover:text-[var(--ff-accent)] transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Participants
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-full bg-[#FEF4E2] ff-light flex items-center justify-center text-[var(--ff-accent)] font-bold text-2xl">
              {participant.first_name.charAt(0)}
              {participant.last_name.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0F1E45]">
                {localParticipant.first_name} {localParticipant.last_name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="px-2 py-1 bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-xs font-medium rounded-full">
                  {programNames[localParticipant.program] || localParticipant.program}
                </span>
                {localParticipant.cohort_id && (
                  <span className="text-sm text-[var(--ff-muted)]">
                    {availableCohorts.find(c => c.id === localParticipant.cohort_id)?.name || cohort?.name}
                  </span>
                )}
                <span className="text-[var(--ff-subtle)]">•</span>
                <span
                  className={`inline-flex px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(
                    localParticipant.status
                  )}`}
                >
                  {localParticipant.status.replace("_", " ")}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowEditModal(true)}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
            <Button size="sm" onClick={() => setActiveTab("checkins")}>
              <MessageSquare className="h-4 w-4 mr-2" />
              Add Check-in
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-[#0F1E45]">Program Progress</span>
          <span className="text-sm text-[var(--ff-subtle)]">{progress.label}</span>
        </div>
        <div className="h-3 bg-[#CBD2E3] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#F2A93B] to-[#2B4C9B] rounded-full transition-all"
            style={{ width: `${progress.percent ?? 0}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-[var(--ff-subtle)]">
          <span>Enrolled: {formatDate(participant.enrolled_at)}</span>
          {shownCohort?.end_date && <span>Cohort End: {dayLabel(shownCohort.end_date)}</span>}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#CBD2E3] overflow-x-auto">
        <nav className="flex gap-6 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap ${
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
                <h2 className="font-semibold text-[#0F1E45] mb-4">Contact Information</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                      <Mail className="h-4 w-4 text-[var(--ff-accent)]" />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--ff-subtle)]">Email</p>
                      <p className="text-sm text-[#0F1E45]">{participant.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                      <Phone className="h-4 w-4 text-[var(--ff-accent)]" />
                    </div>
                    <div>
                      <p className="text-xs text-[var(--ff-subtle)]">Phone</p>
                      <p className="text-sm text-[#0F1E45]">{participant.phone || "-"}</p>
                    </div>
                  </div>
                  {participant.address_line1 && (
                    <div className="sm:col-span-2 flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                        <Calendar className="h-4 w-4 text-[var(--ff-accent)]" />
                      </div>
                      <div>
                        <p className="text-xs text-[var(--ff-subtle)]">Address</p>
                        <p className="text-sm text-[#0F1E45]">
                          {participant.address_line1}
                          {participant.address_line2 && `, ${participant.address_line2}`}
                          <br />
                          {participant.city}, {participant.state} {participant.zip_code}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Goals & Barriers */}
              {(participant.goals || participant.barriers) && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
                >
                  <h2 className="font-semibold text-[#0F1E45] mb-4">Goals & Barriers</h2>
                  <div className="space-y-4">
                    {participant.goals && (
                      <div>
                        <p className="text-sm font-medium text-[var(--ff-subtle)] mb-2">Goals</p>
                        <p className="text-sm text-[var(--ff-muted)] bg-[#F5F7FC] ff-light p-3 rounded-lg">
                          {participant.goals}
                        </p>
                      </div>
                    )}
                    {participant.barriers && (
                      <div>
                        <p className="text-sm font-medium text-[var(--ff-subtle)] mb-2">Barriers</p>
                        <p className="text-sm text-[var(--ff-muted)] bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                          {participant.barriers}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
              >
                <div className="p-4 border-b border-[#CBD2E3]">
                  <h2 className="font-semibold text-[#0F1E45]">Recent Activity</h2>
                </div>
                <div className="divide-y divide-[#CBD2E3]">
                  {activities.length > 0 ? (
                    activities.slice(0, 5).map((activity) => {
                      const style = getActivityStyle(activity.activity_type);
                      const Icon = style.icon;
                      return (
                        <div key={activity.id} className="p-4 flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${style.bg} ${style.text}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm text-[#0F1E45]">{activity.description}</p>
                            <p className="text-xs text-[var(--ff-subtle)] mt-1">
                              {getRelativeTime(activity.created_at)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-8 text-center text-sm text-[var(--ff-subtle)]">
                      No activity recorded yet
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          )}

          {activeTab === "path_forward" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {pathForwardPlan ? (
                <>
                  {/* Edit Button */}
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowPathForwardEditor(true)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Plan
                    </Button>
                  </div>

                  {/* Career Goal */}
                  {pathForwardPlan.career_goal && (
                    <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Target className="h-5 w-5 text-[var(--ff-accent)]" />
                        <h2 className="font-semibold text-[#0F1E45]">Career Goal</h2>
                      </div>
                      <p className="text-lg font-medium text-[#0F1E45]">
                        {pathForwardPlan.career_goal}
                      </p>
                    </div>
                  )}

                  {/* Short-term Goals */}
                  {pathForwardPlan.short_term_goals && pathForwardPlan.short_term_goals.length > 0 && (
                    <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                      <h2 className="font-semibold text-[#0F1E45] mb-4">Short-term Goals</h2>
                      <div className="space-y-3">
                        {pathForwardPlan.short_term_goals.map((item, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-3 p-3 bg-[#F5F7FC] ff-light rounded-lg"
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                item.completed ? "bg-[#2B4C9B]" : "bg-[#CBD2E3]"
                              }`}
                            >
                              {item.completed && <CheckCircle className="h-4 w-4 text-white" />}
                            </div>
                            <span
                              className={`text-sm ${
                                item.completed ? "text-[var(--ff-subtle)] line-through" : "text-[#0F1E45]"
                              }`}
                            >
                              {item.goal}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Long-term Goals */}
                  {pathForwardPlan.long_term_goals && pathForwardPlan.long_term_goals.length > 0 && (
                    <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                      <h2 className="font-semibold text-[#0F1E45] mb-4">Long-term Goals</h2>
                      <div className="space-y-3">
                        {pathForwardPlan.long_term_goals.map((item, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-3 p-3 bg-[#F5F7FC] ff-light rounded-lg"
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                item.completed ? "bg-[#2B4C9B]" : "bg-[#CBD2E3]"
                              }`}
                            >
                              {item.completed && <CheckCircle className="h-4 w-4 text-white" />}
                            </div>
                            <span
                              className={`text-sm ${
                                item.completed ? "text-[var(--ff-subtle)] line-through" : "text-[#0F1E45]"
                              }`}
                            >
                              {item.goal}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Barriers & Support */}
                  {(pathForwardPlan.barriers || pathForwardPlan.support_plan) && (
                    <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                      <h2 className="font-semibold text-[#0F1E45] mb-4">Barriers & Support Plan</h2>
                      <div className="space-y-4">
                        {pathForwardPlan.barriers && pathForwardPlan.barriers.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-[var(--ff-subtle)] mb-2">
                              Identified Barriers
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {pathForwardPlan.barriers.map((barrier, index) => (
                                <span
                                  key={index}
                                  className="px-3 py-1 bg-yellow-50 text-yellow-700 text-sm rounded-full"
                                >
                                  {barrier}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {pathForwardPlan.support_plan && (
                          <div>
                            <p className="text-sm font-medium text-[var(--ff-subtle)] mb-2">Support Plan</p>
                            <p className="text-sm text-[var(--ff-muted)] bg-[#F5F7FC] ff-light p-3 rounded-lg">
                              {pathForwardPlan.support_plan}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-8 text-center">
                  <Target className="h-12 w-12 text-[#CBD2E3] mx-auto mb-3" />
                  <h3 className="font-medium text-[#0F1E45] mb-2">No Path Forward Plan Yet</h3>
                  <p className="text-sm text-[var(--ff-subtle)] mb-4">
                    Create a personalized development plan for this participant.
                  </p>
                  <Button onClick={() => setShowPathForwardEditor(true)}>Create Plan</Button>
                </div>
              )}
            </motion.div>
          )}

          {/* Path Forward Editor Modal */}
          {showPathForwardEditor && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white ff-light rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6"
              >
                <div className="flex justify-end mb-2">
                  <button
                    onClick={() => setShowPathForwardEditor(false)}
                    className="p-1 rounded hover:bg-[#ECEFF7] text-[var(--ff-subtle)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <PathForwardEditor
                  initialPlan={pathForwardPlan}
                  participantName={`${localParticipant.first_name} ${localParticipant.last_name}`}
                  onSave={handleSavePathForwardPlan}
                  onCancel={() => setShowPathForwardEditor(false)}
                />
              </motion.div>
            </div>
          )}

          {/* Edit Participant Modal */}
          {showEditModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white ff-light rounded-xl max-w-md w-full p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-semibold text-[#0F1E45]">Edit Participant</h2>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="p-1 rounded hover:bg-[#ECEFF7] text-[var(--ff-subtle)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="edit-status">Status</Label>
                    <Select value={editStatus} onValueChange={(value) => value && setEditStatus(value)}>
                      <SelectTrigger id="edit-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="applicant">Applicant</SelectItem>
                        <SelectItem value="enrolled">Enrolled</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="on_hold">On Hold</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="withdrawn">Withdrawn</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="edit-cohort">Cohort</Label>
                    <Select value={editCohortId} onValueChange={(value) => value && setEditCohortId(value)}>
                      <SelectTrigger id="edit-cohort">
                        <SelectValue placeholder="Select a cohort" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Cohort</SelectItem>
                        {availableCohorts.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {editError && (
                    <p className="text-sm text-red-600">{editError}</p>
                  )}

                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowEditModal(false);
                        setEditStatus(localParticipant.status);
                        setEditCohortId(localParticipant.cohort_id || "none");
                        setEditError(null);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleSaveEdit} disabled={isUpdating}>
                      {isUpdating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Save Changes
                    </Button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}

          {activeTab === "checkins" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Add Check-in Form */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                <h2 className="font-semibold text-[#0F1E45] mb-4">Add Check-in Note</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="checkin-type">Check-in Type</Label>
                      <Select value={checkinType} onValueChange={(value) => value && setCheckinType(value)}>
                        <SelectTrigger id="checkin-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="ad_hoc">Ad-hoc</SelectItem>
                          <SelectItem value="follow_up">Follow-up</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="mood">Mood (1-5)</Label>
                        <Input
                          id="mood"
                          type="number"
                          min={1}
                          max={5}
                          value={moodRating}
                          onChange={(e) => setMoodRating(parseInt(e.target.value) || 3)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="engagement">Engagement (1-5)</Label>
                        <Input
                          id="engagement"
                          type="number"
                          min={1}
                          max={5}
                          value={engagementRating}
                          onChange={(e) => setEngagementRating(parseInt(e.target.value) || 3)}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="checkin-notes">Notes</Label>
                    <Textarea
                      id="checkin-notes"
                      placeholder="Record your check-in notes..."
                      value={newCheckinNotes}
                      onChange={(e) => setNewCheckinNotes(e.target.value)}
                      rows={4}
                    />
                  </div>
                  <div>
                    <Label htmlFor="checkin-followup">Follow up by (leave empty if none is needed)</Label>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <input
                        id="checkin-followup"
                        type="date"
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                        className="rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45]"
                      />
                      {followUpDate && (
                        <button type="button" onClick={() => setFollowUpDate("")} className="text-sm font-medium text-[var(--ff-secondary)] underline">
                          No follow-up needed
                        </button>
                      )}
                    </div>
                    {openFollowUp(localCheckins) && (
                      <p className="mt-1 text-xs text-[var(--ff-subtle)]">
                        A follow-up was already set for {dayLabel(openFollowUp(localCheckins))}. It stays unless you change the date or clear it.
                      </p>
                    )}
                  </div>
                  {checkinError && (
                    <p className="text-sm text-red-600">{checkinError}</p>
                  )}
                  <div className="flex justify-end">
                    <Button
                      onClick={handleSubmitCheckin}
                      disabled={isSubmittingCheckin || !newCheckinNotes.trim()}
                    >
                      {isSubmittingCheckin && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Save Check-in
                    </Button>
                  </div>
                </div>
              </div>

              {/* Check-in History */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
                <div className="p-4 border-b border-[#CBD2E3]">
                  <h2 className="font-semibold text-[#0F1E45]">Check-in History</h2>
                </div>
                <div className="divide-y divide-[#CBD2E3]">
                  {localCheckins.length > 0 ? (
                    localCheckins.map((checkin) => (
                      <div key={checkin.id} className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-[var(--ff-subtle)]" />
                            <span className="text-sm font-medium text-[#0F1E45]">
                              {formatDateTime(checkin.created_at)}
                            </span>
                            <span className="px-2 py-0.5 bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-xs rounded-full capitalize">
                              {checkin.checkin_type.replace("_", " ")}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[var(--ff-subtle)]">
                            {checkin.mood_rating && (
                              <span>Mood: {checkin.mood_rating}/5</span>
                            )}
                            {checkin.engagement_rating && (
                              <span>• Engagement: {checkin.engagement_rating}/5</span>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-[var(--ff-muted)]">{checkin.notes}</p>
                        {checkin.action_items && checkin.action_items.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-[#CBD2E3]">
                            <p className="text-xs text-[var(--ff-subtle)] mb-1">Action Items:</p>
                            <ul className="text-sm text-[var(--ff-muted)] list-disc list-inside">
                              {checkin.action_items.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-sm text-[var(--ff-subtle)]">
                      No check-ins recorded yet. Add one above.
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "travis" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Travis Summary */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Bot className="h-5 w-5 text-[var(--ff-accent)]" />
                  <h2 className="font-semibold text-[#0F1E45]">Travis AI Summary</h2>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-[#F5F7FC] ff-light rounded-lg">
                    <p className="text-xs text-[var(--ff-subtle)]">Last Interaction</p>
                    <p className="text-sm font-medium text-[#0F1E45]">
                      {participant.travis_last_interaction
                        ? getRelativeTime(participant.travis_last_interaction)
                        : "No interactions yet"}
                    </p>
                  </div>
                  <div className="p-3 bg-[#F5F7FC] ff-light rounded-lg">
                    <p className="text-xs text-[var(--ff-subtle)]">Total Conversations</p>
                    <p className="text-sm font-medium text-[#0F1E45]">
                      {travisConversations.length}
                    </p>
                  </div>
                </div>
                {participant.travis_conversation_summary && (
                  <div className="mt-4">
                    <p className="text-xs text-[var(--ff-subtle)] mb-2">Conversation Summary</p>
                    <p className="text-sm text-[var(--ff-muted)] bg-[#F5F7FC] ff-light p-3 rounded-lg">
                      {participant.travis_conversation_summary}
                    </p>
                  </div>
                )}
                {participant.travis_escalation_flags &&
                  participant.travis_escalation_flags.length > 0 && (
                    <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-200">
                      <p className="text-xs text-red-700 font-medium mb-2">Escalation Flags</p>
                      <div className="flex flex-wrap gap-2">
                        {participant.travis_escalation_flags.map((flag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full"
                          >
                            {flag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              {/* Conversation History */}
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
                <div className="p-4 border-b border-[#CBD2E3]">
                  <h2 className="font-semibold text-[#0F1E45]">Conversation History</h2>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                  {travisConversations.length > 0 ? (
                    <div className="p-4 space-y-4">
                      {travisConversations.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-lg p-3 ${
                              msg.role === "user"
                                ? "bg-[#FEF4E2] ff-light text-[#0F1E45]"
                                : "bg-[#F5F7FC] ff-light text-[var(--ff-muted)]"
                            }`}
                          >
                            <p className="text-sm">{msg.content}</p>
                            <p className="text-xs text-[var(--ff-subtle)] mt-1">
                              {formatDateTime(msg.created_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center">
                      <Bot className="h-12 w-12 text-[#CBD2E3] mx-auto mb-3" />
                      <p className="text-sm text-[var(--ff-subtle)]">No Travis conversations yet</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "certifications" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
            >
              <div className="p-4 border-b border-[#CBD2E3]">
                <h2 className="font-semibold text-[#0F1E45]">Certifications</h2>
              </div>
              <div className="divide-y divide-[#CBD2E3]">
                {/* Google IT Support Certificate */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Award className="h-5 w-5 text-[var(--ff-accent)]" />
                      <span className="font-medium text-[#0F1E45]">
                        Google IT Support Certificate
                      </span>
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${
                        participant.google_it_cert_status === "passed"
                          ? "bg-green-100 text-green-700"
                          : participant.google_it_cert_status === "in_progress"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {participant.google_it_cert_status?.replace("_", " ") || "Not Started"}
                    </span>
                  </div>
                  {participant.google_it_cert_date && (
                    <p className="text-sm text-[var(--ff-subtle)] mt-2">
                      Certified: {dayLabel(participant.google_it_cert_date)}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "documents" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
            >
              <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
                <h2 className="font-semibold text-[#0F1E45]">Documents</h2>
              </div>
              <div className="divide-y divide-[#CBD2E3]">
                {documents.length > 0 ? (
                  documents.map((doc) => (
                    <div key={doc.id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                          <FileText className="h-4 w-4 text-[var(--ff-accent)]" />
                        </div>
                        <div>
                          <p className="font-medium text-sm text-[#0F1E45]">{doc.title}</p>
                          <p className="text-xs text-[var(--ff-subtle)]">
                            {doc.document_type} • {formatDate(doc.created_at)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-sm text-[var(--ff-subtle)]">
                    No documents uploaded yet
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "activity" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
            >
              <div className="p-4 border-b border-[#CBD2E3]">
                <h2 className="font-semibold text-[#0F1E45]">Activity Timeline</h2>
              </div>
              <div className="divide-y divide-[#CBD2E3]">
                {activities.length > 0 ? (
                  activities.map((activity) => {
                    const style = getActivityStyle(activity.activity_type);
                    const Icon = style.icon;
                    return (
                      <div key={activity.id} className="p-4 flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${style.bg} ${style.text}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm text-[#0F1E45]">{activity.description}</p>
                          <p className="text-xs text-[var(--ff-subtle)] mt-1">
                            {formatDateTime(activity.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-sm text-[var(--ff-subtle)]">
                    No activity recorded yet
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Case Worker */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
          >
            <h3 className="font-semibold text-[#0F1E45] mb-3">Case Worker</h3>
            {caseWorker ? (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F2A93B] flex items-center justify-center text-[#0F1E45] font-semibold">
                  {caseWorker.full_name
                    ?.split(" ")
                    .map((n) => n[0])
                    .join("") || "?"}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#0F1E45]">{caseWorker.full_name}</p>
                  <p className="text-xs text-[var(--ff-subtle)]">
                    {participant.assigned_case_worker ? "This case was given to them" : "Their cohort's case manager"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--ff-subtle)]">No case worker assigned</p>
            )}
            {caseManagers.length > 0 && (
              <div className="mt-4 border-t border-[#CBD2E3] pt-3">
                <label className="block text-xs font-medium text-[var(--ff-muted)]" htmlFor="move-case">
                  Move this case to
                </label>
                <div className="mt-1 flex gap-2">
                  <select
                    id="move-case"
                    value={moveTo}
                    onChange={(e) => setMoveTo(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-[#CBD2E3] bg-white px-2 py-1.5 text-sm text-[#0F1E45]"
                  >
                    <option value="">Pick a person</option>
                    {caseManagers
                      .filter((m) => m.id !== caseWorker?.id)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    {participant.assigned_case_worker && <option value="cohort">The cohort&apos;s own case manager</option>}
                  </select>
                  <Button size="sm" variant="outline" disabled={!moveTo || moving} onClick={handleMoveCase}>
                    {moving ? "Moving..." : "Move"}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>

          {/* Quick Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
          >
            <h3 className="font-semibold text-[#0F1E45] mb-3">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--ff-subtle)]">Progress</span>
                <span className="text-sm font-semibold text-[var(--ff-secondary)]">
                  {progress.percent === null ? "–" : `${progress.percent}%`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--ff-subtle)]">Where they are</span>
                <span className="text-sm font-semibold text-[#0F1E45]">{progress.label}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--ff-subtle)]">Check-ins</span>
                <span className="text-sm font-semibold text-[#0F1E45]">{localCheckins.length}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--ff-subtle)]">Travis Interactions</span>
                <span className="text-sm font-semibold text-[#0F1E45]">
                  {travisConversations.length}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
