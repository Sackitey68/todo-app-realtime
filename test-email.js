// test-email.js
require('dotenv').config();
const { sendOverdueTaskEmail } = require('./src/utils/emailService');

const testEmail = async () => {
  console.log('📧 Attempting to send test email...');
  
  const success = await sendOverdueTaskEmail(
    'sackitey68@gmail.com',
    'TestUser',
    'Complete Altschool Assessment',
    new Date(Date.now() - 86400000).toISOString() // Yesterday's date
  );

  if (success) {
    console.log('✅ Test email sent successfully! Check your inbox.');
  } else {
    console.log('❌ Failed to send test email. Check server logs.');
  }
  
  process.exit(0);
};

testEmail();