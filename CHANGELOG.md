# Changelog — Opti-Flux

Historique des corrections et évolutions, par vague de QA. Les versions correspondent aux incréments de `CACHE_NAME` dans `sw.js`.

## v5 — Réparation des données de simulation

- **fix** : ajout d'un outil de réparation du journal de création (onglet Synchro). Les mouvements injectés par le script de simulation (4 mois d'activité) ne comportaient aucune entrée de création (`fromStatus === null`), faussant les compteurs de la Vue journalière. L'outil régénère rétroactivement une entrée de création par palette manquante, datée de sa création réelle.

## v4 — Nommage des palettes

- **feat** : nouveau format d'identifiant de palette `PAL-{CLIENT}-{SÉQUENCE}` (ex. `PAL-ESBE-0048`), remplaçant l'ancien format horodaté en base36 (`PAL-2026-6C5J0T`), peu lisible et peu mémorisable sur le quai.
- Le code client est dérivé automatiquement du premier mot de la destination (5 caractères max, accents supprimés). `GEN` si la destination n'est pas encore renseignée.
- Le numéro séquentiel est réservé de façon atomique via une transaction Firestore (`w7_palseq`) — aucune collision possible même si plusieurs appareils créent une palette au même instant. Les enlèvements multi-références réservent une plage de numéros consécutifs en un seul aller-retour.

## v3 — Persistance hors-ligne (Service Worker)

- **feat** : mise en place d'un Service Worker (`sw.js`) qui met en cache l'app shell (HTML, React, ReactDOM, les 3 SDK Firebase, JsBarcode, polices). L'application reste accessible même après un rechargement de page sans réseau, à condition d'avoir été chargée au moins une fois en ligne.
- **fix** : l'indicateur de connexion (« EN LIGNE » / « HORS LIGNE ») n'était évalué qu'une seule fois au chargement de la page. Ajout d'un suivi en temps réel des événements réseau du navigateur.
- **fix** : incohérence sur l'alerte de saturation de la zone ZD-01 — un `alert()` natif bloquant a été remplacé par le même mécanisme de notification non bloquante utilisé partout ailleurs dans l'application.

## v2 — QA Wave 2 : tablette et timing réseau

- **fix** : remplacement des 4 `window.confirm()` restants (suppression cariste, historique palettes, journal d'opérations, anomalies traitées) par un mécanisme de double confirmation tactile — plus fiable sur tablette/mode kiosque que les boîtes de dialogue natives du navigateur.
- **fix** : timing d'impression des étiquettes. Le composant code-barres (`BC`) expose désormais un signal `onReady`, déclenché par l'événement `onLoad` réel de l'image générée. L'impression attend ce signal au lieu d'un délai fixe arbitraire, avec un garde-fou de 4 secondes en repli si le réseau quai est trop lent pour charger la bibliothèque JsBarcode à temps.
- **feat** : format d'étiquette palette migré de A6 (105×148 mm, pensé pour une imprimante bureau) vers un format thermique 100×150 mm (standard des imprimantes à étiquettes industrielles).

## v1 — Corrections Wave 1 (avant cette session)

- Fermeture des stale closures, protection contre la double soumission tablette (`isProcessing`), persistance du champ `updatedAt`. Voir DAC Annexe I pour le détail méthodologique complet (diagramme d'Ishikawa, légende Wave 1 / Wave 2).
