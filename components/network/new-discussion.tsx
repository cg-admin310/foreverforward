"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { orgPath } from "@/lib/network/constants";
import { Composer } from "@/components/network/wall";
import { Button } from "@/components/network/ui";

export function NewDiscussion({
  orgId,
  orgName,
  slug,
  me,
}: {
  orgId: string;
  orgName: string;
  slug: string;
  me: { id: string; name: string; canTeach: boolean };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" aria-hidden />
        Start a discussion
      </Button>
    );
  }
  return (
    <Composer
      orgId={orgId}
      orgName={orgName}
      me={me}
      kind="discussion"
      onPosted={(id) => router.push(orgPath(slug, `discussions/${id}`))}
    />
  );
}
