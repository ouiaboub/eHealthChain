# 🏥 eHealthChain — Blockchain Medical Records

> Application de gestion de dossiers médicaux sécurisée par la blockchain Ethereum.
> Projet 9 · e-Health + Blockchain

---

## 📋 Table des matières

1. [Architecture du projet](#architecture)
2. [Prérequis](#prérequis)
3. [Structure des dossiers](#structure)
4. [Installation](#installation)
5. [Démarrage du réseau local](#démarrage-réseau)
6. [Déploiement du smart contract](#déploiement)
7. [Lancement de l'application](#lancement)
8. [Configuration MetaMask](#metamask)
9. [Utilisation par rôle](#utilisation)
10. [Smart Contract — Détails techniques](#smart-contract)
11. [Dépannage](#dépannage)

---

## 🏗️ Architecture {#architecture}

```
┌─────────────────────────────────────────────────────────┐
│                     FRONTEND (React)                     │
│           Vite + Tailwind CSS + ethers.js v6             │
│  ┌──────────────┐ ┌─────────────┐ ┌──────────────────┐  │
│  │ Admin Panel  │ │Doctor Panel │ │  Patient Panel   │  │
│  │ • List docs  │ │ • Add visit │ │  • My records    │  │
│  │ • Register   │ │ • Patients  │ │  • View history  │  │
│  │ • Revoke     │ │ • History   │ │                  │  │
│  └──────────────┘ └─────────────┘ └──────────────────┘  │
└────────────────────────┬────────────────────────────────┘
                         │ ethers.js (JSON-RPC)
┌────────────────────────▼────────────────────────────────┐
│              BLOCKCHAIN (Ethereum local)                  │
│                  Hardhat Network                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │              EHealth.sol (Solidity ^0.8.19)        │  │
│  │  • registerDoctor()   • addVisit()                 │  │
│  │  • revokeDoctor()     • getPatientHistory()        │  │
│  │  • getDoctorList()    • getMyPatients()            │  │
│  │  • isOwner()          • getMyHistory()             │  │
│  └────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Modèle d'identité
- Pas de login traditionnel — **l'adresse du portefeuille = l'identité**
- Le déployeur du contrat = **Administrateur**
- L'admin enregistre des **Médecins** via leur adresse Ethereum
- Toute autre adresse = **Patient**

---

## ✅ Prérequis {#prérequis}

| Outil | Version | Téléchargement |
|-------|---------|----------------|
| Node.js | ≥ 18.x (LTS) | https://nodejs.org |
| npm | ≥ 9.x (inclus avec Node) | — |
| MetaMask | Extension navigateur | https://metamask.io |
| Chrome / Firefox | Dernière version | — |

Vérifiez votre installation :
```bash
node --version    # doit afficher v18.x ou +
npm --version     # doit afficher 9.x ou +
```

---

## 📁 Structure des dossiers {#structure}

```
ehealth-project/
│
├── ehealth-blockchain/          ← Projet Hardhat (smart contract)
│   ├── contracts/
│   │   └── EHealth.sol          ← Le smart contract Solidity
│   ├── scripts/
│   │   └── deploy.js            ← Script de déploiement
│   ├── hardhat.config.js
│   └── package.json
│
└── ehealth-app/                 ← Projet React (frontend)
    ├── src/
    │   ├── EHealthApp.jsx        ← Composant principal (UI complète)
    │   ├── main.jsx              ← Point d'entrée React
    │   └── index.css             ← Tailwind CSS v4
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 🔧 Installation {#installation}

### Étape 1 — Cloner / créer les dossiers

Créez la structure suivante sur votre PC, puis copiez les fichiers fournis dans les bons emplacements.

### Étape 2 — Installer les dépendances du projet blockchain

```bash
cd ehealth-blockchain
npm install
```

### Étape 3 — Installer les dépendances du frontend

```bash
cd ehealth-app
npm install
```

---

## ⛓️ Démarrage du réseau local {#démarrage-réseau}

Ouvrez un **Terminal 1** et gardez-le ouvert pendant tout le développement :

```bash
cd ehealth-blockchain
npx hardhat node
```

Vous verrez apparaître **20 comptes de test** avec chacun 10 000 ETH fictifs :

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 (10000 ETH)
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 (10000 ETH)
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d

Account #2: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC (10000 ETH)
Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
...
```

> ⚠️ **Ne fermez jamais ce terminal** pendant que vous travaillez. Si vous le fermez, vous devrez redéployer le contrat et reconfigurer MetaMask.

---

## 🚀 Déploiement du smart contract {#déploiement}

Ouvrez un **Terminal 2** :

```bash
cd ehealth-blockchain
npx hardhat run scripts/deploy.js --network localhost
```

Vous verrez :

```
🚀 Deploying EHealth contract...
   Deployer (Admin): 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266

✅ EHealth deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3

📋 Next steps:
   1. Copy this address into ehealth-app/src/EHealthApp.jsx
      CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"
```

### ⚠️ Copiez l'adresse du contrat dans le frontend

Ouvrez `ehealth-app/src/EHealthApp.jsx` et remplacez la ligne :

```js
// Ligne 5 :
const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
//                         ↑ Remplacez par votre adresse déployée
```

---

## ▶️ Lancement de l'application {#lancement}

Ouvrez un **Terminal 3** :

```bash
cd ehealth-app
npm run dev
```

Ouvrez votre navigateur sur : **http://localhost:5173**

---

## 🦊 Configuration MetaMask {#metamask}

### 1. Ajouter le réseau Hardhat local

Dans MetaMask → **Ajouter un réseau manuellement** :

| Champ | Valeur |
|-------|--------|
| Nom du réseau | Hardhat Local |
| URL RPC | `http://127.0.0.1:8545` |
| Chain ID | `31337` |
| Symbole | ETH |

### 2. Importer les comptes de test

Vous avez besoin de **3 comptes minimum** pour tester tous les rôles.

Dans MetaMask → **Importer un compte** → **Clé privée** :

| Rôle | Compte Hardhat | Clé privée |
|------|----------------|------------|
| 👑 Admin | Account #0 | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| 👨‍⚕️ Médecin | Account #1 | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| 🧑 Patient | Account #2 | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |

> ⚠️ Ces clés sont publiques et ne servent QUE pour les tests en local. Ne les utilisez jamais sur un vrai réseau.

### 3. Sélectionner le réseau Hardhat

Dans MetaMask, assurez-vous que le réseau sélectionné est **Hardhat Local** (pas Ethereum Mainnet).

---

## 👤 Utilisation par rôle {#utilisation}

### 👑 Administrateur (Account #0)

1. Connectez MetaMask avec le compte **Account #0**
2. Cliquez **"Connecter MetaMask"** → Vous verrez le badge **Administrateur**
3. Allez dans **"Ajouter un médecin"** :
   - Entrez l'adresse d'Account #1 : `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
   - Entrez un nom : `Dr. Ahmed Benali`
   - Entrez une spécialité : `Cardiologie`
   - Cliquez **"Enregistrer sur la blockchain"** → Confirmez dans MetaMask
4. Allez dans **"Médecins"** pour voir la liste et révoquer si besoin

---

### 👨‍⚕️ Médecin (Account #1)

> ⚠️ L'admin doit d'abord avoir enregistré ce compte comme médecin (étape ci-dessus).

1. Switchez sur **Account #1** dans MetaMask
2. L'application détecte automatiquement le rôle **Médecin**
3. Allez dans **"Nouvelle visite"** :
   - Adresse du patient : `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` (Account #2)
   - Diagnostic : `Grippe saisonnière`
   - Prescription : `Paracétamol 1g, 3×/jour pendant 5 jours`
   - Notes : `Patient fiévreux. Repos recommandé.`
   - Cliquez **"Enregistrer"** → Confirmez MetaMask
4. Allez dans **"Mes patients"** → Cliquez sur le patient pour voir son historique

---

### 🧑 Patient (Account #2)

1. Switchez sur **Account #2** dans MetaMask
2. L'application détecte le rôle **Patient**
3. La page **"Mon Dossier Médical"** s'affiche directement
4. Vos visites enregistrées par le médecin apparaissent avec tous les détails

---

## 📄 Smart Contract — Détails techniques {#smart-contract}

### Fonctions disponibles

| Fonction | Rôle requis | Description |
|----------|------------|-------------|
| `registerDoctor(address, name, specialty)` | Admin | Enregistre un médecin |
| `revokeDoctor(address)` | Admin | Révoque l'accès d'un médecin |
| `getDoctorList()` | Admin | Retourne tous les médecins |
| `addVisit(patient, diagnosis, prescription, notes)` | Médecin | Enregistre une visite |
| `getPatientHistory(address)` | Médecin | Historique d'un patient |
| `getMyPatients()` | Médecin | Liste des patients vus |
| `getMyHistory()` | Patient | Mon propre historique |
| `isOwner()` | Tous | Vérifie si appelant = admin |
| `isDoctor(address)` | Tous | Vérifie si une adresse est médecin |

### Structures de données

```solidity
struct Doctor {
    address addr;
    string  name;
    string  specialty;
    bool    active;
}

struct Visit {
    uint256 timestamp;
    address doctor;
    string  doctorName;
    string  diagnosis;
    string  prescription;
    string  notes;
}
```

### Événements

```solidity
event DoctorRegistered(address indexed doctor, string name);
event DoctorRevoked(address indexed doctor);
event VisitAdded(address indexed patient, address indexed doctor, uint256 timestamp);
```

---

## 🔄 Workflow complet (résumé)

```
Terminal 1          Terminal 2              Terminal 3
─────────           ─────────────────       ──────────────
npx hardhat node → deploy.js             →  npm run dev
(blockchain)        (copier adresse)         (localhost:5173)
                         ↓
                  MetaMask config
                  (3 comptes importés)
                         ↓
                  Admin → register doctor
                         ↓
                  Doctor → add visit
                         ↓
                  Patient → view history
```

---

## 🐛 Dépannage {#dépannage}

### "Rôle : Patient" même avec le compte Admin

- Vérifiez que `CONTRACT_ADDRESS` dans `EHealthApp.jsx` correspond à l'adresse affichée lors du déploiement
- Vérifiez que MetaMask est sur le réseau **Hardhat Local** (Chain ID 31337)
- Vérifiez que le Terminal 1 (`npx hardhat node`) est encore en cours d'exécution

### "Nonce too high" dans MetaMask

MetaMask garde en cache les anciennes transactions. Pour réinitialiser :
MetaMask → Paramètres → Avancé → **Réinitialiser le compte**

### Erreur "could not detect network"

Le nœud Hardhat n'est pas en cours d'exécution. Relancez le Terminal 1.

### Le contrat n'est plus accessible après redémarrage

À chaque redémarrage de `npx hardhat node`, l'état de la blockchain est remis à zéro. Vous devez :
1. Redéployer le contrat
2. Copier la nouvelle adresse dans `EHealthApp.jsx`
3. Réinitialiser les comptes MetaMask (voir ci-dessus)

### Tailwind CSS ne fonctionne pas

Si vous avez installé Tailwind v3 au lieu de v4, mettez à jour :
```bash
cd ehealth-app
npm install tailwindcss@^4 @tailwindcss/vite@^4 --save-dev
```

---

## 🛠️ Stack technique

| Couche | Technologie |
|--------|------------|
| Smart Contract | Solidity ^0.8.19 |
| Réseau local | Hardhat 2.x |
| Frontend | React 18 + Vite 5 |
| Styling | Tailwind CSS v4 |
| Web3 | ethers.js v6 |
| Wallet | MetaMask |

---

## 👨‍💻 Auteur

Projet 9 — Application de la Blockchain dans le e-Health
