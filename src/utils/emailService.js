const { MailtrapClient } = require("mailtrap");
const logger = require("./logger");

// Initialize Mailtrap Client with API Token
const client = new MailtrapClient({
  token: process.env.MAILTRAP_API_TOKEN,
});

const sender = {
  email: process.env.MAILTRAP_SENDER_EMAIL || "hello@demomailtrap.co",
  name: process.env.MAILTRAP_SENDER_NAME || "Todo App Notifications",
};

/**
 * Send an overdue task notification email via Mailtrap API
 * @param {string} toEmail - Recipient's email address
 * @param {string} username - Recipient's username
 * @param {string} taskTitle - Title of the overdue task
 * @param {string} dueDate - Original due date of the task
 */
const sendOverdueTaskEmail = async (toEmail, username, taskTitle, dueDate) => {
  try {
    const formattedDate = new Date(dueDate).toLocaleString();

    const recipients = [{ email: toEmail }];

    await client.send({
      from: sender,
      to: recipients,
      subject: "⚠️ Action Required: Your Task is Overdue!",
      text: `Hello ${username},\n\nYour task "${taskTitle}" was due on ${formattedDate} and is now overdue.\n\nPlease log in to your Todo App to update the task status or reschedule it.`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
          <h2 style="color: #d32f2f;">Task Overdue Notification</h2>
          <p>Hello <strong>${username}</strong>,</p>
          <p>This is a friendly reminder that your task is now overdue.</p>
          <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0;"><strong>Task:</strong> ${taskTitle}</p>
            <p style="margin: 5px 0 0 0;"><strong>Due Date:</strong> ${formattedDate}</p>
          </div>
          <p>Please log in to your Todo App to update the task status or reschedule it.</p>
          <p style="color: #666; font-size: 12px; margin-top: 30px;">
            This is an automated message from the Extended Todo App. Please do not reply to this email.
          </p>
        </div>
      `,
      category: "Overdue Task Notification",
    });

    logger.success("Overdue task email sent successfully via Mailtrap API", { to: toEmail });
    return true;
  } catch (error) {
    logger.error("Failed to send overdue task email via Mailtrap", { 
      error: error.message, 
      to: toEmail 
    });
    return false;
  }
};

module.exports = {
  sendOverdueTaskEmail,
};