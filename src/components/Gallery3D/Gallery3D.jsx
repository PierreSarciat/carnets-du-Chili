import React, {
    useEffect,
    useRef,
    useState
} from "react";

import {
    Canvas,
    useFrame,
    useLoader,
    useThree
} from "@react-three/fiber";

import { OrbitControls } from "@react-three/drei";

import * as THREE from "three";

import "./Gallery3D.scss";


/* =========================================================
   PARAMÈTRES DU CARROUSEL
========================================================= */

// Distance fixe voulue entre deux photos voisines.
// Doit être supérieure à la largeur du plan (2.5)
// pour éviter tout chevauchement.

const PHOTO_SPACING = 3.2;

// Distance supplémentaire entre le bord du cercle
// et la position de repos de la caméra.

const CAMERA_MARGIN = 7;

// Hauteur de la zone active pour la rotation.

const ROTATION_ZONE_RATIO = 0.4;

// Vitesse de rotation des contrôles, adaptée
// au format : réduite sur mobile pour un geste
// plus précis.

const ROTATE_SPEED_DESKTOP = 1.0;

const ROTATE_SPEED_MOBILE = 0.4;

// Dimensions du plan photo.

const PHOTO_WIDTH = 2.5;
const PHOTO_HEIGHT = 3.5;

// Paramètres de l'ombre projetée derrière chaque photo :
// dépassement du plan d'ombre autour de la photo,
// décalage de l'ombre (x, y), retrait en profondeur
// (négatif : derrière la photo, dont la face avant
// pointe désormais vers l'extérieur du cercle),
// et intensité (opacité).

const SHADOW_MARGIN = 0.1;
const SHADOW_OFFSET_X = 0.05;
const SHADOW_OFFSET_Y = -0.07;
const SHADOW_OFFSET_Z = -0.5;
const SHADOW_OPACITY = 0.08;

// Opacité des photos vues de dos (côté opposé
// de la galerie) : leur envers est visible en
// transparence, atténué pour signaler qu'il
// s'agit du verso.

const BACK_SIDE_OPACITY = 0.5;


// Vecteurs temporaires réutilisés à chaque
// image pour éviter les allocations inutiles.

const tempNormal = new THREE.Vector3();

const tempToCamera = new THREE.Vector3();


/* =========================================================
   RAYON ADAPTATIF

   Garantit un espacement constant entre deux photos
   quel que soit leur nombre :
   distance = 2 × radius × sin(π / totalPhotos)
========================================================= */

function computeGalleryRadius(totalPhotos) {
    return PHOTO_SPACING /
        (2 * Math.sin(Math.PI / totalPhotos));
}


/* =========================================================
   Vérifie que le pointeur se trouve dans la zone
   de rotation (bande horizontale centrale de hauteur
   ROTATION_ZONE_RATIO × 100 % de la galerie).
========================================================= */

function isPointerInRotationZone(
    currentTarget,
    clientY
) {

    const rect =
        currentTarget.getBoundingClientRect();


    const activeHeight =
        rect.height * ROTATION_ZONE_RATIO;

    const activeTop =
        (rect.height - activeHeight) / 2;

    const pointerY =
        clientY - rect.top;


    return (
        pointerY >= activeTop &&
        pointerY <= activeTop + activeHeight
    );
}


/* =========================================================
   PHOTO 3D

   Une photo posée sur le cercle, orientée vers le centre,
   accompagnée d'un plan d'ombre en retrait.
========================================================= */

