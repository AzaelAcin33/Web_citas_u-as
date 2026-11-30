"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

export default function ResetPasswordPage() {
    const [ready, setReady] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    useEffect(() => {
        async function verifyRecovery() {

            const supabase = createClient();

            const url = new URL(window.location.href);
            const code = url.searchParams.get("code");
            console.log("¿HAY CÓDIGO PKCE?:", Boolean(code));

            if (!code) {
                setError("El enlace no es válido o ha caducado.");
                setLoading(false);
                return;
            }

            const { error } = await supabase.auth.exchangeCodeForSession(code);
            console.log(
                "RESULTADO DEL INTERCAMBIO:",
                error ? error.message : "Correcto"
            );

            if (error) {
                console.error("ERROR RECUPERANDO CONTRASEÑA:", error.message);
                setError("No se ha podido verificar el enlace. Solicita uno nuevo.");
                setLoading(false);
                return;
            }

            window.history.replaceState({}, "", window.location.pathname);

            setReady(true);
            setLoading(false);
        }

        verifyRecovery();
    }, []);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setError("");

        if (password.length < 10 || password.length > 72) {
            setError("La contraseña debe tener entre 10 y 72 caracteres.");
            return;
        }

        if (
            !/[A-Z]/.test(password) ||
            !/[a-z]/.test(password) ||
            !/[0-9]/.test(password) ||
            !/[^A-Za-z0-9]/.test(password)
        ) {
            setError("Incluye mayúsculas, minúsculas, números y caracteres especiales.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Las contraseñas no coinciden.");
            return;
        }

        const supabase = createClient();

        const { error } = await supabase.auth.updateUser({
            password,
        });

        if (error) {
            setError("No se pudo actualizar la contraseña. Inténtalo de nuevo.");
            return;
        }

        setSuccess(true);
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#f7f4ee] px-6 py-16">
            <div className="w-full max-w-md rounded-2xl border border-[#e5ded1] bg-white p-8 shadow-sm">

                <h1 className="mb-3 text-center text-3xl font-serif text-[#292824]">
                    Nueva contraseña
                </h1>

                {loading ? (
                    <p className="py-8 text-center text-gray-500">
                        Verificando el enlace...
                    </p>
                ) : success ? (
                    <div className="text-center">
                        <p className="rounded-xl bg-green-50 p-5 text-sm text-green-800">
                            Tu contraseña se ha actualizado correctamente.
                        </p>

                        <Link
                            href="/login"
                            className="mt-6 inline-block rounded-xl bg-[#292824] px-8 py-3 text-white"
                        >
                            Ir al inicio de sesión
                        </Link>
                    </div>
                ) : ready ? (
                    <form onSubmit={handleSubmit} className="space-y-5">

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Nueva contraseña
                            </label>

                            <input
                                type="password"
                                required
                                minLength={10}
                                maxLength={72}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-xl border border-[#e5ded1] px-4 py-3 outline-none focus:border-[#b6aea1]"
                                placeholder="Nueva contraseña"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Confirmar contraseña
                            </label>

                            <input
                                type="password"
                                required
                                minLength={10}
                                maxLength={72}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="w-full rounded-xl border border-[#e5ded1] px-4 py-3 outline-none focus:border-[#b6aea1]"
                                placeholder="Repite la contraseña"
                            />
                        </div>

                        {error && (
                            <p className="text-sm text-red-600">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="w-full rounded-xl bg-[#292824] px-6 py-3 font-medium text-white transition hover:bg-[#45433e]"
                        >
                            Guardar nueva contraseña
                        </button>

                    </form>
                ) : (
                    <div className="text-center">
                        <p className="text-sm text-red-600">{error}</p>

                        <Link
                            href="/recuperar-password"
                            className="mt-6 inline-block text-sm underline"
                        >
                            Solicitar otro enlace
                        </Link>
                    </div>
                )}

            </div>
        </main>
    );
}