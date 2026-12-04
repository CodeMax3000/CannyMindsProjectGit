import multer from 'multer';

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    next(error);
    return;
  }

  let status = error.status || 500;
  let message = error.message || 'Internal server error';

  if (error instanceof multer.MulterError) {
    status = 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'File exceeds the upload size limit' : error.message;
  }

  if (error.code === '23505') {
    status = 409;
    message = 'A record with the same unique value already exists';
  }

  if (error.code === '23503') {
    status = 409;
    message = 'This record is still referenced by other data';
  }

  if (status >= 500) {
    console.error(error);
    message = 'Internal server error';
  }

  res.status(status).json({
    error: {
      message,
      details: error.details,
    },
  });
}
