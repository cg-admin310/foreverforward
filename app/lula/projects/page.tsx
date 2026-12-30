import { Projects } from "@/components/lula/projects";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/projects");

export default function ProjectsPage() {
  return (
    <>
      <LulaTop title="Make it real">Get off the screen and use your hands. Nobody checks your work. You&apos;ll know if you did it.</LulaTop>
      <Projects />
    </>
  );
}
