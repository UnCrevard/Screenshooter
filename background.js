// Background: service worker (Chrome) / event page (Firefox).
const api = typeof browser !== "undefined" ? browser : chrome;

api.runtime.onInstalled.addListener(() => {});
