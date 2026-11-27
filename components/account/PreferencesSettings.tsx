"use client";

import { usePreferences } from "@/components/providers/PreferencesProvider";

export default function PreferencesSettings() {
    const { preferences, updatePreferences, resetPreferences } =
        usePreferences();

    return (
        <section className="mt-6 rounded-2xl border border-[#e5ded1] bg-white p-8 shadow-sm">
            <div className="mb-6">
                <h2 className="text-2xl font-serif text-[#292824]">
                    Personalización
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Adapta tu espacio personal a tus preferencias.
                </p>
            </div>

            <div className="space-y-7">

                {/* MODO DE VISUALIZACIÓN */}
                <div>
                    <h3 className="mb-3 font-semibold text-[#292824]">
                        Apariencia
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => updatePreferences({ mode: "light" })}
                            className={`rounded-xl border p-4 transition ${preferences.mode === "light"
                                    ? "border-[#b99b78] bg-[#f7f4ee]"
                                    : "border-gray-200"
                                }`}
                        >
                            Claro
                        </button>

                        <button
                            type="button"
                            onClick={() => updatePreferences({ mode: "dark" })}
                            className={`rounded-xl border p-4 transition ${preferences.mode === "dark"
                                    ? "border-[#b99b78] bg-[#f7f4ee]"
                                    : "border-gray-200"
                                }`}
                        >
                            Oscuro
                        </button>
                    </div>
                </div>

                {/* COLORES */}
                <div>
                    <h3 className="mb-3 font-semibold text-[#292824]">
                        Color de la web
                    </h3>

                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { id: "nude", label: "Nude", color: "#E3DAC9" },
                            { id: "rose", label: "Rose", color: "#DFA3B2" },
                            { id: "champagne", label: "Champagne", color: "#D2BD91" },
                        ].map((theme) => (
                            <button
                                key={theme.id}
                                type="button"
                                onClick={() =>
                                    updatePreferences({
                                        theme: theme.id as "nude" | "rose" | "champagne",
                                    })
                                }
                                className={`rounded-xl border p-3 transition ${preferences.theme === theme.id
                                        ? "border-[#8d765a] bg-[#f7f4ee]"
                                        : "border-gray-200"
                                    }`}
                            >
                                <span
                                    className="mx-auto mb-2 block h-8 w-8 rounded-full"
                                    style={{ backgroundColor: theme.color }}
                                />
                                <span className="text-sm">{theme.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* TAMAÑO DE LETRA */}
                <div>
                    <h3 className="mb-3 font-semibold text-[#292824]">
                        Tamaño del texto
                    </h3>

                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { id: "small", label: "Pequeño" },
                            { id: "normal", label: "Normal" },
                            { id: "large", label: "Grande" },
                        ].map((size) => (
                            <button
                                key={size.id}
                                type="button"
                                onClick={() =>
                                    updatePreferences({
                                        fontSize: size.id as "small" | "normal" | "large",
                                    })
                                }
                                className={`rounded-xl border p-3 text-sm transition ${preferences.fontSize === size.id
                                        ? "border-[#b99b78] bg-[#f7f4ee]"
                                        : "border-gray-200"
                                    }`}
                            >
                                {size.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* ANIMACIONES */}
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h3 className="font-semibold text-[#292824]">
                            Animaciones
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            Reduce los movimientos de la web.
                        </p>
                    </div>

                    <button
                        type="button"
                        role="switch"
                        aria-checked={preferences.reducedMotion}
                        onClick={() =>
                            updatePreferences({
                                reducedMotion: !preferences.reducedMotion,
                            })
                        }
                        className={`rounded-full px-4 py-2 text-sm transition ${preferences.reducedMotion
                                ? "bg-[#292824] text-white"
                                : "bg-[#eee8dc] text-[#292824]"
                            }`}
                    >
                        {preferences.reducedMotion ? "Reducidas" : "Activadas"}
                    </button>
                </div>

            </div>

            <button
                type="button"
                onClick={resetPreferences}
                className="mt-8 text-sm text-gray-500 underline transition hover:text-[#292824]"
            >
                Restaurar preferencias originales
            </button>

            <p className="mt-3 text-xs text-gray-400">
                Tus preferencias se guardan automáticamente en este navegador.
            </p>
        </section>
    );
}