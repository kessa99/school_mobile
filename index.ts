/**
 * Point d'entrée : la tâche de fond des questions d'abord (elle doit exister
 * même app fermée, quand Android lance le JavaScript juste pour elle), puis
 * l'app elle-même (Expo Router).
 */

import "./src/lib/tache-reveil";

import "expo-router/entry";
