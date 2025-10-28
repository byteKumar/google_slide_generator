// Vercel serverless function wrapper for Express app
import app from '../server/dist/app.js';
console.log(app);
export default (req, res) => {
  return app.default(req, res);
};
