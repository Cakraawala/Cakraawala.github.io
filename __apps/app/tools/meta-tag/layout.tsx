import { toolMetadata } from "@/data/tools";

export const metadata = toolMetadata("meta-tag");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
