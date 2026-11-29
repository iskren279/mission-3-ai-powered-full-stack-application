const express = require("express");

const {
  generateInterviewQuestion,
  generateInterviewFeedback,
} = require("../services/geminiService");

const {
  createSession,
  getSession,
  addConversationMessage,
  incrementQuestionCount,
} = require("../services/interviewService");

const router = express.Router();

function isQuotaError(error) {
  return (
    error.status === 429 ||
    error.code === 429 ||
    error.status === "RESOURCE_EXHAUSTED" ||
    error.message?.includes("RESOURCE_EXHAUSTED") ||
    error.message?.includes("quota exceeded")
  );
}

// Start a new interview
router.post("/start", (req, res) => {
  try {
    const { jobTitle } = req.body || {};

    if (!jobTitle || !jobTitle.trim()) {
      return res.status(400).json({
        error: "Job title is required.",
      });
    }

    const sessionId = createSession(jobTitle.trim());

    return res.json({
      sessionId,
      questionNumber: 1,
      question: "Tell me about yourself",
    });
  } catch (error) {
    console.error("Start interview error:", error);

    return res.status(500).json({
      error: "Failed to start interview.",
    });
  }
});

// Submit an answer
router.post("/:sessionId/answer", async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { answer } = req.body || {};

    console.log("Received answer for session:", sessionId);

    if (!answer || !answer.trim()) {
      return res.status(400).json({
        error: "Answer is required.",
      });
    }

    const session = getSession(sessionId);

    if (!session) {
      return res.status(404).json({
        error: "Interview session not found. Please start a new interview.",
      });
    }

    const cleanAnswer = answer.trim();

    // Avoid saving the same answer twice if the user retries
    // after a temporary AI service failure.
    const lastMessage = session.conversation[session.conversation.length - 1];

    const answerAlreadySaved =
      lastMessage &&
      lastMessage.role === "candidate" &&
      lastMessage.content === cleanAnswer;

    if (!answerAlreadySaved) {
      addConversationMessage(sessionId, "candidate", cleanAnswer);
    }

    // Generate final feedback after question 7 is answered
    if (session.questionCount >= 7) {
      console.log("Generating final interview feedback...");

      const feedback = await generateInterviewFeedback(
        session.jobTitle,
        session.conversation,
      );

      return res.json({
        completed: true,
        questionNumber: session.questionCount,
        feedback,
      });
    }

    // Generate next question
    console.log("Generating next interview question...");

    const nextQuestion = await generateInterviewQuestion(
      session.jobTitle,
      session.conversation,
    );

    if (!nextQuestion) {
      throw new Error("Gemini returned an empty interview question.");
    }

    addConversationMessage(sessionId, "interviewer", nextQuestion);

    incrementQuestionCount(sessionId);

    console.log("Next question generated:", session.questionCount);

    return res.json({
      completed: false,
      questionNumber: session.questionCount,
      question: nextQuestion,
    });
  } catch (error) {
    console.error("Interview answer error:", error);

    if (isQuotaError(error)) {
      return res.status(429).json({
        code: "AI_QUOTA_EXCEEDED",
        error:
          "The AI interview service has reached its current usage limit. Please try again after the quota resets.",
      });
    }

    return res.status(500).json({
      error: "Failed to process interview answer.",
    });
  }
});

module.exports = router;
