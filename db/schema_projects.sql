-- ═══════════════════════════════════════════════════════════
--  NERO BLANKA DESIGN — Table Projets & Photos
--  À coller dans cPanel > phpMyAdmin > onglet SQL
--  Compatible MySQL 5.7+ / MariaDB 10.3+
--  À exécuter APRÈS schema.sql (submissions + analytics)
-- ═══════════════════════════════════════════════════════════

-- ─────────────────────────────────────────
--  1. TABLE PROJETS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `projects` (
  `id`               VARCHAR(20)   NOT NULL                        COMMENT 'Identifiant unique : p1, p2, etc.',
  `num`              VARCHAR(10)   NOT NULL                        COMMENT 'Numéro affiché : 001, 002, etc.',
  `sort_order`       TINYINT UNSIGNED NOT NULL DEFAULT 0           COMMENT 'Ordre d''affichage (0 = premier)',
  `title`            VARCHAR(200)  NOT NULL,
  `category`         VARCHAR(50)   NOT NULL DEFAULT ''             COMMENT 'Slug interne : branding, 3d, ia, print',
  `category_display` VARCHAR(100)  NOT NULL DEFAULT ''             COMMENT 'Affiché sur le site',
  `tags`             VARCHAR(500)  DEFAULT NULL                    COMMENT 'Valeurs séparées par virgule',
  `tools`            VARCHAR(500)  DEFAULT NULL                    COMMENT 'Valeurs séparées par virgule',
  `date`             VARCHAR(10)   NOT NULL DEFAULT '2025',
  `description`      TEXT          DEFAULT NULL,
  `challenge`        TEXT          DEFAULT NULL,
  `solution`         TEXT          DEFAULT NULL,
  `result`           TEXT          DEFAULT NULL,
  `hero_type`        ENUM('logo','3d','ia','print','wide','ai3d') NOT NULL DEFAULT 'logo',
  `hero_class`       ENUM('pv-dark','pv-light','pv-gray')         NOT NULL DEFAULT 'pv-dark',
  `is_published`     TINYINT(1)    NOT NULL DEFAULT 1              COMMENT '1 = visible, 0 = masqué',
  `created_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_projects_sort`      (`sort_order`),
  INDEX `idx_projects_published` (`is_published`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
--  2. TABLE PHOTOS PROJETS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS `project_photos` (
  `id`         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `project_id` VARCHAR(20)   NOT NULL,
  `photo_type` VARCHAR(20)   NOT NULL                COMMENT 'hero | showcase | mock1 .. mock6',
  `file_path`  VARCHAR(500)  DEFAULT NULL            COMMENT 'Chemin relatif depuis public_html (ex: uploads/p1_hero.jpg)',
  `created_at` DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_project_photo` (`project_id`, `photo_type`),
  CONSTRAINT `fk_pp_project`
    FOREIGN KEY (`project_id`) REFERENCES `projects` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────
--  3. DONNÉES INITIALES — 6 projets
--     (Modifier directement les valeurs ici ou via l'admin)
-- ─────────────────────────────────────────
INSERT INTO `projects`
  (`id`, `num`, `sort_order`, `title`, `category`, `category_display`, `tags`, `tools`, `date`,
   `description`, `challenge`, `solution`, `result`, `hero_type`, `hero_class`, `is_published`)
VALUES

-- ── Projet 001 — Identité Visuelle
('p1', '001', 1,
 'Identité Visuelle Complète',
 'branding', 'Branding',
 'Logo, Charte, Print',
 'Adobe Illustrator, Adobe InDesign, Photoshop',
 '2025',
 'Logotype, palette chromatique, typographie et système visuel complet — conçus pour être reconnaissables instantanément, du badge au panneau d''affichage.',
 'Créer une identité mémorable et intemporelle, aussi efficace en noir et blanc qu''en couleur, adaptable à tous les formats.',
 'Un logotype modulaire construit sur une grille stricte, déclinable sans perte de lisibilité — validé au premier jet.',
 NULL,
 'logo', 'pv-dark', 1),

-- ── Projet 002 — 3D
('p2', '002', 2,
 'Visualisation de Marque 3D',
 '3d', '3D',
 'Modélisation, Rendu, Mockup',
 'Blender 3D, Photoshop',
 '2025',
 'Rendus 3D photoréalistes et mockups produit qui vendent l''identité de marque avant même la mise en production — éclairages, matériaux, mise en scène.',
 'Donner vie à une identité dans l''espace tridimensionnel avec des matériaux et éclairages crédibles, sur tous les supports.',
 'Un pipeline de production 3D optimisé sous Blender : du modèle brut aux rendus finaux retouchés, adaptés à chaque format.',
 NULL,
 '3d', 'pv-gray', 1),

-- ── Projet 003 — IA Générative
('p3', '003', 3,
 'Direction Artistique IA',
 'ia', 'IA Générative',
 'Midjourney, Workflow, Direction artistique',
 'Flux 2 Pro, Midjourney, Kling 3.1, Photoshop',
 '2025',
 'Séries de visuels générés par IA avec une direction artistique rigoureuse — chaque image reste alignée sur la charte et l''identité de la marque.',
 'Garantir une cohérence de marque forte dans une production à grande vitesse générée par intelligence artificielle.',
 'Un système de prompts structurés (Flux 2 Pro, Midjourney, Kling 3.1) et une curation sélective qui garantissent qualité et cohérence éditoriale.',
 NULL,
 'ia', 'pv-dark', 1),

-- ── Projet 004 — Print & Digital
('p4', '004', 4,
 'Supports Print & Digital',
 'print', 'Print',
 'Carte de visite, Letterhead, Réseaux',
 'Adobe InDesign, Illustrator, Photoshop',
 '2024',
 'Cartes de visite, letterhead, templates réseaux sociaux — tous les supports de communication unifiés autour d''une identité cohérente du print au pixel.',
 'Décliner une identité sur une gamme complète de supports très différents sans jamais perdre la cohérence visuelle.',
 'Un système de grilles et gabarits réutilisables sous InDesign, garantissant la cohérence et la rapidité de production.',
 NULL,
 'print', 'pv-light', 1),

-- ── Projet 005 — Brand Identity System (projet phare)
('p5', '005', 5,
 'Brand Identity System',
 'branding', 'Branding · Design System',
 'Logotype, Charte graphique, Design System, Figma, Print & Digital',
 'Adobe Illustrator, Figma, Adobe InDesign, Photoshop',
 '2026',
 'La construction complète de l''identité Nero Blanka — du naming à la charte graphique, en passant par le système de design, les déclinaisons print et digital, et les guidelines d''utilisation. Un projet fondateur, conçu pour incarner une philosophie autant qu''une esthétique.',
 'Créer un système d''identité qui incarne la philosophie Nero/Blanka — contraste absolu, intemporalité, universalité — applicable de la carte de visite au format 80×120, en noir et blanc comme en couleur, en Algérie comme à l''international.',
 'Un logotype modulaire construit sur grille, une palette de 4 couleurs (Nero #0A0A0A, Blanka #FFFFFF, Gris #888780, Perle #E8E7E2), une typographie unique — Montserrat — et un design system documenté sous Figma avec tokens et composants réutilisables.',
 'Une identité immédiatement reconnaissable. Cohérente sur tous les supports, en noir ou en couleur, du badge au panneau d''affichage — validée au premier jet, déployée sur l''ensemble des outils de communication du studio.',
 'wide', 'pv-dark', 1),

-- ── Projet 006 — Fusion 3D & IA
('p6', '006', 6,
 'Fusion 3D & Intelligence Artificielle',
 '3d-ia', '3D + IA',
 '3D, IA, Expérimental',
 'Blender 3D, Flux 2 Pro, Kling 3.1, Photoshop',
 '2025',
 'Hybridation du pipeline 3D et de l''IA générative pour produire des visuels impossibles à réaliser par les méthodes traditionnelles.',
 'Équilibrer la précision du 3D et l''organicité de l''IA pour obtenir des visuels hybrides cohérents et identitairement forts.',
 'Un workflow itératif : modélisation Blender → génération Flux 2 Pro / Kling 3.1 → retouche Photoshop — pour harmoniser les deux univers.',
 NULL,
 'ai3d', 'pv-gray', 1);

-- ─────────────────────────────────────────
--  4. VÉRIFICATION
-- ─────────────────────────────────────────
-- SELECT id, num, title, hero_type, is_published FROM projects ORDER BY sort_order;
