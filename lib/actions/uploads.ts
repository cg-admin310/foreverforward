"use server";

import { getStaffFor } from "@/lib/auth";
import { uploadFromBase64, deleteFile, type BucketName } from "@/lib/supabase/storage";

/** Each bucket belongs to one staff area; only that area's roles can remove a file from it. */
const BUCKET_AREA: Record<BucketName, string> = {
  "event-images": "/events-admin",
  "client-assets": "/clients",
  documents: "/documents",
  "participant-files": "/program-management",
};

// ============================================================================
// UPLOAD EVENT IMAGE
// ============================================================================

export async function uploadEventImage(
  base64Data: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  await getStaffFor("/events-admin");
  try {
    const result = await uploadFromBase64(
      "event-images",
      base64Data,
      "events" // folder
    );

    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true, url: result.url };
  } catch (error) {
    console.error("Error uploading event image:", error);
    return { success: false, error: "Failed to upload image" };
  }
}

// ============================================================================
// UPLOAD CLIENT LOGO
// ============================================================================

export async function uploadClientLogo(
  base64Data: string,
  clientId: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  await getStaffFor("/clients");
  try {
    const result = await uploadFromBase64(
      "client-assets",
      base64Data,
      `logos/${clientId}`
    );

    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true, url: result.url };
  } catch (error) {
    console.error("Error uploading client logo:", error);
    return { success: false, error: "Failed to upload logo" };
  }
}

// ============================================================================
// UPLOAD DOCUMENT
// ============================================================================

export async function uploadDocument(
  base64Data: string,
  folder: string // e.g., "proposals", "contracts", "certificates"
): Promise<{ success: boolean; url?: string; path?: string; error?: string }> {
  await getStaffFor("/documents");
  try {
    const result = await uploadFromBase64(
      "documents",
      base64Data,
      folder
    );

    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true, url: result.url, path: result.path };
  } catch (error) {
    console.error("Error uploading document:", error);
    return { success: false, error: "Failed to upload document" };
  }
}

// ============================================================================
// DELETE FILE
// ============================================================================

export async function deleteUploadedFile(
  bucket: BucketName,
  path: string
): Promise<{ success: boolean; error?: string }> {
  await getStaffFor(BUCKET_AREA[bucket] ?? "/documents");
  try {
    const result = await deleteFile(bucket, path);
    return result;
  } catch (error) {
    console.error("Error deleting file:", error);
    return { success: false, error: "Failed to delete file" };
  }
}
