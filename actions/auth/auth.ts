'use server'

import { createClient } from "@/lib/supabase-server"
import { redirect } from "next/navigation"
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase-admin";

// Validación de datos

function isValidEmail(email: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidPassword(password: string) {
    return (
        password.length >= 10 &&
        password.length <= 72 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[^A-Za-z0-9]/.test(password)
    )
}

// Registro de users

export async function registerUser(formData: FormData) {
    const supabase = await createClient()

    const fullName = String(
        formData.get('full_name') ?? ''
    ).trim()

    const email = String(
        formData.get('email') ?? ''
    ).trim().toLowerCase()

    const password = String(
        formData.get('password') ?? ''
    )

    if (
        !fullName ||
        fullName.length > 100 ||
        !isValidEmail(email) ||
        email.length > 254 ||
        !isValidPassword(password)
    ) {
        redirect('/?auth=invalid-data')
    }

    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName,
            },
            emailRedirectTo: 'http://localhost:3000/auth/callback',
        },
    })

    if (error) {
        console.error('Error de registro', error.message)
        redirect('/?auth=register-error')
    }
    console.log('REGISTRO CORRECTO: esperando confirmación de email')
    redirect('/confirmar-email')
}

// Inicio de sesión

export async function loginUser(formData: FormData) {
    const supabase = await createClient()

    const email = String(
        formData.get('email') ?? ''
    ).trim().toLowerCase()

    const password = String(
        formData.get('password') ?? ''
    )

    if (
        !email ||
        email.length > 254 ||
        !isValidEmail(email) ||
        !password ||
        password.length > 72
    ) {
        redirect('/?auth=invalid-data')
    }

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        console.error('Error de inicio de sesión:', error.message)
        redirect('/?auth=login-error')
    }

    redirect('/')
}

// Cierre de sesión

export async function logoutUser() {
    const supabase = await createClient()

    const { error } = await supabase.auth.signOut()

    if (error) {
        console.error('Error al cerrar sesión:', error.message)
        redirect('/?auth=logout-error')
    }

    redirect('/')
}

export async function forgotPassword(formData: FormData) {
    const supabase = await createClient();

    const email = String(formData.get("email") ?? "")
        .trim()
        .toLowerCase();

    if (!email || email.length > 254 || !isValidEmail(email)) {
        redirect("/recuperar-password?error=email");
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/reset-password`,
    });

    if (error) {
        console.error("Error solicitando recuperación:", error.message);
    }

    redirect("/recuperar-password?sent=true");
}

export async function deleteAccount(formData: FormData) {
    const { requireUser } = await import("@/lib/auth");

    const user = await requireUser();

    const email = String(user.email ?? "").trim();
    const password = String(formData.get("password") ?? "");

    if (!email || !password || password.length > 72) {
        redirect("/mi-cuenta?error=delete-invalid");
    }

    // 1. Comprobar que el usuario es exclusivamente customer.
    const { data: roleData, error: roleError } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();

    if (roleError || roleData?.role !== "customer") {
        redirect("/mi-cuenta?error=delete-forbidden");
    }

    // 2. Verificar la contraseña sin modificar la sesión actual.
    const supabaseAuth = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false,
            },
        }
    );

    const { error: passwordError } =
        await supabaseAuth.auth.signInWithPassword({
            email,
            password,
        });

    if (passwordError) {
        redirect("/mi-cuenta?error=delete-password");
    }

    // 3. Obtener los datos originales del cliente.
    const { data: customer, error: lookupError } = await supabaseAdmin
        .from("customers")
        .select("id, full_name, email, phone")
        .eq("profile_id", user.id)
        .maybeSingle();

    if (lookupError) {
        console.error("Error buscando cliente:", lookupError);
        redirect("/mi-cuenta?error=delete-customer");
    }

    // 4. Anonimizar los datos personales.
    if (customer) {
        const { error: anonymizeError } = await supabaseAdmin
            .from("customers")
            .update({
                full_name: "Cliente eliminado",
                email: null,
                phone: null,
                updated_at: new Date().toISOString(),
            })
            .eq("id", customer.id);

        if (anonymizeError) {
            console.error("Error anonimizado cliente:", anonymizeError);
            redirect("/mi-cuenta?error=delete-customer");
        }
    }

    // 5. Eliminar el usuario de Supabase Auth.
    const { error: deleteError } =
        await supabaseAdmin.auth.admin.deleteUser(user.id);

    // 6. Si falla, intentar restaurar los datos originales.
    if (deleteError) {
        console.error("Error eliminando cuenta:", deleteError);

        if (customer) {
            const { error: restoreError } = await supabaseAdmin
                .from("customers")
                .update({
                    full_name: customer.full_name,
                    email: customer.email,
                    phone: customer.phone,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", customer.id);

            if (restoreError) {
                console.error(
                    "ERROR CRÍTICO: No se pudieron restaurar los datos:",
                    restoreError
                );
            }
        }

        redirect("/mi-cuenta?error=delete-account");
    }

    // 7. Cerrar la sesión y volver al inicio.
    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });

    redirect("/?accountDeleted=1");
}