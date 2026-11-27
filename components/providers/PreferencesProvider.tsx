"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

type Preferences = {
    mode: "light" | "dark";
    theme: "nude" | "rose" | "champagne";
    fontSize: "small" | "normal" | "large";
    reducedMotion: boolean;
};

type PreferencesContextType = {
    preferences: Preferences;
    updatePreferences: (change: Partial<Preferences>) => void;
    resetPreferences: () => void;
}

const defaultPreferences: Preferences = {
    mode: "light",
    theme: "nude",
    fontSize: "normal",
    reducedMotion: false,
};

const PreferencesContext = createContext<PreferencesContextType | null>(null);

export function PreferencesProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [preferences, setPreferences] =
        useState<Preferences>(defaultPreferences);

    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        try {
            const saved = localStorage.getItem("latelier-preferences");

            if (saved) {
                setPreferences({
                    ...defaultPreferences,
                    ...JSON.parse(saved),
                });
            }
        } catch {
            localStorage.removeItem("latelier-preferences");
        }

        setLoaded(true);
    }, []);

    useEffect(() => {
        if (!loaded) return;

        const html = document.documentElement;

        html.dataset.mode = preferences.mode;
        html.dataset.theme = preferences.theme;
        html.dataset.fontSize = preferences.fontSize;
        html.dataset.reducedMotion = String(preferences.reducedMotion);

        localStorage.setItem(
            "latelier-preferences",
            JSON.stringify(preferences)
        );
    }, [preferences, loaded]);

    function updatePreferences(changes: Partial<Preferences>) {
        setPreferences((current) => ({
            ...current,
            ...changes,
        }));
    }

    function resetPreferences() {
        setPreferences(defaultPreferences);
    }

    return (
        <PreferencesContext.Provider
            value={{
                preferences,
                updatePreferences,
                resetPreferences,
            }}
        >
            {children}
        </PreferencesContext.Provider>
    );
}

export function usePreferences() {
    const context = useContext(PreferencesContext);

    if (!context) {
        throw new Error(
            "usePreferences debe utilizarse dentro de PreferencesProvider"
        );
    }

    return context;
}