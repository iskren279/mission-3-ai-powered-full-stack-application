import "./UserAnswer.css";

const UserAnswer = ({ answer, setAnswer, onSubmitAnswer, isSubmitting }) => {
  return (
    <div>
      <form onSubmit={onSubmitAnswer}>
        <textarea
          id="user-answer"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Enter your answer here"
          disabled={isSubmitting}
        />

        <button type="submit" disabled={isSubmitting || !answer.trim()}>
          {isSubmitting ? "Processing..." : "Submit"}
        </button>
      </form>
    </div>
  );
};

export default UserAnswer;
