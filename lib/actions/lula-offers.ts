"use server";

// A company or an organization offers products for the Reward Center. Nothing
// moves until staff say yes.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { offerReceived } from "@/lib/email/lula";
import { alertStaff, deliver } from "@/lib/email/notify";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { CONDITIONS, KINDS, MAX_OFFER_ITEMS, OFFER_HOW, type Kind, type OfferHow } from "@/lib/lula/rewards";
import { SAMPLE } from "@/lib/lula/sample/mode";
import { sampleOffer } from "@/lib/lula/sample/store";
import { createAdminClient } from "@/lib/supabase/admin";

const text = (max: number) => z.string().trim().max(max);
const keys = <T extends string>(o: Record<T, string>) => Object.keys(o) as [T, ...T[]];
const Offer = z.object({
  org: text(120).min(2, "Add your organization's name."),
  contact: text(120).min(2, "Add your name."),
  email: z.email("Add an email we can reach you at.").max(200),
  phone: text(40),
  website: text(200),
  how: z.enum(keys<OfferHow>(OFFER_HOW)),
  ready: text(80),
  note: text(1000),
  show_name: z.boolean(),
  items: z
    .array(
      z.object({
        title: text(80).min(2, "Say what each product is."),
        kind: z.enum(keys<Kind>(KINDS)),
        qty: z.number({ error: "Say how many of each." }).int().min(1, "Say how many of each.").max(100_000),
        sizes: text(200),
        condition: z.enum(keys<keyof typeof CONDITIONS>(CONDITIONS)),
        value_cents: z.number().int().min(0).max(100_000_00),
      })
    )
    .min(1, "Add at least one product.")
    .max(MAX_OFFER_ITEMS),
  agree: z.literal(true, "Check the box to say these are yours to give and safe for kids."),
  /** Hidden from people. Anything here means a bot. */
  company_fax: z.string(),
});

export async function offerProducts(input: unknown): Promise<{ success: true } | { success: false; error: string }> {
  const r = Offer.safeParse(input);
  if (!r.success) return { success: false, error: r.error.issues[0]?.message ?? "Check the form and try again." };
  const { items, agree: _agree, company_fax, ...o } = r.data;
  if (company_fax) return { success: true };
  if (!(await underLimit("offers", 5))) return { success: false, error: SLOW_DOWN };
  if (SAMPLE) {
    sampleOffer({ ...o, items });
    revalidatePath("/lula", "layout");
    return { success: true };
  }
  const db = createAdminClient();
  const { data: made } = await db.from("lula_offers").insert(o).select("id, number").maybeSingle();
  const { error } = made ? await db.from("lula_offer_items").insert(items.map((i) => ({ ...i, offer_id: made.id }))) : { error: true };
  const lines = items.map((i) => `${i.qty} x ${i.title} (${CONDITIONS[i.condition].toLowerCase()}${i.sizes ? `, ${i.sizes}` : ""})`).join("\n");
  if (error) {
    // Before migration 045 there's no place for it, so it goes in with the site's other messages.
    if (made) await db.from("lula_offers").delete().eq("id", made.id);
    const [firstName, ...rest] = o.contact.split(/\s+/);
    const saved = await routeFormSubmission({ formType: "contact", formData: { firstName, lastName: rest.join(" "), email: o.email, phone: o.phone || undefined, topic: "LULA", subject: `Offering products from ${o.org}`, message: [lines, OFFER_HOW[o.how], o.ready, o.note].filter(Boolean).join("\n") } });
    if (!saved.success) return { success: false, error: "That didn't go through. Try again, or email hello@4everforward.net." };
  }
  after(() =>
    Promise.all([
      deliver(o.email, offerReceived({ contact: o.contact, org: o.org, items }), { tag: "lula-offer" }),
      alertStaff({ tag: "lula-offer", subject: `Products offered: ${o.org}`, heading: "Somebody wants to stock the Reward Center.", summary: `${o.org} is offering products for kids to earn.`, rows: [["Organization", o.org], ["Contact", o.contact], ["Email", o.email], ["Phone", o.phone], ["Getting it here", OFFER_HOW[o.how]], ["Ready", o.ready]], message: [lines, o.note].filter(Boolean).join("\n\n"), replyTo: o.email, adminPath: "/learning-network/lula/rewards#gifts", adminLabel: "Answer the offer", todo: "Say yes or no. We told them not to send anything until you do." }),
    ])
  );
  return { success: true };
}
