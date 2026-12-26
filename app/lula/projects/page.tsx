import { Projects } from "@/components/lula/projects";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/projects");

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="lula-shout text-5xl sm:text-7xl">Make it real.</h1>
      <p className="mt-4 max-w-xl text-lg text-[var(--soft)]">Off the screen, with stuff you already have. Nobody checks your work here. You know if you did it.</p>
      <div className="mt-10">
        <Projects />
      </div>
    </div>
  );
}
