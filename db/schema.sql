-- ═══════════════════════════════════════════════════════════
--  NERO BLANKA DESIGN — Schéma base de données
--  À importer via cPanel > phpMyAdmin > onglet SQL
--  Compatible MySQL 5.7+ / MariaDB 10.3+
-- ═══════════════════════════════════════════════════════════

-- 1. Créer la table des demandes clients
CREATE TABLE IF NOT EXISTS `submissions` (
  `id`           VARCHAR(50)   NOT NULL,
  `created_at`   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `status`       ENUM('nouveau','lu','traite','archive') NOT NULL DEFAULT 'nouveau',
  `name`         VARCHAR(100)  NOT NULL,
  `email`        VARCHAR(254)  NOT NULL,
  `company`      VARCHAR(150)  DEFAULT NULL,
  `project_type` VARCHAR(100)  DEFAULT NULL,
  `message`      TEXT          DEFAULT NULL,
  `files_count`  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `transfer_link` VARCHAR(500)  DEFAULT NULL  COMMENT 'Lien SwissTransfer si fichiers > 500 Mo',
  `ip_hash`      VARCHAR(64)   DEFAULT NULL  COMMENT 'SHA-256 du IP client (anonymisé)',
  PRIMARY KEY (`id`),
  INDEX `idx_status`     (`status`),
  INDEX `idx_created_at` (`created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Table analytics de trafic
CREATE TABLE IF NOT EXISTS `analytics` (
  `id`         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `view_id`    VARCHAR(80)   NOT NULL            COMMENT 'ID unique de la vue (session_id + timestamp)',
  `page`       VARCHAR(255)  NOT NULL DEFAULT '/',
  `referrer`   VARCHAR(255)  DEFAULT NULL        COMMENT 'Domaine référent (pas URL complète)',
  `source`     ENUM('direct','search','social','referral') NOT NULL DEFAULT 'direct',
  `device`     ENUM('desktop','mobile','tablet') NOT NULL DEFAULT 'desktop',
  `session_id` VARCHAR(80)   NOT NULL            COMMENT 'ID de session (sessionStorage, pas de cookie)',
  `duration`   SMALLINT UNSIGNED DEFAULT NULL    COMMENT 'Durée en secondes (mis à jour au beforeunload)',
  `ip_hash`    VARCHAR(64)   DEFAULT NULL        COMMENT 'SHA-256 du IP client (anonymisé)',
  PRIMARY KEY (`id`),
  UNIQUE KEY  `uq_view_id`    (`view_id`),
  INDEX `idx_anl_created_at`  (`created_at` DESC),
  INDEX `idx_anl_session`     (`session_id`),
  INDEX `idx_anl_page`        (`page`),
  INDEX `idx_anl_source`      (`source`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. (Optionnel) Données de test — supprimer avant mise en prod
-- INSERT INTO `submissions` (`id`, `status`, `name`, `email`, `company`, `project_type`, `message`, `files_count`)
-- VALUES ('sub_test_001', 'nouveau', 'Amira Benali', 'amira@startup-dz.com', 'Startup Alger', 'Identité visuelle complète', 'Bonjour, je souhaite une identité visuelle pour ma startup.', 0);
