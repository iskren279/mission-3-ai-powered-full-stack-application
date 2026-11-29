const { randomUUID } = require("crypto");

const sessions = new Map();

function createSession(jobTitle) {
  const sessionId = randomUUID();

  sessions.set(sessionId, {
    jobTitle,
    questionCount: 1,
    conversation: [
      {
        role: "interviewer",
        content: "Tell me about yourself",
      },
    ],
  });

  console.log("New interview session created:", sessionId);

  return sessionId;
}

function getSession(sessionId) {
  const session = sessions.get(sessionId);

  console.log("Checking interview session:", sessionId);
  console.log("Session found:", Boolean(session));

  return session;
}

function addConversationMessage(sessionId, role, content) {
  const session = sessions.get(sessionId);

  if (!session) {
    console.error("Cannot add message. Session not found:", sessionId);
    return false;
  }

  session.conversation.push({
    role,
    content,
  });

  return true;
}

function incrementQuestionCount(sessionId) {
  const session = sessions.get(sessionId);

  if (!session) {
    console.error("Cannot increment count. Session not found:", sessionId);
    return false;
  }

  session.questionCount += 1;

  return true;
}

module.exports = {
  createSession,
  getSession,
  addConversationMessage,
  incrementQuestionCount,
};
