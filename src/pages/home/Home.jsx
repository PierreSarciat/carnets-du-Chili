import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InteractiveMap } from '@/components/map/InteractiveMap';
import BorderWithDot from '@components/BorderWithDot/BorderWithDot';
import Card from '@components/Card/Card';
import TypewriterTitle from "@/components/Animation/TypewriterTitle";
import './Home.scss';


function Home() {

    const { t } = useTranslation();


    // =======================================
    // États
    // =======================================

    const [activeRegion, setActiveRegion] = useState(null);

    const [titleDone, setTitleDone] = useState(false);

    // Annulation de l'intro si demandée
    // depuis la navbar

    const [introCancelled, setIntroCancelled] =
        useState(
            () =>
                sessionStorage.getItem('skip-home-intro')
                === 'true'
        );



    // =======================================
    // Références
    // =======================================

    const homeRef = useRef(null);

    const descriptionRef = useRef(null);


    // =======================================
    // Hauteur de la navbar
    // =======================================

    useEffect(() => {

        const navbar =
            document.querySelector('.navbar-container');

        if (!navbar || !homeRef.current) {
            return;
        }


        const updateNavbarHeight = () => {

            const height =
                navbar.getBoundingClientRect().height;

            homeRef.current.style.setProperty(
                '--navbar-height',
                `${height}px`
            );
        };


        // Première mesure
        updateNavbarHeight();


        // Observer les changements de hauteur
        const resizeObserver =
            new ResizeObserver(
                updateNavbarHeight
            );

        resizeObserver.observe(navbar);


        window.addEventListener(
            'resize',
            updateNavbarHeight
        );


        return () => {

            resizeObserver.disconnect();

            window.removeEventListener(
                'resize',
                updateNavbarHeight
            );
        };

    }, []);


    // =======================================
    // Annulation de l'animation au clic navbar
    // =======================================

    useEffect(() => {

        const handleCancel = () => {
            setIntroCancelled(true);
        };


        window.addEventListener(
            'home:cancel-intro',
            handleCancel
        );


        return () => {

            window.removeEventListener(
                'home:cancel-intro',
                handleCancel
            );

            // L'indicateur ne survit pas
            // à la visite de la page :
            // un chargement ultérieur
            // rejouera l'animation
            sessionStorage.removeItem(
                'skip-home-intro'
            );
        };

    }, []);


    // =======================================
    // Rendu
    // =======================================

    return (

        <div
            ref={homeRef}
            className={
                introCancelled
                    ? 'global intro-cancelled'
                    : 'global'
            }
        >

            <div className="intro">

                {/* =================================
                    Présentation
                ================================= */}

                <section
                    className="presentation"

                >

                    <TypewriterTitle
                        text={t("home.title")}
                        skip={introCancelled || titleDone}
                        onComplete={() => setTitleDone(true)}
                    />

                    <BorderWithDot
                        variant="title"
                        className={titleDone ? 'is-visible' : ''}
                    />

                    <p>{t("home.description1")}</p>

                    <p>{t("home.description2")}</p>

                    <p>{t("home.description3")}</p>

                    <BorderWithDot className="animation-fade-blur-in" variant="home" />

                </section>


                {/* =================================
                    Description
                ================================= */}

                <Card className="animation-fade-blur-in"
                    activeRegion={activeRegion}
                    descriptionRef={descriptionRef}
                />

            </div>


            {/* =================================
                Carte
            ================================= */}

            <section className="map-section animation-fade-blur-in">

                <InteractiveMap
                    onRegionHover={setActiveRegion}
                />

            </section>

        </div>
    );
}


export default Home;