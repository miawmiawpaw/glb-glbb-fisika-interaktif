import app from '../../../server/src/app.js';

export const config = {
  path: ['/api/*', '/uploads/*'],
  includedFiles: ['../../../server/uploads/seed/**'],
};

app.listen(process.env.PORT || 3000);
