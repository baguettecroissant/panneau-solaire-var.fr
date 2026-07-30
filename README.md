# Panneau Solaire Var

Site Rank & Rent photovoltaïque du Var construit avec Astro et Cloudflare Pages.

## Commandes

```bash
npm install
npm test
npm run build
npm run test:dist
npm run preview
```

## Architecture

- 85 dossiers communaux et 85 pages d'intention « installateur »
- 8 guides pratiques
- formulaire qualifiant en quatre étapes
- Pages Function fail-closed : limitation durable → Supabase → distribution optionnelle
- aucun secret dans le dépôt

Le domaine canonique de production est `panneau-solaire-du-var.fr`, enregistré chez OVH et raccordé au projet Cloudflare Pages `panneau-solaire-var`.