function Photo3D({
    photo,
    index,
    totalPhotos,
    radius,
    onPhotoClick,
    reducedMotion
}) {

    const groupRef = useRef(null);
    const materialRef = useRef(null);

    // Accès à la caméra, utilisée pour
    // déterminer si la photo est vue de face
    // ou de dos.

    const { camera } = useThree();


    // =======================================
    // Texture
    // =======================================

    const texture = useLoader(
        THREE.TextureLoader,
        photo.previewSrc || photo.thumbnailSrc
    );


    // =======================================
    // Configuration du cercle
    // =======================================

    const totalAngle = Math.PI * 2;

    const photoAngle =
        (index / totalPhotos) * totalAngle;


    // =======================================
    // Position de la photo
    // =======================================

    const targetX =
        Math.sin(photoAngle) * radius;

    const targetY = 0;

    const targetZ =
        Math.cos(photoAngle) * radius;


    // =======================================
    // Orientation de la photo

    // La face avant est tournée vers l'EXTÉRIEUR
    // du cercle, c'est-à-dire vers l'observateur
    // lorsque la photo se trouve devant lui.
    // (photoAngle + Math.PI la tournerait vers le
    // centre : les photos de face présentaient
    // alors leur envers, comme vues par transparence.)
    // =======================================

    const targetRotationY =
        photoAngle;


    // =======================================
    // État visuel
    // =======================================

    const targetScale = 1.0;

    const targetOpacity = 1.0;


    // =======================================
    // Animation
    // =======================================

    useFrame(() => {

        if (!groupRef.current) {
            return;
        }

        const group = groupRef.current;


        // -----------------------------------
        // Vitesse d'interpolation
        // -----------------------------------

        const interpolation =
            reducedMotion
                ? 1
                : 0.16;


        // -----------------------------------
        // Position X
        // -----------------------------------

        group.position.x +=
            (
                targetX -
                group.position.x
            ) * interpolation;


        // -----------------------------------
        // Position Y
        // -----------------------------------

        group.position.y +=
            (
                targetY -
                group.position.y
            ) * interpolation;


        // -----------------------------------
        // Position Z
        // -----------------------------------

        group.position.z +=
            (
                targetZ -
                group.position.z
            ) * interpolation;


        // -----------------------------------
        // Rotation Y
        // -----------------------------------

        group.rotation.y +=
            (
                targetRotationY -
                group.rotation.y
            ) * interpolation;

        group.rotation.x = 0;

        group.rotation.z = 0;


        // -----------------------------------
        // Échelle
        // -----------------------------------

        const currentScale =
            group.scale.x;

        const newScale =
            currentScale +
            (
                targetScale -
                currentScale
            ) * interpolation;

        group.scale.set(
            newScale,
            newScale,
            newScale
        );


        // -----------------------------------
        // Orientation par rapport à la caméra

        // La normale de la face avant pointe vers
        // l'extérieur du cercle. Si elle s'éloigne
        // de l'observateur, la photo est vue de dos :
        // son opacité est réduite pour distinguer
        // clairement le verso.
        // -----------------------------------

        tempNormal.set(
            Math.sin(photoAngle),
            0,
            Math.cos(photoAngle)
        );

        tempToCamera
            .copy(camera.position)
            .sub(group.position);

        const opacityTarget =
            tempNormal.dot(tempToCamera) >= 0
                ? targetOpacity
                : BACK_SIDE_OPACITY;


        // -----------------------------------
        // Opacité de la photo
        // -----------------------------------

        if (materialRef.current) {

            materialRef.current.opacity +=
                (
                    opacityTarget -
                    materialRef.current.opacity
                ) * interpolation;
        }

    });


    // =======================================
    // Rendu
    // =======================================

    return (

        <group
            ref={groupRef}

            position={[
                targetX,
                targetY,
                targetZ
            ]}

            rotation={[
                0,
                targetRotationY,
                0
            ]}

            onClick={(event) => {

                event.stopPropagation();

                onPhotoClick(index);
            }}
        >

            {/* =================================
                OMBRE

                Plan noir légèrement plus grand
                que la photo, décalé vers le bas
                et en retrait derrière elle.
            ================================= */}

            <mesh
                position={[
                    SHADOW_OFFSET_X,
                    SHADOW_OFFSET_Y,
                    SHADOW_OFFSET_Z
                ]}
            >

                <planeGeometry
                    args={[
                        PHOTO_WIDTH + SHADOW_MARGIN * 2,
                        PHOTO_HEIGHT + SHADOW_MARGIN * 2
                    ]}
                />

                <meshBasicMaterial
                    color="#000000"
                    transparent
                    opacity={SHADOW_OPACITY}
                    side={THREE.DoubleSide}
                    toneMapped={false}
                />

            </mesh>


            {/* =================================
                PHOTO
            ================================= */}

            <mesh>

                <planeGeometry
                    args={[
                        PHOTO_WIDTH,
                        PHOTO_HEIGHT
                    ]}
                />

                <meshBasicMaterial
                    ref={materialRef}
                    map={texture}
                    transparent
                    opacity={targetOpacity}
                    side={THREE.DoubleSide}
                    toneMapped={false}
                />

            </mesh>

        </group>
    );
}


