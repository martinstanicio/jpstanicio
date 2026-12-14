import { requireAuth } from "@workspace/auth/guard"
import { redirect } from "next/navigation"

export default async function AdminIndexPage() {
  await requireAuth("/admin/negocio")
  redirect("/admin/negocio")
}
