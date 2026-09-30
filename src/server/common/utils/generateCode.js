import crypto from 'crypto';

export const generateCode = (prefix) => {
  const now = new Date();

  const timePart = now.getFullYear().toString().slice(2) +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');

  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();

  return `${prefix}-${timePart}-${randPart}`;
};