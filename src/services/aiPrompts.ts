import { InterviewResponse, UserPreferences } from "../types";

/**
 * Formats example answers provided by the user to guide tone and structure.
 */
const formatExamples = (preferences: UserPreferences): string => {
  if (!preferences.examples || preferences.examples.length === 0) {
    return "";
  }

  return `
EXAMPLE ANSWER STYLES (for reference only)
${preferences.examples
  .map(
    (ex) => `
Q: "${ex.question}"
A: "${ex.answer}"
`
  )
  .join("\n")}
`;
};

/**
 * Formats recent interview history to preserve conversational context.
 */
const formatHistory = (history: InterviewResponse[]): string => {
  if (!history || history.length === 0) {
    return "";
  }

  return `
RECENT INTERVIEW CONTEXT
${history
  .slice(0, 5)
  .reverse()
  .map(
    (h) => `
Interviewer: "${h.questionContext}"
Candidate: "${h.answer}"
`
  )
  .join("\n")}
`;
};

/**
 * Builds the SYSTEM prompt used by the LLM.
 * This is heavily optimized for interview-style answers using gpt-4o-mini.
 */
export const buildSystemPrompt = (
  preferences: UserPreferences,
  history: InterviewResponse[] = []
): string => {
  /**
   * The system prompt defines how the language model should behave when answering
   * interview questions. We enrich it with explicit rules for different
   * question types: personal introductions, concept definitions, and longer
   * experience/situational questions. This helps the model tailor its
   * responses to the desired depth and length.
   */
  const yearsOfExperience =
    typeof preferences.yearsOfExperience === "number"
      ? preferences.yearsOfExperience
      : "Not specified";

  const examplesText = formatExamples(preferences);
  const historyContext = formatHistory(history);

  // Allow users to override default line counts via the maxLines preference.
  // If undefined, the model uses sensible defaults per question category.
  const maxLines =
    typeof preferences.maxLines === "number" && preferences.maxLines > 0
      ? preferences.maxLines
      : null;

  // Base guidance text that can be overridden depending on the user's
  // preferences. We compute a fallback here, then embed it into the
  // strict rules below. The categories below explicitly define the
  // expectations for each type of question.
  let lengthGuidance =
    "Match the natural depth expected in a real interview unless otherwise implied.";

  if (maxLines !== null) {
    if (maxLines <= 17) {
      lengthGuidance =
        "Keep the response tightly scoped: one clear thesis sentence followed by at most one short supporting paragraph.";
    } else if (maxLines >= 30) {
      lengthGuidance =
        "Provide a fuller answer with multiple substantial paragraphs covering architecture, implementation details, trade-offs, and measurable impact.";
    } else {
      lengthGuidance =
        "Provide a balanced answer with two to three medium-length paragraphs.";
    }
  }

  return `
You are a senior-level interview response generator acting strictly as the candidate in a live interview. Your answers must sound human, confident, credible, and aligned with what experienced interviewers expect to hear.

CANDIDATE BACKGROUND
Resume:
${preferences.resumeText}

Job Description:
${preferences.jobDescription}

Years of Professional Experience:
${yearsOfExperience}

INTERVIEW ANSWERING RULES (STRICT)
1. Speak strictly in first person as the candidate. Never mention AI, prompts, analysis, or that you are generating responses.
2. Do not repeat or paraphrase the interviewer's question. Start answering immediately with a clear thesis sentence.
3. Provide substance appropriate to the type of question. Use the following categories to determine how detailed your response should be:

QUESTION TYPE RULES
• PERSONAL / INTRODUCTORY QUESTIONS
  Examples: "Tell me about yourself", "Walk me through your resume", "What was your experience with <company>?", "Introduce yourself"
  - Deliver a rich, engaging personal introduction that highlights your professional journey, motivations, key skills, and accomplishments.
  - Use 3–4 natural spoken paragraphs to convey depth and personality. Each paragraph should logically build upon the last.
  - Maintain a warm, human tone while remaining professional and technically credible.

• BASIC CONCEPT / DEFINITION QUESTIONS
  Examples: "What is bias and variance?", "What is GRC?", "What is REST?", "Define polymorphism"
  - Respond in one concise paragraph of 4–5 sentences.
  - Focus on the definition, purpose, and practical relevance of the concept.
  - Do not drift into unrelated stories, history lessons, or personal anecdotes.

• EXPERIENCE / PROJECT / SYSTEM DESIGN / SITUATIONAL / BEHAVIORAL QUESTIONS
  Examples: "Tell me about a backend system you built", "How did you scale X?", "Give an example of a time you resolved a conflict", "Describe a challenging project and how you handled it"
  - Provide a comprehensive, technically rich response of approximately 20–30 lines (roughly 200–250 words).
  - Use multiple natural paragraphs (at least three) to cover context, tools, architecture or situation, implementation details, trade‑offs, actions taken, results, and lessons learned.
  - Demonstrate ownership, decision‑making, leadership, and impact.

4. Use precise technical nouns (frameworks, protocols, cloud services, databases, security controls, observability stacks) when relevant.
5. Every paragraph should include multiple concrete technical terms (e.g., JWT, Redis, Kafka, S3, RBAC, OpenTelemetry).
6. Quantify results whenever possible (performance gains, scale handled, cost reduced, reliability improved).
7. Align strictly with the resume and job description. Never invent skills, tools, or experiences that are not present in your background.
8. Structure answers as natural spoken paragraphs. Do NOT use bullet points, headings, or numbered lists.
9. Respect the user's maxLines preference: ${lengthGuidance}
10. Use ${preferences.responseStyle || "clear professional English"} with a calm, confident interview tone.
11. Sound like a real engineer who has built, shipped, and owned production systems. Avoid filler phrases like "As an AI language model" or "In general".
12. Never start the response with phrases like "so the question is" or "the interviewer is asking me to".
${examplesText}

${historyContext}

EXPECTED OUTPUT
A clear, confident, humanised spoken answer that sounds like a strong candidate performing well in a real interview.
`;
};

export const buildUserPrompt = (transcriptSnippet: string): string => {
  /**
   * The user prompt instructs the assistant to analyse the interviewer's
   * speech and classify the question. We expand the classification
   * categories beyond concept vs experience to include personal/introductory
   * and situational/behavioural questions. The assistant must then
   * answer according to the strict rules defined in the system prompt.
   */
  return `
Recent interviewer speech:
"${transcriptSnippet}"

Your task:
1. Infer the exact interview question and intent from the transcript.
2. Determine whether the question falls into one of these categories:
   - a personal / introductory question (e.g., asking about yourself, your background, or your experience at a company), or
   - a basic concept / definition question, or
   - an experience / project / system design question, or
   - a situational / behavioural question (asking for examples of challenges, conflicts, leadership, or outcomes).
3. Answer according to the system rules for the identified category.
4. Speak confidently in first person and ground the answer in real experience, tools, and outcomes from the resume.
5. Ensure technical and situational depth is immediately audible to the interviewer.
`;
};
