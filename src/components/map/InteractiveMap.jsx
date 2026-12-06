import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './InteractiveMap.scss';
import { RegionLabel } from '@components/RegionLabel/RegionLabel';
import chileMap from '@assets/images/chile-map/chile-map.svg';
import roseDesVents from '@assets/images/rose-des-vents/rose-des-vents.png';
import { BASE_PATH } from '@/config';


export function InteractiveMap({ onRegionHover }) {

    const { t } = useTranslation();


    // =======================================
    // Références
    // =======================================

    const containerRef = useRef(null);
    const imageRef = useRef(null);
    const overlayRef = useRef(null);

    // Dernière région survolée ou sélectionnée
    const lastRegionRef = useRef(null);



    // =======================================
    // Détection mobile
    // =======================================

    const [isMobile, setIsMobile] = useState(
        window.innerWidth <= 1200
    );


    useEffect(() => {

        const checkIfMobile = () => {
            setIsMobile(window.innerWidth <= 1200);
        };

        // Vérification initiale
        checkIfMobile();

        // Écoute des changements de largeur
        window.addEventListener(
            'resize',
            checkIfMobile
        );

        // Nettoyage
        return () => {
            window.removeEventListener(
                'resize',
                checkIfMobile
            );
        };

    }, []);



    // =======================================
    // Scroll vers la card (mode click)
    // =======================================

    const scrollToCard = () => {

        const card = document.getElementById('region-card');

        if (card) {
            card.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });
        }
    };



    // =======================================
    // Gestion du survol des régions
    // =======================================

    const handleRegionHover = (region) => {
        lastRegionRef.current = region;
        onRegionHover(region);
    };

    const handleRegionLeave = () => {

        if (lastRegionRef.current) {
            onRegionHover(lastRegionRef.current);
        }
    };



    // =======================================
    // Positions des points d'ancrage
    // =======================================

    const [anchorPositions, setAnchorPositions] =
        useState({});


    // =======================================
    // Données des régions
    // =======================================

    const regions = [

        {
            id: 'santiago',
            name: t('map.regions.santiago.name'),

            // Position du label
            x: 79,
            y: 42,

            // Point fixe sur l'image
            // à exprimer en % de l'image
            anchorX: 52,
            anchorY: 40,

            title: t('map.regions.santiago.title'),
            description: t('map.regions.santiago.description'),

            photo_home: {
                previewSrc:
                    `${BASE_PATH}assets/images/santiago/thumb/Gran-Torre-Santiago.webp`,
                alt: t('map.regions.santiago.photoAlt'),
            },
        },

        {
            id: 'chiloe',
            name: t('map.regions.chiloe.name'),

            // Position du label
            x: 69,
            y: 65,

            // Point fixe sur l'image
            // à exprimer en % de l'image
            anchorX: 23,
            anchorY: 65,

            title: t('map.regions.chiloe.title'),

            description: t('map.regions.chiloe.description'),

            photo_home: {
                previewSrc:
                    `${BASE_PATH}assets/images/chiloe/thumb/CHILOE_14.webp`,
                alt: t('map.regions.chiloe.photoAlt'),
            },
        },

        {
            id: 'patagonie',
            name: t('map.regions.patagonia.name'),

            // Position du label
            x: 72,
            y: 75,

            // Point fixe sur l'image
            anchorX: 35,
            anchorY: 10,

            title: t('map.regions.patagonia.title'),

            description: t('map.regions.patagonia.description'),

            photo_home: {
                previewSrc:
                    `${BASE_PATH}assets/images/patagonie/thumb/PATAGONIE_50.webp`,
                alt: t('map.regions.patagonia.photoAlt'),
            },
        },

        {
            id: 'puertowilliams',
            name: t('map.regions.puertoWilliams.name'),

            // Position du label
            x: 77,
            y: 97,

            // Point fixe sur l'image
            anchorX: 85,
            anchorY: 100,

            title: t('map.regions.puertoWilliams.title'),

            description: t('map.regions.puertoWilliams.description'),

            photo_home: {
                previewSrc:
                    `${BASE_PATH}assets/images/puertowilliams/thumb/PUERTO_WILLIAMS_8.webp`,
                alt: t('map.regions.puertoWilliams.photoAlt'),
            },
        },

        {
            id: 'torresdelpaine',
            name: t('map.regions.torresDelPaine.name'),

            // Position du label
            x: 77,
            y: 86,

            // Point fixe sur l'image
            anchorX: 37,
            anchorY: 200,

            title: t('map.regions.torresDelPaine.title'),

            description: t('map.regions.torresDelPaine.description'),

            photo_home: {
                previewSrc:
                    `${BASE_PATH}assets/images/torresdelpaine/thumb/TORRES_DEL_PAINE_2.webp`,
                alt: t('map.regions.torresDelPaine.photoAlt'),
            },
        },

        {
            id: 'puntarenas',
            name: t('map.regions.puntaArenas.name'),

            // Position du label
            x: 75,
            y: 92,

            // Point fixe sur l'image
            // à exprimer en % de l'image
            anchorX: 50,
            anchorY: 40,

            title: t('map.regions.puntaArenas.title'),

            description: t('map.regions.puntaArenas.description'),

            photo_home: {
                previewSrc:
                    `${BASE_PATH}assets/images/punta_arenas/thumb/punta_arenas_3.webp`,
                alt: t('map.regions.puntaArenas.photoAlt'),
            },
        },

    ];



    // =======================================
    // Calcul des positions réelles des points
    // =======================================

    useEffect(() => {

        const image = imageRef.current;
        const overlay = overlayRef.current;

        if (!image || !overlay) return;


        const updateAnchorPositions = () => {

            const imageRect = image.getBoundingClientRect();
            const overlayRect = overlay.getBoundingClientRect();

            const newPositions = {};


            regions.forEach((region) => {

                // Position X du point dans l'image
                const anchorX =
                    (imageRect.left - overlayRect.left) +
                    (imageRect.width * region.anchorX / 100);

                // Position Y du point dans l'image
                const anchorY =
                    (imageRect.top - overlayRect.top) +
                    (imageRect.height * region.anchorY / 100);


                newPositions[region.id] = {
                    x: anchorX,
                    y: anchorY,
                };
            });


            setAnchorPositions(newPositions);
        };


        // Première mesure
        updateAnchorPositions();


        // Observer les changements de taille
        const resizeObserver = new ResizeObserver(() => {
            updateAnchorPositions();
        });


        resizeObserver.observe(image);
        resizeObserver.observe(overlay);


        // Mise à jour lorsque l'image est chargée
        image.addEventListener('load', updateAnchorPositions);


        return () => {

            resizeObserver.disconnect();

            image.removeEventListener(
                'load',
                updateAnchorPositions
            );
        };

    }, []);



    // =======================================
    // Rendu
    // =======================================

    return (

        <div
            className="interactive-map-container "
            ref={containerRef}
        >

            {/* Rose des vents */}

            <img
                src={roseDesVents}
                alt={t('map.roseAlt')}
                className="rose-des-vents"
            />


            {/* Carte */}

            <img
                ref={imageRef}
                src={chileMap}
                alt={t('map.chileMapAlt')}
                className="chile-map-image"
            />


            {/* Overlay */}

            <div
                className="regions-overlay"
                ref={overlayRef}
            >

                {regions.map((region) => {

                    const anchorPoint =
                        anchorPositions[region.id];

                    return (

                        <RegionLabel
                            key={region.id}

                            id={region.id}
                            name={region.name}

                            x={region.x}
                            y={region.y}

                            anchorPoint={anchorPoint}

                            lineColor="#B89A73"

                            // ==============================
                            // Desktop : hover
                            // ==============================

                            onHover={
                                !isMobile
                                    ? () => handleRegionHover(region)
                                    : undefined
                            }

                            onLeave={
                                !isMobile
                                    ? handleRegionLeave
                                    : undefined
                            }


                            onClick={
                                isMobile
                                    ? (event) => {
                                        event.preventDefault();

                                        // Active la région -> card is active
                                        handleRegionHover(region);

                                        // Défile jusqu'à la card
                                        scrollToCard();
                                    }
                                    : undefined
                            }
                        />
                    );
                })}
            </div>

        </div>

    );
}