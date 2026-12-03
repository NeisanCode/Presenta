# PresenceQR

Application de gestion des présences des étudiants par **carte scolaire avec code QR**. L'étudiant scanne sa carte au **début** et à la **fin** du cours ; le système enregistre les deux pointages et en déduit sa présence.

> Ce fichier donne le contexte du projet. Il sert de référence à toute personne ou IA qui travaille sur le code.

## Problème

L'appel oral en début de cours fait perdre du temps, génère des erreurs et ne vérifie la présence qu'une seule fois (un étudiant peut répondre puis partir). Le double pointage (début + fin) vérifie la participation réelle.

## Périmètre du MVP

- **Une seule classe, un seul cours** (plusieurs séances possibles).
- Scan du QR avec la **caméra d'un téléphone** (dans le navigateur).
- Enregistrement du pointage **DÉBUT** ou **FIN** en base de données.
- Calcul automatique du statut de présence.
- Une page qui liste les présences de la séance.

**Hors MVP** (plus tard) : connexion/rôles, espace étudiant, espace gestionnaire complet, multi-classes, notifications, statistiques, export, mode hors ligne.

## Stack technique

| Couche | Technologie |
|---|---|
| Back-end | Node.js (API REST) + TypeScript |
| ORM | Drizzle ORM (+ drizzle-kit) |
| Base de données | PostgreSQL |
| Front-end | React.js (Vite) + TypeScript |
| Lecture du QR | Bibliothèque JS dans le navigateur (ex. `html5-qrcode`) |

## Règles métier

| Pointage début | Pointage fin | Statut |
|:-:|:-:|---|
| ✅ | ✅ | `PRESENT` |
| ✅ | ❌ | `DEPART_ANTICIPE` |
| ❌ | ✅ | `ARRIVEE_TARDIVE` |
| ❌ | ❌ | `ABSENT` |

- Un étudiant ne peut avoir qu'**un seul** pointage DÉBUT et **un seul** pointage FIN par séance (doublon refusé avec message « déjà enregistré »).
- Un QR inconnu est refusé.
- L'heure du pointage est générée **côté serveur**.
- Le statut est **calculé** à partir des pointages, jamais saisi à la main.

## Modèle de données

```mermaid
erDiagram
    CLASSE ||--o{ ETUDIANT : regroupe
    CLASSE ||--o{ COURS : suit
    COURS ||--o{ SEANCE : comporte
    ETUDIANT ||--o{ POINTAGE : effectue
    SEANCE ||--o{ POINTAGE : recoit

    CLASSE { uuid id PK
             varchar nom }
    ETUDIANT { uuid id PK
               varchar matricule UK
               varchar nom
               varchar prenom
               varchar code_qr UK
               uuid classe_id FK }
    COURS { uuid id PK
            varchar intitule
            uuid classe_id FK }
    SEANCE { uuid id PK
             uuid cours_id FK
             timestamptz heure_debut
             timestamptz heure_fin }
    POINTAGE { uuid id PK
               uuid etudiant_id FK
               uuid seance_id FK
               varchar type "DEBUT ou FIN"
               timestamptz horodatage_serveur }
```

Contrainte unique sur `pointage (etudiant_id, seance_id, type)`.

## Flux principal

```mermaid
flowchart LR
    E([Étudiant]) -- carte QR --> T["Téléphone<br/>page Scan (React)"]
    T -- "POST /api/pointages" --> API["API Node.js"]
    API --> D["Drizzle ORM"]
    D <--> DB[("PostgreSQL")]
    API -- "confirmation / refus" --> T
    G([Gestionnaire]) --> P["Page Présences (React)"]
    P -- "GET /api/presences" --> API
```

## Méthode de travail

Projet mené en **Agile / Scrum** (Sprints de 2 semaines). Principes à respecter dans le code : **simplicité** (pas de fonctionnalité non demandée), **petites livraisons**, **tests sur les règles métier**, code lisible et relu.

## Vocabulaire

- **Séance** : une occurrence d'un cours (date, heure début, heure fin).
- **Pointage** : un scan validé, de type `DEBUT` ou `FIN`.
- **Statut** : résultat calculé de la présence d'un étudiant pour une séance.