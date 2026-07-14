const nodemailer = require('nodemailer');
const env = require('./env');

const transporter = nodemailer.createTransport({
  host: env.email.host,
  port: env.email.port,
  secure: env.email.secure,
  auth: env.email.user ? { user: env.email.user, pass: env.email.pass } : undefined,
});

module.exports = transporter;
