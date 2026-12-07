import React, {
    useState,
    useEffect,
    useLayoutEffect,
    useRef
} from "react";

import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BASE_PATH } from "@/config";
import { regions } from "@/data/regions";
import regionsEs from "@data/regions-es/index.js";
import Gallery3D from "@components/Gallery3D/Gallery3D";
import "./Region.scss";


function Region() {

    const { regionId } = useParams();
    const { t, i18n } = useTranslation();

    const region = regions.find((r) => r.id === regionId);

    // Contenu éditorial espagnol, avec repli sur le français
    const isSpanish = i18n.language?.startsWith("es");
    const spanishContent = isSpanish ? regionsEs[regionId] : null;

    const { name, subtitle, quote, photos = [], background } = region || {};

    const displaySubtitle = spanishContent?.subtitle ?? subtitle;
    const displayQuote = spanishContent?.quote ?? quote;

    // Description d'une photo : espagnol si disponible, sinon français
    const getPhotoDescription = (photo) =>
        spanishContent?.photos?.[photo.id] ?? photo.description;

    // Fond dédié si la région en déclare un, sinon fond général
    const backgroundImage = `url("${background
        ?? `${BASE_PATH}assets/backgroundImage/BACKGROUND.webp`
        }")`;


    // =======================================
    // Référence du conteneur principal
    // =======================================

    const regionRef = useRef(null);


    // =======================================
    // Hauteur de la navbar
    // =======================================

    useLayoutEffect(() => {

        const navbar = document.querySelector('.navbar-container');
        const container = regionRef.current;

        if (!container) return;

        const updateNavbarHeight = () => {

            const height = navbar
                ? navbar.getBoundingClientRect().height
                : 0;

            container.style.setProperty(
                '--navbar-height',
                `${height}px`
            );
        };

        updateNavbarHeight();

        const resizeObserver = navbar
            ? new ResizeObserver(updateNavbarHeight)
            : null;

        if (resizeObserver && navbar) {
            resizeObserver.observe(navbar);
        }

        window.addEventListener('resize', updateNavbarHeight);

        return () => {
            resizeObserver?.disconnect();
            window.removeEventListener('resize', updateNavbarHeight);
        };

    }, []);


    // =======================================
    // État de la modale
    // =======================================

    const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(null);
    const [previousPhotoIndex, setPreviousPhotoIndex] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDescriptionVisible, setIsDescriptionVisible] = useState(false);


    // =======================================
    // Première photo de la session de modale
    // =======================================

    const [isFirstPhotoShown, setIsFirstPhotoShown] = useState(true);


    // =======================================
    // Préchargement des photos voisines
    // =======================================

    useEffect(() => {

        if (selectedPhotoIndex === null) return;

        const neighbours = [
            photos[(selectedPhotoIndex + 1) % photos.length],
            photos[(selectedPhotoIndex - 1 + photos.length) % photos.length]
        ];

        for (const photo of neighbours) {
            if (!photo) continue;
            const image = new Image();
            image.src = photo.fullSrc || photo.previewSrc;
        }

    }, [selectedPhotoIndex, photos.length]);


    // =======================================
    // Plein écran
    // =======================================

    const overlayRef = useRef(null);
    const [isFullscreen, setIsFullscreen] = useState(false);

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            overlayRef.current?.requestFullscreen();
        }
    };

    useEffect(() => {

        const onFullscreenChange = () =>
            setIsFullscreen(Boolean(document.fullscreenElement));

        document.addEventListener("fullscreenchange", onFullscreenChange);

        return () => {
            document.removeEventListener("fullscreenchange", onFullscreenChange);
        };

    }, []);


    // Fonction pour ouvrir la modale avec une photo
    const openModal = (index) => {
        setPreviousPhotoIndex(null);
        setIsFirstPhotoShown(true);
        setIsDescriptionVisible(false);
        setSelectedPhotoIndex(index);
        setIsModalOpen(true);
    };


    // Sélection directe d'une photo (traits du compteur)
    const selectPhoto = (index) => {
        setIsFirstPhotoShown(false);
        setIsDescriptionVisible(false);
        setPreviousPhotoIndex(selectedPhotoIndex);
        setSelectedPhotoIndex(index);
    };


    // Fonction pour fermer la modale
    const closeModal = () => {
        setIsModalOpen(false);
        setIsDescriptionVisible(false);
    };


    // Navigation précédente / suivante

    const goToPrevPhoto = () => {
        setIsFirstPhotoShown(false);
        setIsDescriptionVisible(false);
        setPreviousPhotoIndex(selectedPhotoIndex);
        setSelectedPhotoIndex((currentIndex) =>
            (currentIndex - 1 + photos.length) % photos.length
        );
    };

    const goToNextPhoto = () => {
        setIsFirstPhotoShown(false);
        setIsDescriptionVisible(false);
        setPreviousPhotoIndex(selectedPhotoIndex);
        setSelectedPhotoIndex((currentIndex) =>
            (currentIndex + 1) % photos.length
        );
    };

    // Libération de sécurité de la photo sortante, après le fondu
    useEffect(() => {

        if (previousPhotoIndex === null) return;

        const timeoutId = setTimeout(
            () => setPreviousPhotoIndex(null),
            1800
        );

        return () => clearTimeout(timeoutId);

    }, [previousPhotoIndex]);

    // Gestion des touches clavier
    useEffect(() => {

        const handleKeyDown = (e) => {

            if (!isModalOpen) return;

            if (e.key === "ArrowLeft") {
                goToPrevPhoto();

            } else if (e.key === "ArrowRight") {
                goToNextPhoto();

            } else if (e.key === "Escape") {
                closeModal();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };

    }, [isModalOpen, selectedPhotoIndex, photos.length]);


    if (!region) {
        return <div>{t("region.notFound", { regionId })}</div>;
    }

    // =======================================
    // Navigation tactile : balayage horizontal
    // =======================================

    const touchStartRef = useRef(null);

    const handleTouchStart = (e) => {
        touchStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
        };
    };

    const handleTouchEnd = (e) => {

        if (touchStartRef.current === null) return;

        const deltaX =
            e.changedTouches[0].clientX - touchStartRef.current.x;
        const deltaY =
            e.changedTouches[0].clientY - touchStartRef.current.y;

        touchStartRef.current = null;

        if (Math.abs(deltaX) < Math.abs(deltaY)) return;

        const SWIPE_THRESHOLD = 50;

        if (deltaX < -SWIPE_THRESHOLD) {
            goToNextPhoto();
        } else if (deltaX > SWIPE_THRESHOLD) {
            goToPrevPhoto();
        }
    };

    return (

        <div
            ref={regionRef}
            className="region-container"
            style={{
                "--region-background-image": backgroundImage
            }}
        >

            <div className='region-container-description'>

                <h1>{name}</h1>
                <h2>{displaySubtitle}</h2>

                {displayQuote && (
                    <blockquote className="region-quote">

                        <p className="region-quote-text">
                            « {displayQuote.text} »

                            <footer className="region-quote-footer">
                                — {displayQuote.author}, {displayQuote.source}
                            </footer>
                        </p>

                    </blockquote>
                )}

            </div>


            {/* Galerie de photos */}

            <div className="region-gallery-3d">

                <Gallery3D
                    photos={photos}
                    onPhotoClick={openModal}
                />

            </div>


            {/* Modale avec carrousel */}

            {
                isModalOpen && selectedPhotoIndex !== null && (

                    <div
                        ref={overlayRef}
                        className="modal-overlay"
                        onClick={closeModal}
                    >
                        {/* Bouton Précédent */}

                        <button
                            type="button"
                            className="modal-nav modal-prev"
                            onClick={(e) => {
                                e.stopPropagation();
                                goToPrevPhoto();
                            }}
                            aria-label={t("region.previousPhoto")}
                        >
                            &#10094;
                        </button>


                        <div
                            className="modal-content"
                            onClick={(e) => e.stopPropagation()}
                            onTouchStart={handleTouchStart}
                            onTouchEnd={handleTouchEnd}
                        >

                            {/* Image en plein écran : superposition sortante / entrante */}

                            <div
                                className={
                                    `modal-image-description ${isFirstPhotoShown
                                        ? "modal-image-description--scroll"
                                        : ""}`
                                }
                                onClick={() => {
                                    if (window.matchMedia("(max-width: 900px)").matches) {
                                        setIsDescriptionVisible((previous) => !previous);
                                    }
                                }}
                            >

                                {/* Photo sortante : même clé que lors de son affichage
                                    entrant, zoom figé, fondu de sortie */}
                                {previousPhotoIndex !== null && (
                                    <img
                                        key={photos[previousPhotoIndex].id}
                                        src={
                                            photos[previousPhotoIndex].fullSrc ||
                                            photos[previousPhotoIndex].previewSrc
                                        }
                                        alt=""
                                        aria-hidden="true"
                                        className="modal-image modal-image--outgoing"
                                        onTransitionEnd={(event) => {
                                            if (event.propertyName === "opacity") {
                                                setPreviousPhotoIndex(null);
                                            }
                                        }}
                                    />
                                )}

                                <img
                                    key={photos[selectedPhotoIndex].id}
                                    src={
                                        photos[selectedPhotoIndex].fullSrc ||
                                        photos[selectedPhotoIndex].previewSrc
                                    }
                                    alt={
                                        photos[selectedPhotoIndex].alt ||
                                        t("region.photoFullscreen")
                                    }
                                    className={
                                        `modal-image ${isFirstPhotoShown
                                            ? "modal-image--scroll"
                                            : "modal-image--fade"}`
                                    }
                                />

                                {/* Description incrustée : bas droite, au survol
                                    (ordinateur) ou à l'appui (mobile) */}

                                {getPhotoDescription(photos[selectedPhotoIndex]) && (
                                    <p
                                        className="modal-description"
                                        style={
                                            window.matchMedia("(max-width: 900px)").matches
                                                ? { opacity: isDescriptionVisible ? 1 : 0 }
                                                : undefined
                                        }
                                    >
                                        {getPhotoDescription(photos[selectedPhotoIndex])}
                                    </p>
                                )}

                            </div>

                            {/* Bouton plein écran */}

                            <button
                                type="button"
                                className="btn-fullscreen"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFullscreen();
                                }}
                                aria-label={
                                    isFullscreen
                                        ? t("region.exitFullscreen")
                                        : t("region.enterFullscreen")
                                }
                            />

                            {/* Bouton de fermeture */}

                            <button
                                type="button"
                                className="modal-close"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    closeModal();
                                }}
                                aria-label={t("region.closeViewer")}
                            />

                            {/* compteur : traits sur ordinateur,
                                compteur numérique en tablette et mobile */}

                            <div className="modal-info">

                                <div
                                    className="modal-counter"
                                    aria-live="polite"
                                >
                                    {selectedPhotoIndex + 1} / {photos.length}
                                </div>

                                <div
                                    className="modal-dots"
                                    role="group"
                                    aria-label={t("region.galleryPosition")}
                                >
                                    {photos.map((photo, index) => (
                                        <button
                                            key={photo.id}
                                            type="button"
                                            className={
                                                index === selectedPhotoIndex
                                                    ? "modal-dash active"
                                                    : "modal-dash"
                                            }
                                            onClick={() => selectPhoto(index)}
                                            aria-label={t("region.showPhoto", { number: index + 1 })}
                                            aria-current={
                                                index === selectedPhotoIndex ? "true" : undefined
                                            }
                                        />
                                    ))}
                                </div>

                            </div>

                        </div>


                        {/* Bouton Suivant */}

                        <button
                            type="button"
                            className="modal-nav modal-next"
                            onClick={(e) => {
                                e.stopPropagation();
                                goToNextPhoto();
                            }}
                            aria-label={t("region.nextPhoto")}
                        >
                            &#10095;
                        </button>
                    </div>
                )
            }

        </div>
    );
}

export default Region;