/* =========================================================
   COMPOSANT SCÈNE 3D

   Affiche toutes les photos sur le cercle.
========================================================= */

function GalleryScene({
    photos,
    radius,
    onPhotoClick,
    reducedMotion
}) {

    return (

        <>

            {photos.map((photo, index) => (

                <Photo3D
                    key={photo.id}

                    photo={photo}

                    index={index}

                    totalPhotos={photos.length}

                    radius={radius}

                    onPhotoClick={onPhotoClick}

                    reducedMotion={reducedMotion}
                />

            ))}

        </>

    );
}


/* =========================================================
   CAMÉRA ADAPTATIVE

   Repositionne l'observateur à l'extérieur du cercle
   dès que le rayon change (c'est-à-dire dès que le
   nombre de photos change).
========================================================= */

function CameraAdjuster({ radius }) {

    const { camera } = useThree();


    useEffect(() => {

        // Distance entre le centre et
        // l'observateur : rayon + marge
        // de sécurité.

        const distance =
            radius + CAMERA_MARGIN;

        camera.position.set(
            0,
            0,
            distance
        );

        // Le plan lointain s'adapte pour
        // éviter les coupures d'affichage
        // (clipping) sur les grands cercles.

        camera.far = distance * 4;

        camera.updateProjectionMatrix();

    }, [camera, radius]);


    return null;
}


/* =========================================================
   COMPOSANT GALERIE 3D
========================================================= */

