import { StudioTabs } from "@/components/lula/teach/tabs";
import { isTeacher } from "@/lib/lula/server";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  // Educators get these as their main menu, in the header. Anyone else still needs a way around.
  const inHeader = await isTeacher();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      {!inHeader && <StudioTabs />}
      {children}
    </div>
  );
}
