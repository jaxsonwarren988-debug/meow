import manifest from "@/data/singularity-games.json";

export const SINGULARITY_MANIFEST = manifest;
export const SINGULARITY_GAMES = Object.freeze(manifest.games.map((game) => Object.freeze(game)));
export const SINGULARITY_GAME_ID = (id) => `singularity:${id}`;
