<?php
/**
 * NERO BLANKA — Sitemap endpoint
 * Sert le sitemap statique curaté (sitemap.xml), source unique de vérité.
 * L'ancien générateur produisait une liste incomplète et des URLs sans www :
 * il pouvait écraser le sitemap valide s'il était appelé depuis l'admin.
 */
header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

$file = dirname(__DIR__) . '/sitemap.xml';
if (!is_file($file) || !is_readable($file)) {
    http_response_code(500);
    echo 'Sitemap indisponible';
    exit;
}

readfile($file);
