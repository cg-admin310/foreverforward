import { Projects } from "@/components/lula/projects";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/projects");

export default function ProjectsPage() {
  return (
    <>
      <LulaTop title="Make it real" color="#19C3A6">
        Off the screen, with stuff you already have. Nobody checks your work here. You know if you did it.
      </LulaTop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div>
        <Projects />
      </div>
      </div>
    </>
  );
}
