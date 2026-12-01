import type { AdminClient } from "@/lib/supabase/admin";

// Server-only helper (not a server action: it must never be callable from the browser).

/**
 * Finds the member for an email, or creates the login + member row.
 * Returns `created: false` when the person already had an account (their
 * password is left alone).
 */
export async function findOrCreateMemberAccount(
  db: AdminClient,
  input: { email: string; fullName?: string; password?: string; inviteRedirect?: string }
): Promise<{ memberId?: string; created?: boolean; invited?: boolean; inviteLink?: string; error?: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address." };

  const { data: existing } = await db.from("members").select("id").eq("email", email).maybeSingle();
  if (existing) return { memberId: existing.id, created: false };

  // Staff already have a login but may not have a member row yet.
  const { data: staff } = await db
    .from("users")
    .select("id, full_name")
    .eq("email", email)
    .maybeSingle();
  if (staff) {
    const { error } = await db
      .from("members")
      .insert({ id: staff.id, email, full_name: staff.full_name ?? input.fullName ?? null, kind: "other" });
    if (error) return { error: error.message };
    return { memberId: staff.id, created: false };
  }

  // No password: email them an invite with a link to set their own. If the
  // email can't go out (Supabase's built-in sender allows only a few an hour),
  // create the login anyway and hand back a one-time link the admin can send.
  if (!input.password && input.inviteRedirect) {
    const userData = { full_name: input.fullName ?? "", is_member: true };
    let userId: string | undefined;
    let inviteLink: string | undefined;
    const { data: invited, error: inviteError } = await db.auth.admin.inviteUserByEmail(email, {
      redirectTo: input.inviteRedirect,
      data: userData,
    });
    if (invited?.user && !inviteError) {
      userId = invited.user.id;
    } else if (/already|registered|exists/i.test(inviteError?.message ?? "")) {
      return { error: "That email already has a login. Ask them to sign in and join from your sign-up link." };
    } else {
      const { data: link, error: linkError } = await db.auth.admin.generateLink({
        type: "invite",
        email,
        options: { redirectTo: input.inviteRedirect, data: userData },
      });
      if (linkError || !link.user) return { error: "Could not create the invite. Try again in a minute." };
      userId = link.user.id;
      inviteLink = `${input.inviteRedirect}?token_hash=${encodeURIComponent(link.properties.hashed_token)}&type=invite`;
    }
    const { error: memberError } = await db.from("members").insert({
      id: userId,
      email,
      full_name: input.fullName || null,
      kind: "other",
    });
    if (memberError) {
      await db.auth.admin.deleteUser(userId);
      return { error: memberError.message };
    }
    return { memberId: userId, created: true, invited: !inviteLink, inviteLink };
  }

  if (!input.password || input.password.length < 8) {
    return { error: "Choose a password of at least 8 characters." };
  }
  const { data: created, error } = await db.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.fullName ?? "", is_member: true },
  });
  if (error || !created.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    return {
      error: taken
        ? "That email already has a login. Sign in instead."
        : error?.message ?? "Could not create the account.",
    };
  }
  const { error: memberError } = await db.from("members").insert({
    id: created.user.id,
    email,
    full_name: input.fullName || null,
    kind: "other",
  });
  if (memberError) {
    await db.auth.admin.deleteUser(created.user.id);
    return { error: memberError.message };
  }
  return { memberId: created.user.id, created: true };
}
