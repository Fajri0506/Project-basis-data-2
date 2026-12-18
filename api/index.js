// Vercel Serverless Function entrypoint untuk Express Backend (BusTrip Polinela)
const app = require('../backend/dist/app').default;

module.exports = app;
