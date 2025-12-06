# Bug Risk Predictor

Bug Risk Predictor est une application web qui utilise le Machine Learning pour identifier automatiquement les fichiers à risque dans un projet logiciel.  
Elle peut analyser :

- Du code collé dans l'interface
- Des fichiers uploadés
- L’historique complet d’un dépôt Git

Les métriques utilisées sont basées sur le dataset PROMISE et les **Halstead metrics réelles**, incluant lignes de code, opérateurs, opérandes et branches.

---

## Fonctionnalités

1. Upload de fichier source pour prédiction
2. Coller du code directement dans l’interface
3. Scores de risque et classification : Low / Medium / High
---

## Installation

```bash
git clone https://github.com/nassimaitdihim/bug-risk-predictor.git
cd bug-risk-predictor
pip install -r requirements.txt