"use server";

import { getStaffFor } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { AskError, askClaude } from "@/lib/ai/ask";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getDocumentGeneratorSystemPrompt,
  getProposalGenerationPrompt,
  getContractGenerationPrompt,
  type ProposalInput,
  type ContractInput,
} from "@/lib/ai/prompts/document-generator";
import { analyzeClientWebsite } from "./website-scraper";
import {
  generateDocumentPdf,
  generateCertificatePdf,
  type DocumentTemplateType,
} from "@/lib/pdf/document-generator";
import type { MspClient } from "@/types/database";

// ============================================================================
// TYPES
// ============================================================================

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface Document {
  id: string;
  client_id: string;
  document_type: "proposal" | "contract" | "invoice" | "certificate" | "report";
  title: string;
  content: string;
  status: "draft" | "sent" | "signed" | "rejected";
  created_at: string;
  updated_at: string;
  sent_at?: string;
  signed_at?: string;
}

// ============================================================================
// GENERATE PROPOSAL
// ============================================================================

export async function generateProposal(
  clientId: string,
  options?: {
    customServices?: string[];
    customPricing?: string;
    additionalContext?: string;
    includeWebsiteAnalysis?: boolean;
  }
): Promise<ActionResult<{ content: string; documentId?: string }>> {
  const staff = await getStaffFor("/documents");
  try {
    const adminClient = createAdminClient();

    // Get client data
    const { data: client, error: clientError } = await adminClient
      .from("msp_clients")
      .select("*")
      .eq("id", clientId)
      .single();

    if (clientError || !client) {
      return { success: false, error: "Client not found" };
    }

    // Optionally analyze website first
    let websiteAnalysis;
    if (options?.includeWebsiteAnalysis && client.website) {
      const analysisResult = await analyzeClientWebsite(clientId);
      if (analysisResult.success && analysisResult.data) {
        websiteAnalysis = analysisResult.data;
      }
    }

    // Generate proposal with Claude
    const proposalInput: ProposalInput = {
      client: client as MspClient,
      websiteAnalysis,
      customServices: options?.customServices,
      customPricing: options?.customPricing,
      additionalContext: options?.additionalContext,
    };

    const { text: proposalContent } = await askClaude({
      system: getDocumentGeneratorSystemPrompt(),
      prompt: getProposalGenerationPrompt(proposalInput),
    });

    // Save document to database
    const { data: document, error: docError } = await adminClient
      .from("documents")
      .insert({
        client_id: clientId,
        document_type: "proposal",
        title: `IT Services Proposal - ${client.organization_name}`,
        content: proposalContent,
        status: "draft",
        ai_generated: true,
        created_by: staff.id,
      })
      .select()
      .single();

    if (docError) {
      console.error("Error saving document:", docError);
      // Return content even if save fails
      return {
        success: true,
        data: { content: proposalContent },
      };
    }

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "proposal_generated",
      description: `Proposal generated for ${client.organization_name}`,
      client_id: clientId,
      metadata: { document_id: document.id },
      performed_by: null,
    });

    revalidatePath(`/clients/${clientId}`);
    revalidatePath("/documents");

    return {
      success: true,
      data: { content: proposalContent, documentId: document.id },
    };
  } catch (error) {
    console.error("Error generating proposal:", error);
    return { success: false, error: error instanceof AskError ? error.message : "Failed to generate proposal" };
  }
}

// ============================================================================
// GENERATE CONTRACT
// ============================================================================

export async function generateContract(
  clientId: string,
  contractDetails: {
    servicePackage: string;
    monthlyValue: number;
    contractTermMonths: number;
    startDate: string;
    services: string[];
    additionalTerms?: string;
  }
): Promise<ActionResult<{ content: string; documentId?: string }>> {
  const staff = await getStaffFor("/documents");
  try {
    const adminClient = createAdminClient();

    // Get client data
    const { data: client, error: clientError } = await adminClient
      .from("msp_clients")
      .select("*")
      .eq("id", clientId)
      .single();

    if (clientError || !client) {
      return { success: false, error: "Client not found" };
    }

    // Generate contract with Claude
    const contractInput: ContractInput = {
      client: client as MspClient,
      ...contractDetails,
    };

    const { text: contractContent } = await askClaude({
      system: getDocumentGeneratorSystemPrompt(),
      prompt: getContractGenerationPrompt(contractInput),
    });

    // Save document to database
    const { data: document, error: docError } = await adminClient
      .from("documents")
      .insert({
        client_id: clientId,
        document_type: "contract",
        title: `IT Services Agreement - ${client.organization_name}`,
        content: contractContent,
        status: "draft",
        ai_generated: true,
        created_by: staff.id,
      })
      .select()
      .single();

    if (docError) {
      console.error("Error saving document:", docError);
      return {
        success: true,
        data: { content: contractContent },
      };
    }

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "contract_generated",
      description: `Contract generated for ${client.organization_name}`,
      client_id: clientId,
      metadata: { document_id: document.id },
      performed_by: null,
    });

    revalidatePath(`/clients/${clientId}`);
    revalidatePath("/documents");

    return {
      success: true,
      data: { content: contractContent, documentId: document.id },
    };
  } catch (error) {
    console.error("Error generating contract:", error);
    return { success: false, error: error instanceof AskError ? error.message : "Failed to generate contract" };
  }
}

// ============================================================================
// GET CLIENT DOCUMENTS
// ============================================================================