function Gallery3D({
    photos,
    onPhotoClick
}) {

    // =======================================
    // Accessibilité
    // =======================================

    const [
        reducedMotion,
        setReducedMotion
    ] = useState(false);


    // =======================================
    // Détection du format mobile

    // Utilisée pour réduire la vitesse de
    // rotation des contrôles sur petit écran.
    // =======================================

    const [
        isMobile,
        setIsMobile
    ] = useState(false);


    useEffect(() => {

        const mediaQuery =
            window.matchMedia(
                "(max-width: 768px)"
            );

        const updateFormat = () => {

            setIsMobile(
                mediaQuery.matches
            );
        };

        updateFormat();

        mediaQuery.addEventListener(
            "change",
            updateFormat
        );

        return () => {

            mediaQuery.removeEventListener(
                "change",
                updateFormat
            );
        };

    }, []);


    // =======================================
    // Références des flèches de navigation
    // =======================================

    const controlsRef = useRef(null);

    const navigationAnimationRef = useRef(null);

    // Référence du conteneur de la galerie,
    // utilisée pour appliquer le curseur "grab"
    // uniquement dans la zone de rotation.

    const galleryRef = useRef(null);

    // État des contrôles avant le déplacement
    const controlsEnabledBeforePointerRef = useRef(true);

    const activePointerRef = useRef(null);


    useEffect(() => {

        const mediaQuery =
            window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            );

        const updatePreference = () => {

            setReducedMotion(
                mediaQuery.matches
            );
        };

        updatePreference();

        mediaQuery.addEventListener(
            "change",
            updatePreference
        );

        return () => {

            mediaQuery.removeEventListener(
                "change",
                updatePreference
            );
        };

    }, []);


    // =======================================
    // Nettoyage de l'animation de navigation
    // =======================================

    useEffect(() => {

        return () => {

            if (navigationAnimationRef.current !== null) {

                cancelAnimationFrame(
                    navigationAnimationRef.current
                );

                if (controlsRef.current) {
                    controlsRef.current.enabled = true;
                }
            }

        };

    }, []);


    // =======================================
    // Index actuel
    // =======================================

    const [
        currentIndex,
        setCurrentIndex
    ] = useState(0);


    // =======================================
    // Vérification des données
    // =======================================

    if (!photos || photos.length === 0) {
        return null;
    }


    // =======================================
    // Rayon du cercle
    // =======================================

    const radius =
        computeGalleryRadius(photos.length);


    // =======================================
    // Distance caméra
    // =======================================

    const cameraDistance =
        radius + CAMERA_MARGIN;


    // =======================================
    // Limitation de la zone active de rotation
    // =======================================

    const handleRotationPointerDown = (event) => {

        // Ne pas intervenir sur les boutons
        if (!event.target.closest("canvas")) return;

        const controls = controlsRef.current;

        if (!controls) return;


        // Mémoriser l'état initial

        controlsEnabledBeforePointerRef.current =
            controls.enabled;

        activePointerRef.current = event.pointerId;

        // Autoriser ou interdire la rotation

        controls.enabled =
            isPointerInRotationZone(
                event.currentTarget,
                event.clientY
            ) &&
            controlsEnabledBeforePointerRef.current;
    };


    // =======================================
    // Réactivation des contrôles
    // =======================================

    const handleRotationPointerEnd = (event) => {

        if (
            activePointerRef.current !== event.pointerId
        ) {
            return;
        }

        const controls = controlsRef.current;

        if (controls) {
            controls.enabled =
                controlsEnabledBeforePointerRef.current;
        }

        activePointerRef.current = null;
    };


    // =======================================
    // Curseur "grab" limité à la zone
    // de rotation

    // La classe gallery3d-rotation-zone est posée
    // sur le conteneur uniquement lorsque le pointeur
    // survole la bande centrale active.
    // =======================================

    const handleRotationPointerMove = (event) => {

        if (!galleryRef.current) return;

        galleryRef.current.classList.toggle(
            "gallery3d-rotation-zone",
            isPointerInRotationZone(
                event.currentTarget,
                event.clientY
            )
        );
    };


    // =======================================
    // SUPPRIMÉ : le drag 3D remplace les flèches
    // =======================================


    // =======================================
    // Navigation précédente / suivante
    // =======================================

    const navigateGallery = (direction) => {

        const controls = controlsRef.current;

        if (!controls || photos.length < 2) {
            return;
        }


        // Annuler une éventuelle animation précédente

        if (navigationAnimationRef.current !== null) {

            cancelAnimationFrame(
                navigationAnimationRef.current
            );

            navigationAnimationRef.current = null;

            controls.enabled = true;
        }


        // Position initiale de la caméra

        const target = controls.target.clone();

        const startOffset =
            controls.object.position.clone().sub(target);


        // Angle correspondant à une photo

        const angleStep =
            (Math.PI * 2) / photos.length;

        const targetAngle =
            direction * angleStep;

        const rotationAxis =
            new THREE.Vector3(0, 1, 0);


        // -----------------------------------
        // Réduction des animations
        // -----------------------------------

        if (reducedMotion) {

            const rotatedOffset =
                startOffset.clone().applyAxisAngle(
                    rotationAxis,
                    targetAngle
                );

            controls.object.position
                .copy(target)
                .add(rotatedOffset);

            controls.update();

            return;
        }


        // -----------------------------------
        // Animation de rotation
        // -----------------------------------

        const controlsWasEnabled = controls.enabled;

        controls.enabled = false;

        const startTime = performance.now();

        const duration = 550;


        const animate = (currentTime) => {

            const elapsed =
                currentTime - startTime;

            const progress =
                Math.min(elapsed / duration, 1);


            // Ease-out quartique

            const eased =
                1 - Math.pow(1 - progress, 4);


            // Rotation progressive de la caméra

            const rotatedOffset =
                startOffset.clone().applyAxisAngle(
                    rotationAxis,
                    targetAngle * eased
                );

            controls.object.position
                .copy(target)
                .add(rotatedOffset);

            controls.update();


            if (progress < 1) {

                navigationAnimationRef.current =
                    requestAnimationFrame(animate);

            } else {

                navigationAnimationRef.current = null;

                controls.enabled = controlsWasEnabled;
            }
        };


        navigationAnimationRef.current =
            requestAnimationFrame(animate);
    };


    // =======================================
    // Rendu
    // =======================================

    return (

        <div
            ref={galleryRef}
            className="gallery3d"
            onPointerDownCapture={handleRotationPointerDown}
            onPointerMoveCapture={handleRotationPointerMove}
            onPointerUpCapture={handleRotationPointerEnd}
            onPointerCancelCapture={handleRotationPointerEnd}
        >

            <Canvas

                camera={{
                    position: [
                        0,
                        0,
                        cameraDistance
                    ],
                    fov: 60,
                    near: 0.2,
                    far: cameraDistance * 4,
                }}

                dpr={[1, 2]}

                gl={{
                    antialias: true,
                    alpha: true
                }}

            >

                <ambientLight intensity={0.5} />

                <pointLight
                    position={[10, 10, 10]}
                />


                {/* =================================
                    CAMÉRA ADAPTATIVE
                ================================= */}

                <CameraAdjuster

                    radius={radius}

                />


                {/* =================================
                    CONTRÔLES
                ================================= */}

                <OrbitControls

                    ref={controlsRef}

                    enableZoom={true}

                    enablePan={false}

                    enableRotate={true}

                    // Vitesse de rotation réduite
                    // sur mobile pour un geste
                    // plus précis.

                    rotateSpeed={
                        isMobile
                            ? ROTATE_SPEED_MOBILE
                            : ROTATE_SPEED_DESKTOP
                    }

                    // Verrouillage de la distance :
                    // l'observateur ne peut jamais
                    // pénétrer dans le cercle.

                    minDistance={radius + 2}

                    maxDistance={
                        radius +
                        CAMERA_MARGIN * 4
                    }

                    minPolarAngle={
                        Math.PI / 2 - 0.1
                    }

                    maxPolarAngle={
                        Math.PI / 2 + 0.1
                    }

                    autoRotate={false}

                    autoRotateSpeed={0.5}

                />


                {/* =================================
                    PHOTOS
                ================================= */}

                <GalleryScene

                    photos={photos}

                    radius={radius}

                    onPhotoClick={onPhotoClick}

                    reducedMotion={reducedMotion}

                />

            </Canvas>


            {/* =================================
                FLÈCHE PRÉCÉDENTE
            ================================= */}

            <button
                type="button"
                className="gallery3d-arrow gallery3d-prev"
                onClick={(event) => {
                    event.stopPropagation();
                    navigateGallery(1);
                }}
                aria-label="Photo précédente"
                disabled={photos.length < 2}
            >
                ‹
            </button>


            {/* =================================
                FLÈCHE SUIVANTE
            ================================= */}

            <button
                type="button"
                className="gallery3d-arrow gallery3d-next"
                onClick={(event) => {
                    event.stopPropagation();
                    navigateGallery(-1);
                }}
                aria-label="Photo suivante"
                disabled={photos.length < 2}
            >
                ›
            </button>


        </div>
    );
}

export default Gallery3D;