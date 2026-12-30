# Allshots (nom provisoire)

Pour tout événement (mariage, anniversaire, voyage, soirée…) : les invités scannent un QR code, leurs photos s'affichent en direct sur grand écran, l'organisateur télécharge tout.

## Essayer en local, sans Supabase ni R2
```
npm install
npm run dev
```
Ouvre http://localhost:3000. Tout va dans `.data/` (avec les variables `R2_`, les nouvelles photos vont dans R2). Un téléphone ne pourra pas ouvrir une adresse `localhost` : pour le vrai test, mets en ligne.

## Mettre en ligne
1. Crée un projet Supabase et colle `supabase/schema.sql` dans SQL Editor (la base uniquement).
   Crée un bucket R2 privé, un jeton « Object Read & Write » limité à ce bucket, et cette règle CORS :
   `[{"AllowedOrigins":["https://ton-site"],"AllowedMethods":["GET","PUT"],"AllowedHeaders":["content-type"],"MaxAgeSeconds":3600}]`
2. Pousse ce dossier sur GitHub et importe-le dans Vercel.
3. Ajoute les variables de `.env.example` :
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (clé secrète, jamais de préfixe `NEXT_PUBLIC_`)
   - `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
   - `CRON_SECRET` (un long texte au hasard : sans lui, rien n'est supprimé à expiration) et `DEFAULT_PLAN` (voir `lib/plans.ts`)
   - `CREATE_CODE` (un code à toi, pour que personne d'autre ne crée de soirée)
4. Redéploie, puis crée une soirée de test.

## À tester avant la soirée
- Envoyer 5 photos depuis un iPhone et un Android, en 4G et en wifi.
- Ouvrir le mur sur l'ordinateur branché à la télé, bouton « Plein écran ».
- Masquer une photo, puis télécharger le zip et l'ouvrir.
- Stockage : compte environ 4 Mo par photo (10 Go offerts par R2).

## Où changer quoi
- Nom et limites : `lib/config.ts`
- Offres, quotas et durées de conservation : `lib/plans.ts`
- Couleurs : `app/globals.css`
- Mise en page du mur : `lib/mosaic.ts` (les cases suivent les proportions des photos)
- Base et stockage des fichiers : les interfaces `Db` et `Files` dans `lib/store.ts`

## Bon à savoir
- Le mur se rafraîchit toutes les 8 à 20 secondes (15 à 37 pour l'organisateur, 20 à 50 pour les invités, rien en arrière-plan), sans Supabase Realtime : plus simple et plus solide pour un premier test.
- Vidéos de 2 min et 300 Mo maximum, sans conversion (le format HEVC est refusé). Pas de compte, pas de limite de débit sur les envois.
- Les originaux gardent leurs métadonnées (lieu compris), et toute personne qui a le lien de l'album peut les télécharger.
