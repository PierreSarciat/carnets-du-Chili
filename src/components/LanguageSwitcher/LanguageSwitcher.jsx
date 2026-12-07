import { useTranslation } from "react-i18next";
import "./LanguageSwitcher.scss";

// =======================================
// Drapeaux dessinés en SVG en ligne :
// rendu identique sur toutes les plateformes
// =======================================

function FlagFrance() {
    return (
        <svg
            viewBox="0 0 3 2"
            className="language-switcher-flag"
            aria-hidden="true"
            focusable="false"
        >
            <rect width="1" height="2" fill="#0055A4" />
            <rect x="1" width="1" height="2" fill="#FFFFFF" />
            <rect x="2" width="1" height="2" fill="#EF4135" />
        </svg>
    );
}


function FlagChile() {
    return (
        <svg
            viewBox="0 0 3 2"
            className="language-switcher-flag"
            aria-hidden="true"
            focusable="false"
        >
            {/* Moitié inférieure : rouge */}
            <rect y="1" width="3" height="1" fill="#D52B1E" />

            {/* Moitié supérieure : blanc */}
            <rect width="3" height="1" fill="#FFFFFF" />

            {/* Canton : bleu */}
            <rect width="1" height="1" fill="#0039A6" />

            {/* Étoile blanche à cinq branches */}
            <polygon
                fill="#FFFFFF"
                points="
                    0.5,0.22
                    0.5629,0.4134
                    0.7663,0.4135
                    0.6017,0.5331
                    0.6646,0.7265
                    0.5,0.607
                    0.3354,0.7265
                    0.3983,0.5331
                    0.2337,0.4135
                    0.4371,0.4134
                "
            />
        </svg>
    );
}


const LANGUAGES = [
    { code: "fr", label: "Français", Flag: FlagFrance },
    { code: "es", label: "Español", Flag: FlagChile },
];


function LanguageSwitcher() {

    const { i18n } = useTranslation();

    return (
        <div className="language-switcher" role="group" aria-label="Langue">
            {LANGUAGES.map((language) => {

                const isActive =
                    i18n.language?.startsWith(language.code);

                return (
                    <button
                        key={language.code}
                        type="button"
                        className={
                            isActive
                                ? "language-switcher-btn active"
                                : "language-switcher-btn"
                        }
                        onClick={() => i18n.changeLanguage(language.code)}
                        aria-pressed={isActive}
                        aria-label={language.label}
                        title={language.label}
                    >
                        <language.Flag />
                    </button>
                );
            })}
        </div>
    );
}

export default LanguageSwitcher;