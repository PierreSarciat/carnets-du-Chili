import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import fr from "./fr.json";
import es from "./es.json";

const STORAGE_KEY = "portfolio-language";

const storedLanguage =
    typeof localStorage !== "undefined"
        ? localStorage.getItem(STORAGE_KEY)
        : null;

i18n.use(initReactI18next).init({
    resources: {
        fr: { translation: fr },
        es: { translation: es },
    },
    lng: storedLanguage || "fr",
    fallbackLng: "fr",
    interpolation: { escapeValue: false },
});

document.documentElement.lang = i18n.language;

// Persistance du choix et mise à jour de l'attribut lang
i18n.on("languageChanged", (language) => {
    localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
});

export default i18n;