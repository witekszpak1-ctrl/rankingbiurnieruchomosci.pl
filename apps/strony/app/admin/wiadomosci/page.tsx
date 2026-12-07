import { redirect } from "next/navigation";

/** Dawna lista wiadomości: teraz "Pytania klientów" ze statusem obsługi. */
export default function AdminWiadomosci() {
  redirect("/admin/pytania");
}