export async function getClientDocuments(
  clientId: string
): Promise<ActionResult<Document[]>> {
  await getStaffFor("/documents");
  try {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("client_id", clientId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching documents:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data as Document[] };
  } catch (error) {
    console.error("Error in getClientDocuments:", error);
    return { success: false, error: "Failed to fetch documents" };
  }
}

// ============================================================================
// GET DOCUMENT
// ============================================================================

export async function getDocument(
  documentId: string
): Promise<ActionResult<Document>> {
  await getStaffFor("/documents");
  try {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("documents")
      .select("*")
      .eq("id", documentId)
      .single();

    if (error) {
      console.error("Error fetching document:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data as Document };
  } catch (error) {
    console.error("Error in getDocument:", error);
    return { success: false, error: "Failed to fetch document" };
  }
}

// ============================================================================
// UPDATE DOCUMENT
// ============================================================================

export async function updateDocument(
  documentId: string,
  updates: {
    content?: string;
    status?: Document["status"];
    title?: string;
  }
): Promise<ActionResult<Document>> {
  await getStaffFor("/documents");
  try {
    const supabase = await createServerSupabaseClient();

    const updateData: Record<string, unknown> = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (updates.status === "sent") {
      updateData.sent_at = new Date().toISOString();
    } else if (updates.status === "signed") {
      updateData.signed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from("documents")
      .update(updateData)
      .eq("id", documentId)
      .select()
      .maybeSingle();

    if (error) {
      console.error("Error updating document:", error);
      return { success: false, error: "The document didn't save. Try again." };
    }
    if (!data) return { success: false, error: "The document didn't save. It may be gone, or your role can't change it." };

    revalidatePath(`/clients/${data.client_id}`);
    return { success: true, data: data as Document };
  } catch (error) {
    console.error("Error in updateDocument:", error);
    return { success: false, error: "Failed to update document" };
  }
}

// ============================================================================
// DELETE DOCUMENT
// ============================================================================

export async function deleteDocument(
  documentId: string
): Promise<ActionResult> {
  await getStaffFor("/documents");
  try {
    const supabase = await createServerSupabaseClient();

    // Get document first for revalidation
    const { data: doc } = await supabase
      .from("documents")
      .select("client_id")
      .eq("id", documentId)
      .single();

    const { data: gone, error } = await supabase
      .from("documents")
      .delete()
      .eq("id", documentId)
      .select("id");

    if (error) {
      console.error("Error deleting document:", error);
      return { success: false, error: "The document was not deleted. Try again." };
    }
    // The database can turn a delete away without an error. Then nothing was deleted.
    if (!gone?.length) return { success: false, error: "The document was not deleted. It may already be gone, or your role can't delete it." };

    if (doc?.client_id) {
      revalidatePath(`/clients/${doc.client_id}`);
    }

    return { success: true };
  } catch (error) {
    console.error("Error in deleteDocument:", error);
    return { success: false, error: "Failed to delete document" };
  }
}

// ============================================================================
// GENERATE PDF FROM DOCUMENT
// ============================================================================

export async function generatePdfFromDocument(
  documentId: string
): Promise<ActionResult<{ buffer: string; filename: string }>> {
  await getStaffFor("/documents");
  try {
    const supabase = await createServerSupabaseClient();

    // Get document with client info
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select(`
        *,
        msp_clients (
          organization_name
        )
      `)
      .eq("id", documentId)
      .single();

    if (docError || !document) {
      return { success: false, error: "Document not found" };
    }

    const clientName = (document.msp_clients as { organization_name: string } | null)?.organization_name || "Client";
    const docType = document.document_type as DocumentTemplateType;

    // Generate PDF
    const pdfBuffer = await generateDocumentPdf(
      document.content,
      document.title,
      docType,
      clientName
    );

    // Convert to base64 for transport
    const base64 = pdfBuffer.toString("base64");
    const filename = `${document.title.replace(/[^a-zA-Z0-9]/g, "-")}.pdf`;

    return {
      success: true,
      data: {
        buffer: base64,
        filename,
      },
    };
  } catch (error) {
    console.error("Error generating PDF:", error);
    return { success: false, error: "Failed to generate PDF" };
  }
}

// ============================================================================
// GENERATE CERTIFICATE PDF
// ============================================================================

export async function generateCertificate(data: {
  participantId: string;
  programName: string;
}): Promise<ActionResult<{ buffer: string; filename: string }>> {
  await getStaffFor("/documents");
  try {
    const supabase = await createServerSupabaseClient();

    // Get participant info
    const { data: participant, error: participantError } = await supabase
      .from("participants")
      .select("*")
      .eq("id", data.participantId)
      .single();

    if (participantError || !participant) {
      return { success: false, error: "Participant not found" };
    }

    const participantName = `${participant.first_name} ${participant.last_name}`;
    const completionDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    // Generate certificate PDF
    const pdfBuffer = await generateCertificatePdf({
      participantName,
      programName: data.programName,
      completionDate,
    });

    // Convert to base64 for transport
    const base64 = pdfBuffer.toString("base64");
    const filename = `Certificate-${participantName.replace(/[^a-zA-Z0-9]/g, "-")}.pdf`;

    return {
      success: true,
      data: {
        buffer: base64,
        filename,
      },
    };
  } catch (error) {
    console.error("Error generating certificate:", error);
    return { success: false, error: "Failed to generate certificate" };
  }
}
