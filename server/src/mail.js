import './env.js';
import nodemailer from 'nodemailer';

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 1025),
  secure: false,
  ignoreTLS: true,
});

export const sendMail = ({ to, subject, html }) =>
  transport.sendMail({ from: 'GLB-GLBB <no-reply@glb.test>', to, subject, html });
