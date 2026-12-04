const serverless = require('serverless-http');
const { app } = require('../../src/app.js');
const { ensureUploadDir } = require('../../src/config/storage.js');

const serverlessHandler = serverless(app, {
  binary: [
    'application/pdf',
    'application/octet-stream',
    'image/*',
    'multipart/form-data',
  ],
});

let uploadDirReady;

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;

  if (!uploadDirReady) {
    uploadDirReady = ensureUploadDir().catch((error) => {
      uploadDirReady = null;
      throw error;
    });
  }
  await uploadDirReady;

  return serverlessHandler(event, context);
};
