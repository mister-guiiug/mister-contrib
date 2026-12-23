import { z } from 'zod';

export const JourSchema = z.object({
  date: z.string(),
  count: z.number().nonnegative(),
});

const AnneeSchema = z.object({
  annee: z.number().int(),
  contributions: z.number().nonnegative(),
  depots: z.number().nonnegative(),
  jours: z.array(JourSchema),
});

/**
 * L'année en cours est à la racine : la page d'accueil du compte lit ces mêmes
 * champs. `glissant` et `historique` manquent aux relevés d'avant l'ADR 0015,
 * qu'un service worker peut encore servir.
 */
export const DonneesSchema = AnneeSchema.extend({
  genere: z.string().nullable(),
  partiel: z.boolean().optional(),
  glissant: z
    .object({
      du: z.string(),
      au: z.string(),
      depots: z.number().nonnegative(),
    })
    .optional(),
  historique: z.array(AnneeSchema).default([]),
});

export type Donnees = z.infer<typeof DonneesSchema>;
export type Jour = z.infer<typeof JourSchema>;
