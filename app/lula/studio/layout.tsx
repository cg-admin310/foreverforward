import { StudioTabs } from "@/components/lula/teach/tabs";

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <StudioTabs />
      {children}
    </div>
  );
}
