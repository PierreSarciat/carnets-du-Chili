import { useTranslation } from "react-i18next";
import "./LanguageSwitcher.scss";

const LANGUAGES = [
    { code: "fr", label: "FR" },
    { code: "es", label: "ES" },
];

function LanguageSwitcher() {

    const { i18n } = useTranslation();

    return (
        <div className="language-switcher" role="group" aria-label="Langue">
            {LANGUAGES.map((language) => (
                <button
                    key={language.code}
                    type="button"
                    className={
                        i18n.language?.startsWith(language.code)
                            ? "language-switcher-btn active"
                            : "language-switcher-btn"
                    }
                    onClick={() => i18n.changeLanguage(language.code)}
                    aria-pressed={i18n.language?.startsWith(language.code)}
                >
                    {language.label}
                </button>
            ))}
        </div>
    );
}

export default LanguageSwitcher;