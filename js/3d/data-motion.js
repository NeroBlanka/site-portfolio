/* =========================================================
   AJOUT — dossier « motion video (2) »
   39 visuels (9 séries) + 7 films. Chargé APRÈS data.js /
   data-fonds.js, AVANT app.js et fonds.js. Fonctionne sur les
   deux pages : il alimente PORTFOLIO s'il est présent, FONDS
   s'il est présent, et expose toujours MOTION_DATA.
   ========================================================= */
(function () {
  "use strict";

  var SOURCE = {"president-mascotte":["1b72a926-090d-476c-b68a-6622c54b7a63.png","1eb2f32a-73e8-4def-9154-0fa27e971c80.png","3398b618-f2bd-49cc-a535-b644c14ea48b.png","883d09cb-ecdb-4b13-88be-acb2a49329a4.jpeg","8a156c60-72cb-4585-8ac2-52208c3ee969.png","9a170d7c-11ef-4e38-be67-72489040da2f.png","bc9a6d18-da60-4c19-9559-fab60311c5c3.png","eacb1dab-4d25-48d9-9652-f0461e793a5e.png","freepik__un-visuel-3d-cartoon-stylis-style-pixar-la-mascott__34805.png","freepik__une-scne-cartoon-3d-lumineuse-et-raliste-reprsenta__48341.png"],"president-campagne":["magnifics_upscale-agSbxxc8UChRlb726CgG-freepik__publicit-ultra-raliste-en-mode-food-porn-premiumun__50905.png","magnifics_upscale-sQRof98LQ8UrWas6UveJ-freepik__ultrarealistic-commercial-photo-8k-premium-adverti__52760.png","thumbnail_image001.png"],"lesieur-yummy":["BOUTEIL SAUCE LESSIEUR 3.png","BOUTEIL SAUCE LESSIEUR 4.png","BOUTEIL SAUCE LESSIEUR 5.png","BOUTEIL SAUCE LESSIEUR 6.png","BOUTEIL SAUCE LESSIEUR 7.png","BOUTEIL SAUCE LESSIEUR 8.png"],"lesieur-900":["NEW BOUTEIL 4 SAUCE LESIEUR  11.png","NEW BOUTEIL 4 SAUCE LESIEUR  66.png","NEW BOUTEIL 4 SAUCE LESIEUR  67.png","NEW-BOUTEIL-4-SAUCE-LESIEUR--86.png"],"lesieur-saucy":["RENDU NEW BOUTEIL SAUCE LESSIEUR 12.png","bouteille sauce lessieur new2 -8.png"],"lesieur-500":["realiste BOUTEILLE SAUCE HUIL D'OLIVES LESSIEUR 500ML.png","realiste BOUTEILLE SAUCE MOUTARDS LESSIEUR 500ML.png","realiste BOUTEILLE SAUCE percile LESSIEUR 500ML.png","realiste BOUTEILLE SAUCE CRUDITER LESSIEUR 500ML.png","realiste 2 BOUTEILLE SAUCE CRUDITER LESSIEUR 500ML.png","realiste 3 BOUTEILLE SAUCE CRUDITER LESSIEUR 500ML.png"],"lesieur-moutarde":["moutarde lesieur 810g fr.png","pot-lesieur-236g-3-nouveaux-pack-36.png"],"nenia-panoramas":["Nadir_Image_22_2155a339-d6e1-418d-a996-466902acdd37_a78ff11f-0906-4b04-a87d-009d95bc73d0.png","Nadir_Image_22_2155a339-d6e1-418d-a996-466902acdd37_bc402523-7e25-4bac-977e-9784ae2115fd.png","Nadir_Image_22_2155a339-d6e1-418d-a996-466902acdd37_fa16205f-7ed5-4d1b-bc8e-056e91ac20b8.png"],"nenia-scenes":["freepik__scne-cartoon-3d-stylise-style-pixar-trois-personna__48160.png","freepik__scne-cartoon-3d-stylise-style-pixar-trois-personna__88834.png","freepik__scne-cartoon-3d-stylise-style-pixar-trois-personna__88835.png"]};

  var PROJECTS = [
 {
  "id": "president-mascotte",
  "title": "Président",
  "subtitle": "Mascotte 3D",
  "client": "Président",
  "cat": "product",
  "year": "2025",
  "tint": "#C8102E",
  "blurb": "Le personnage Président en volume : atelier, ferme, reversement du lait. Six décors, un seul modèle, la même bonhomie.",
  "brand": "Président",
  "series": [
   "president-mascotte"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/president-mascotte-01-t.webp",
    "f": "assets/3d/all/full/president-mascotte-01.webp",
    "w": 4800,
    "h": 3584
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-02-t.webp",
    "f": "assets/3d/all/full/president-mascotte-02.webp",
    "w": 4800,
    "h": 3584
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-03-t.webp",
    "f": "assets/3d/all/full/president-mascotte-03.webp",
    "w": 4800,
    "h": 3584
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-04-t.webp",
    "f": "assets/3d/all/full/president-mascotte-04.webp",
    "w": 4096,
    "h": 3072
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-05-t.webp",
    "f": "assets/3d/all/full/president-mascotte-05.webp",
    "w": 4800,
    "h": 3584
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-06-t.webp",
    "f": "assets/3d/all/full/president-mascotte-06.webp",
    "w": 4800,
    "h": 3584
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-07-t.webp",
    "f": "assets/3d/all/full/president-mascotte-07.webp",
    "w": 1184,
    "h": 864
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-08-t.webp",
    "f": "assets/3d/all/full/president-mascotte-08.webp",
    "w": 4800,
    "h": 3584
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-09-t.webp",
    "f": "assets/3d/all/full/president-mascotte-09.webp",
    "w": 1024,
    "h": 1024
   },
   {
    "t": "assets/3d/all/thumb/president-mascotte-10-t.webp",
    "f": "assets/3d/all/full/president-mascotte-10.webp",
    "w": 1024,
    "h": 1024
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/president-mascotte-01-t.webp",
   "f": "assets/3d/all/full/president-mascotte-01.webp",
   "w": 4800,
   "h": 3584
  },
  "fresh": true
 },
 {
  "id": "president-campagne",
  "title": "Président",
  "subtitle": "Campagne presse",
  "client": "Président",
  "cat": "product",
  "year": "2025",
  "tint": "#C8102E",
  "blurb": "Trois images de campagne : la table familiale, le partage d'un sandwich, l'affiche d'automne. La marque passe du produit au geste.",
  "brand": "Président",
  "series": [
   "president-campagne"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/president-campagne-01-t.webp",
    "f": "assets/3d/all/full/president-campagne-01.webp",
    "w": 4736,
    "h": 3456
   },
   {
    "t": "assets/3d/all/thumb/president-campagne-02-t.webp",
    "f": "assets/3d/all/full/president-campagne-02.webp",
    "w": 4992,
    "h": 3328
   },
   {
    "t": "assets/3d/all/thumb/president-campagne-03-t.webp",
    "f": "assets/3d/all/full/president-campagne-03.webp",
    "w": 1021,
    "h": 1020
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/president-campagne-01-t.webp",
   "f": "assets/3d/all/full/president-campagne-01.webp",
   "w": 4736,
   "h": 3456
  },
  "fresh": true
 },
 {
  "id": "lesieur-yummy",
  "title": "Lesieur",
  "subtitle": "Yummy",
  "client": "Lesieur",
  "cat": "product",
  "year": "2022",
  "tint": "#0E6B3A",
  "blurb": "La bouteille Yummy déclinée sur six fonds : vert, rouge, crème, jaune, violet, argent. Un exercice de gamme, pas de décor.",
  "brand": "Lesieur",
  "series": [
   "lesieur-yummy"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/lesieur-yummy-01-t.webp",
    "f": "assets/3d/all/full/lesieur-yummy-01.webp",
    "w": 1080,
    "h": 1920
   },
   {
    "t": "assets/3d/all/thumb/lesieur-yummy-02-t.webp",
    "f": "assets/3d/all/full/lesieur-yummy-02.webp",
    "w": 1080,
    "h": 1920
   },
   {
    "t": "assets/3d/all/thumb/lesieur-yummy-03-t.webp",
    "f": "assets/3d/all/full/lesieur-yummy-03.webp",
    "w": 1080,
    "h": 1920
   },
   {
    "t": "assets/3d/all/thumb/lesieur-yummy-04-t.webp",
    "f": "assets/3d/all/full/lesieur-yummy-04.webp",
    "w": 1080,
    "h": 1920
   },
   {
    "t": "assets/3d/all/thumb/lesieur-yummy-05-t.webp",
    "f": "assets/3d/all/full/lesieur-yummy-05.webp",
    "w": 1080,
    "h": 1920
   },
   {
    "t": "assets/3d/all/thumb/lesieur-yummy-06-t.webp",
    "f": "assets/3d/all/full/lesieur-yummy-06.webp",
    "w": 1080,
    "h": 1920
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/lesieur-yummy-01-t.webp",
   "f": "assets/3d/all/full/lesieur-yummy-01.webp",
   "w": 1080,
   "h": 1920
  },
  "fresh": true
 },
 {
  "id": "lesieur-900",
  "title": "Lesieur",
  "subtitle": "Bouteilles 900 g",
  "client": "Lesieur",
  "cat": "product",
  "year": "2022–23",
  "tint": "#0E6B3A",
  "blurb": "Les sauces en bouteille souple : trio barbecue–mayonnaise–algérienne, puis les formats deux et quatre unités sur fond neutre.",
  "brand": "Lesieur",
  "series": [
   "lesieur-900"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/lesieur-900-01-t.webp",
    "f": "assets/3d/all/full/lesieur-900-01.webp",
    "w": 2560,
    "h": 1440
   },
   {
    "t": "assets/3d/all/thumb/lesieur-900-02-t.webp",
    "f": "assets/3d/all/full/lesieur-900-02.webp",
    "w": 2560,
    "h": 1440
   },
   {
    "t": "assets/3d/all/thumb/lesieur-900-03-t.webp",
    "f": "assets/3d/all/full/lesieur-900-03.webp",
    "w": 2560,
    "h": 1440
   },
   {
    "t": "assets/3d/all/thumb/lesieur-900-04-t.webp",
    "f": "assets/3d/all/full/lesieur-900-04.webp",
    "w": 2560,
    "h": 1440
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/lesieur-900-01-t.webp",
   "f": "assets/3d/all/full/lesieur-900-01.webp",
   "w": 2560,
   "h": 1440
  },
  "fresh": true
 },
 {
  "id": "lesieur-saucy",
  "title": "Lesieur",
  "subtitle": "Saucy",
  "client": "Lesieur",
  "cat": "product",
  "year": "2022",
  "tint": "#0E6B3A",
  "blurb": "Saucy en verre : étiquettes noires, sauces rouges et claires. Deux vues de gamme, cadrage studio strict.",
  "brand": "Lesieur",
  "series": [
   "lesieur-saucy"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/lesieur-saucy-01-t.webp",
    "f": "assets/3d/all/full/lesieur-saucy-01.webp",
    "w": 2560,
    "h": 1440
   },
   {
    "t": "assets/3d/all/thumb/lesieur-saucy-02-t.webp",
    "f": "assets/3d/all/full/lesieur-saucy-02.webp",
    "w": 2560,
    "h": 1440
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/lesieur-saucy-01-t.webp",
   "f": "assets/3d/all/full/lesieur-saucy-01.webp",
   "w": 2560,
   "h": 1440
  },
  "fresh": true
 },
 {
  "id": "lesieur-500",
  "title": "Lesieur",
  "subtitle": "Gammes 500 ml",
  "client": "Lesieur",
  "cat": "product",
  "year": "2021",
  "tint": "#0E6B3A",
  "blurb": "Six bouteilles 500 ml rendues en 7680 px : huile d'olive, moutarde, persil, crudités. Fond gris, ombre portée unique.",
  "brand": "Lesieur",
  "series": [
   "lesieur-500"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/lesieur-500-01-t.webp",
    "f": "assets/3d/all/full/lesieur-500-01.webp",
    "w": 7680,
    "h": 4320
   },
   {
    "t": "assets/3d/all/thumb/lesieur-500-02-t.webp",
    "f": "assets/3d/all/full/lesieur-500-02.webp",
    "w": 7680,
    "h": 4320
   },
   {
    "t": "assets/3d/all/thumb/lesieur-500-03-t.webp",
    "f": "assets/3d/all/full/lesieur-500-03.webp",
    "w": 7680,
    "h": 4320
   },
   {
    "t": "assets/3d/all/thumb/lesieur-500-04-t.webp",
    "f": "assets/3d/all/full/lesieur-500-04.webp",
    "w": 7680,
    "h": 4320
   },
   {
    "t": "assets/3d/all/thumb/lesieur-500-05-t.webp",
    "f": "assets/3d/all/full/lesieur-500-05.webp",
    "w": 7680,
    "h": 4320
   },
   {
    "t": "assets/3d/all/thumb/lesieur-500-06-t.webp",
    "f": "assets/3d/all/full/lesieur-500-06.webp",
    "w": 7680,
    "h": 4320
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/lesieur-500-01-t.webp",
   "f": "assets/3d/all/full/lesieur-500-01.webp",
   "w": 7680,
   "h": 4320
  },
  "fresh": true
 },
 {
  "id": "lesieur-moutarde",
  "title": "Lesieur",
  "subtitle": "Moutarde & packs",
  "client": "Lesieur",
  "cat": "product",
  "year": "2025",
  "tint": "#0E6B3A",
  "blurb": "Le pot de moutarde à l'ancienne en gros plan, puis le pack de quatre déclinaisons. Le produit seul, sans mise en scène.",
  "brand": "Lesieur",
  "series": [
   "lesieur-moutarde"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/lesieur-moutarde-01-t.webp",
    "f": "assets/3d/all/full/lesieur-moutarde-01.webp",
    "w": 4000,
    "h": 4000
   },
   {
    "t": "assets/3d/all/thumb/lesieur-moutarde-02-t.webp",
    "f": "assets/3d/all/full/lesieur-moutarde-02.webp",
    "w": 4608,
    "h": 3584
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/lesieur-moutarde-01-t.webp",
   "f": "assets/3d/all/full/lesieur-moutarde-01.webp",
   "w": 4000,
   "h": 4000
  },
  "fresh": true
 },
 {
  "id": "nenia-panoramas",
  "title": "Nenia",
  "subtitle": "Univers 3D",
  "client": "Nenia",
  "cat": "exploration",
  "year": "2025",
  "tint": "#8B5E8B",
  "blurb": "Trois panoramas d'un même village pastel : châteaux, collines, rivières. Des décors larges pensés pour être recadrés.",
  "brand": "Nenia",
  "series": [
   "nenia-panoramas"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/nenia-panoramas-01-t.webp",
    "f": "assets/3d/all/full/nenia-panoramas-01.webp",
    "w": 6336,
    "h": 2688
   },
   {
    "t": "assets/3d/all/thumb/nenia-panoramas-02-t.webp",
    "f": "assets/3d/all/full/nenia-panoramas-02.webp",
    "w": 6336,
    "h": 2688
   },
   {
    "t": "assets/3d/all/thumb/nenia-panoramas-03-t.webp",
    "f": "assets/3d/all/full/nenia-panoramas-03.webp",
    "w": 6336,
    "h": 2688
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/nenia-panoramas-01-t.webp",
   "f": "assets/3d/all/full/nenia-panoramas-01.webp",
   "w": 6336,
   "h": 2688
  },
  "fresh": true
 },
 {
  "id": "nenia-scenes",
  "title": "Nenia",
  "subtitle": "Personnages",
  "client": "Nenia",
  "cat": "exploration",
  "year": "2025",
  "tint": "#8B5E8B",
  "blurb": "Le personnage Nenia entouré d'enfants : cour d'école, billes, terrain de jeu. Trois mises en situation pour un même modèle.",
  "brand": "Nenia",
  "series": [
   "nenia-scenes"
  ],
  "images": [
   {
    "t": "assets/3d/all/thumb/nenia-scenes-01-t.webp",
    "f": "assets/3d/all/full/nenia-scenes-01.webp",
    "w": 1184,
    "h": 864
   },
   {
    "t": "assets/3d/all/thumb/nenia-scenes-02-t.webp",
    "f": "assets/3d/all/full/nenia-scenes-02.webp",
    "w": 1024,
    "h": 1024
   },
   {
    "t": "assets/3d/all/thumb/nenia-scenes-03-t.webp",
    "f": "assets/3d/all/full/nenia-scenes-03.webp",
    "w": 1184,
    "h": 864
   }
  ],
  "cover": {
   "t": "assets/3d/all/thumb/nenia-scenes-01-t.webp",
   "f": "assets/3d/all/full/nenia-scenes-01.webp",
   "w": 1184,
   "h": 864
  },
  "fresh": true
 },
 {
  "id": "lesieur-teaser",
  "title": "Lesieur",
  "subtitle": "Teaser 6 s",
  "client": "Lesieur",
  "cat": "animation",
  "year": "2023",
  "tint": "#0E6B3A",
  "blurb": "Un plan unique, fond vert, un mot en arabe qui se forme puis la bouteille. Six secondes, aucune coupe.",
  "brand": "Lesieur",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/lesieur-teaser.webp",
    "f": "assets/3d/video/poster/lesieur-teaser.webp",
    "w": 1280,
    "h": 720
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/lesieur-teaser.webp",
   "f": "assets/3d/video/poster/lesieur-teaser.webp",
   "w": 1280,
   "h": 720
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/lesieur-teaser.mp4",
   "poster": "assets/3d/video/poster/lesieur-teaser.webp",
   "dur": 5.97,
   "w": 1920,
   "h": 1080,
   "size": 0.3,
   "source": "Animation Sauce Lesieur (1).mp4"
  }
 },
 {
  "id": "lesieur-ramadan-pot",
  "title": "Lesieur",
  "subtitle": "Ramadan — pots",
  "client": "Lesieur",
  "cat": "animation",
  "year": "2024",
  "tint": "#0E6B3A",
  "blurb": "Les pots de mayonnaise sur un ciel de nuit, croissant et texte « Ramadan Karim ». La promo tient dans le cadre.",
  "brand": "Lesieur",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/lesieur-ramadan-pot.webp",
    "f": "assets/3d/video/poster/lesieur-ramadan-pot.webp",
    "w": 1280,
    "h": 720
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/lesieur-ramadan-pot.webp",
   "f": "assets/3d/video/poster/lesieur-ramadan-pot.webp",
   "w": 1280,
   "h": 720
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/lesieur-ramadan-pot.mp4",
   "poster": "assets/3d/video/poster/lesieur-ramadan-pot.webp",
   "dur": 5.67,
   "w": 1920,
   "h": 1080,
   "size": 0.8,
   "source": "animation pot lesieur ramdan 2024_1_1.mp4"
  }
 },
 {
  "id": "lesieur-ramadan-huiles",
  "title": "Lesieur",
  "subtitle": "Ramadan — huiles",
  "client": "Lesieur",
  "cat": "animation",
  "year": "2024",
  "tint": "#0E6B3A",
  "blurb": "Même décor, autre gamme : les huiles et vinaigres remplacent les pots. Le texte arrive en deux temps.",
  "brand": "Lesieur",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/lesieur-ramadan-huiles.webp",
    "f": "assets/3d/video/poster/lesieur-ramadan-huiles.webp",
    "w": 1280,
    "h": 720
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/lesieur-ramadan-huiles.webp",
   "f": "assets/3d/video/poster/lesieur-ramadan-huiles.webp",
   "w": 1280,
   "h": 720
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/lesieur-ramadan-huiles.mp4",
   "poster": "assets/3d/video/poster/lesieur-ramadan-huiles.webp",
   "dur": 5.67,
   "w": 1920,
   "h": 1080,
   "size": 0.8,
   "source": "animation sauce salade lesieur ramdan 2024 2.mp4"
  }
 },
 {
  "id": "nenia-generique",
  "title": "Nenia",
  "subtitle": "Générique",
  "client": "Nenia",
  "cat": "animation",
  "year": "2025",
  "tint": "#8B5E8B",
  "blurb": "Un générique de cinq secondes : le logo se forme dans une forêt lumineuse, les personnages apparaissent autour.",
  "brand": "Nenia",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/nenia-generique.webp",
    "f": "assets/3d/video/poster/nenia-generique.webp",
    "w": 1280,
    "h": 716
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/nenia-generique.webp",
   "f": "assets/3d/video/poster/nenia-generique.webp",
   "w": 1280,
   "h": 716
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/nenia-generique.mp4",
   "poster": "assets/3d/video/poster/nenia-generique.webp",
   "dur": 5.09,
   "w": 1924,
   "h": 1076,
   "size": 1.5,
   "source": "kling_20251126_Image_to_Video_The_logo_g_5158_0.mp4"
  }
 },
 {
  "id": "afia-logo",
  "title": "Afia",
  "subtitle": "Logo animé",
  "client": "Afia",
  "cat": "animation",
  "year": "2025",
  "tint": "#1E7A46",
  "blurb": "Animation de logo verticale : tracé lumineux, révélation du cœur Afia sur fond vert. Format story.",
  "brand": "Afia",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/afia-logo.webp",
    "f": "assets/3d/video/poster/afia-logo.webp",
    "w": 1280,
    "h": 2276
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/afia-logo.webp",
   "f": "assets/3d/video/poster/afia-logo.webp",
   "w": 1280,
   "h": 2276
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/afia-logo.mp4",
   "poster": "assets/3d/video/poster/afia-logo.webp",
   "dur": 5.01,
   "w": 1080,
   "h": 1920,
   "size": 0.2,
   "source": "logo afia animation digital_3_1.mp4"
  }
 },
 {
  "id": "lesieur-newsletter",
  "title": "Lesieur",
  "subtitle": "Newsletter Ramadan",
  "client": "Lesieur",
  "cat": "animation",
  "year": "2024",
  "tint": "#0E6B3A",
  "blurb": "Un montage en trois volets — promo, jeu digital, plan média — pensé pour un écran large ou une newsletter vidéo.",
  "brand": "Lesieur",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/lesieur-newsletter.webp",
    "f": "assets/3d/video/poster/lesieur-newsletter.webp",
    "w": 1280,
    "h": 482
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/lesieur-newsletter.webp",
   "f": "assets/3d/video/poster/lesieur-newsletter.webp",
   "w": 1280,
   "h": 482
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/lesieur-newsletter.mp4",
   "poster": "assets/3d/video/poster/lesieur-newsletter.webp",
   "dur": 9.98,
   "w": 5098,
   "h": 1920,
   "size": 2.4,
   "source": "ramadan newsletter 2.mp4"
  }
 },
 {
  "id": "lactel-teasing",
  "title": "Lactel",
  "subtitle": "Teasing 15 s",
  "client": "Lactel",
  "cat": "animation",
  "year": "2025",
  "tint": "#1D4ED8",
  "blurb": "Quinze secondes verticales : le logo Lactel se dessine, la promesse arrive en arabe. Format réseaux sociaux.",
  "brand": "Lactel",
  "series": [],
  "images": [
   {
    "t": "assets/3d/video/poster/lactel-teasing.webp",
    "f": "assets/3d/video/poster/lactel-teasing.webp",
    "w": 1280,
    "h": 2276
   }
  ],
  "cover": {
   "t": "assets/3d/video/poster/lactel-teasing.webp",
   "f": "assets/3d/video/poster/lactel-teasing.webp",
   "w": 1280,
   "h": 2276
  },
  "fresh": true,
  "video": {
   "mp4": "assets/3d/video/clip/lactel-teasing.mp4",
   "poster": "assets/3d/video/poster/lactel-teasing.webp",
   "dur": 15.04,
   "w": 1080,
   "h": 1920,
   "size": 0.7,
   "source": "teasing lactel animation 4.mp4"
  }
 }
];

  var SERIES = PROJECTS
    .filter(function (p) { return p.series.length; })
    .map(function (p) {
      return {
        id: p.id,
        title: p.title,
        sub: p.subtitle,
        cat: p.cat,
        year: p.year,
        brand: p.brand,
        blurb: p.blurb,
        fresh: true,
        items: p.images.map(function (im, i) {
          return { n: SOURCE[p.id][i], status: "pub", t: im.t, f: im.f, w: im.w, h: im.h };
        })
      };
    });

  var VIDEOS = PROJECTS
    .filter(function (p) { return p.video; })
    .map(function (p) {
      return {
        id: p.id, title: p.title, sub: p.subtitle, cat: p.cat, year: p.year,
        brand: p.brand, blurb: p.blurb, fresh: true, video: p.video,
        items: p.images.map(function (im) {
          return { n: "affiche — " + p.video.source, status: "pub", t: im.t, f: im.f, w: im.w, h: im.h };
        })
      };
    });

  window.MOTION_DATA = { projects: PROJECTS, series: SERIES, videos: VIDEOS };

  var P = window.PORTFOLIO;
  if (P) {
    P.cats.animation = "Motion";
    PROJECTS.forEach(function (p) { P.projects.push(p); });
    P.meta.projects = P.projects.length;
  }

  var F = window.FONDS;
  if (F) {
    // les films ne comptent pas comme des rendus : ils ont leur propre bloc
    SERIES.forEach(function (s) { F.series.push(s); });
    F.meta.total = F.series.reduce(function (n, s) { return n + s.items.length; }, 0);
    F.meta.series = F.series.length;
    F.meta.added = "2026-11-04";
    F.meta.brands = Object.keys(
      F.series.reduce(function (m, s) { m[s.brand] = 1; return m; }, {})
    ).length;
  }
})();
