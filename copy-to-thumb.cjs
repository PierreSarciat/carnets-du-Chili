const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------
const CONFIG = {
  // Chemin absolu vers le dossier racine des images
  rootDir: path.join(__dirname, 'public/assets/images'),

  // Largeur maximale des miniatures (en pixels)
  thumbWidth: 600,

  // Qualité WebP (0 à 100)
  webpQuality: 80,

  // Extensions de fichiers image acceptées
  allowedExtensions: /\.(jpe?g|png|webp|tiff?|avif)$/i,

  // Si true, régénère les miniatures même si elles existent déjà.
  // Si false, saute les fichiers dont la miniature est déjà présente.
  overwrite: false,
};

// ---------------------------------------------------------------------------
// Traitement d'une région
// ---------------------------------------------------------------------------
async function processRegion(region) {
  const fullDir = path.join(CONFIG.rootDir, region, 'full');
  const thumbDir = path.join(CONFIG.rootDir, region, 'thumb');

  // Vérifier que le dossier /full existe
  if (!fs.existsSync(fullDir)) {
    return { region, generated: 0, skipped: 0, failed: 0, missingFullDir: true };
  }

  // Créer le dossier /thumb s'il n'existe pas
  if (!fs.existsSync(thumbDir)) {
    fs.mkdirSync(thumbDir, { recursive: true });
  }

  const files = fs.readdirSync(fullDir).filter((file) =>
    CONFIG.allowedExtensions.test(file)
  );

  const stats = { region, generated: 0, skipped: 0, failed: 0 };

  for (const file of files) {
    const inputPath = path.join(fullDir, file);
    const basename = path.parse(file).name;
    const outputPath = path.join(thumbDir, `${basename}.webp`);

    // Ignorer les miniatures déjà générées si overwrite est désactivé
    if (!CONFIG.overwrite && fs.existsSync(outputPath)) {
      stats.skipped++;
      continue;
    }

    try {
     await sharp(inputPath)
  .autoOrient()
  .resize({
    width: CONFIG.thumbWidth,
    withoutEnlargement: true
  })
  .webp({
    quality: CONFIG.webpQuality
  })
  .toFile(outputPath);

      stats.generated++;
      console.log(`OK      ${region}/${file} -> thumb/${basename}.webp`);
    } catch (error) {
      stats.failed++;
      console.error(`ERREUR  ${region}/${file} : ${error.message}`);
    }
  }

  return stats;
}

// ---------------------------------------------------------------------------
// Programme principal
// ---------------------------------------------------------------------------

processRegion('torresdelpaine')
  .then((stats) => {
    console.log('\n----- Résumé -----');
    console.log(
      `${stats.region} : ${stats.generated} générée(s), ${stats.skipped} ignorée(s), ${stats.failed} en échec`
    );
  })
  .catch((error) => {
    console.error(`Échec du script : ${error.message}`);
    process.exit(1);
  });