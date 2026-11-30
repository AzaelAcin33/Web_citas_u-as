"use server";

import { createClient } from "@/lib/supabase-server";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function updateProfile(formData: FormData) {
    const user = await requireUser();
    const supabase = await createClient();
    const fullName = String(formData.get("full_name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();

    if (!fullName || fullName.length > 100) {
        redirect("/mi-cuebta?error=invalid-name");
    }

    if (!phone || phone.length > 20 || !/^[+0-9\s()-]+$/.test(phone)) {
        redirect("/mi-cuenta?error=invalid-phone");
    }

    const { error: profileError } = await supabase.from("profiles").update({
        full_name: fullName,
        phone: phone,
        updated_at: new Date().toISOString(),
    }).eq("id", user.id);

    if (profileError) {
        console.error("Error actualizando perfil:", profileError.message);
        redirect("/mi-cuenta?error=profile-update");
    }

    const { error: customerError } = await supabase
        .from("customers")
        .update({
            full_name: fullName,
            phone: phone,
            updated_at: new Date().toISOString(),
        })
        .eq("profile_id", user.id);

    if (customerError) {
        console.error("Error actualizando cliente:", customerError.message);
        redirect("/mi-cuenta?error=customer-update");
    }

    const { error: authError } = await supabase.auth.updateUser({
        data: {
            full_name: fullName,
        },
    });

    if (authError) {
        console.error("Error actualizando nombre de usuario:", authError.message);
        redirect("/mi-cuenta?error=auth-update");
    }
    revalidatePath("/", "layout");

    redirect("/mi-cuenta?success=profile-updated");
}