import { notFound } from "next/navigation";
import Lab from "@/world/Lab";

// A bench for looking at 3D places and people while building them. Not part of the site.
export default function LabPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Lab />;
}
