// Test harness only: lets Node import the app's Vite-style modules (import.meta.env) without Vite.
import { register } from 'node:module';
register('./loader.mjs', import.meta.url);
