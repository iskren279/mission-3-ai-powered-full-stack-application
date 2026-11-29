import { useState } from "react";

import JobTilte from "./components/JobTitle";
import Conversation from "./components/Conversation";
import UserAnswer from "./components/UserAnswer";
import InterviewFeedback from "./components/InterviewFeedback";

import API_URL from "./config";

import "./App.css";

function App() {
  const [jobTitle, setJobTitle] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState([]);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [interviewComplete, setInterviewComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleStartInterview = async (event) => {
    event.preventDefault();

    if (!jobTitle.trim()) {
      setError("Please enter a job title.");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobTitle: jobTitle.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to start interview.");
      }

      setSessionId(data.sessionId);

      setMessages([
        {
          role: "interviewer",
          content: data.question,
        },
      ]);

      setAnswer("");
      setFeedback("");
      setInterviewComplete(false);
    } catch (error) {
      console.error("Start interview error:", error);
      setError(error.message || "Unable to start interview.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAnswerSubmit = async (event) => {
    event.preventDefault();

    const submittedAnswer = answer.trim();

    if (!submittedAnswer || !sessionId || isSubmitting) {
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/${sessionId}/answer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          answer: submittedAnswer,
        }),
      });

      const data = await response.json();

      console.log("Interview response:", data);

      if (!response.ok) {
        throw new Error(
          data.error || `Request failed with status ${response.status}`,
        );
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          role: "candidate",
          content: submittedAnswer,
        },
      ]);

      setAnswer("");

      if (data.completed) {
        setFeedback(data.feedback);
        setInterviewComplete(true);
      } else {
        setMessages((currentMessages) => [
          ...currentMessages,
          {
            role: "interviewer",
            content: data.question,
          },
        ]);
      }
    } catch (error) {
      console.error("Submit answer error:", error);
      setError(error.message || "Unable to submit your answer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <JobTilte
        jobTitle={jobTitle}
        setJobTitle={setJobTitle}
        onStartInterview={handleStartInterview}
        interviewStarted={Boolean(sessionId)}
      />

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <Conversation messages={messages} />

      {!interviewComplete && sessionId && (
        <UserAnswer
          answer={answer}
          setAnswer={setAnswer}
          onSubmitAnswer={handleAnswerSubmit}
          isSubmitting={isSubmitting}
        />
      )}

      {interviewComplete && <InterviewFeedback feedback={feedback} />}
    </>
  );
}

export default App;
