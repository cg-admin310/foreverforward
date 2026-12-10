"use client";

// "Add to my request" on the partner page: puts a course in the request form's
// picks at once and scrolls to the form, without reloading the page. The href
// (?course=slug#ask-to-join) still works without JavaScript.

import { ADD_COURSE_EVENT } from "@/lib/network/org-requests";

export function AddCourseLink({
  slug,
  className,
  children,
}: {
  slug: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={`?course=${slug}#ask-to-join`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(ADD_COURSE_EVENT, { detail: slug }));
        document.getElementById("ask-to-join")?.scrollIntoView({ behavior: "smooth" });
      }}
    >
      {children}
    </a>
  );
}
