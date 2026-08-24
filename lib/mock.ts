import type { ChapterDecision } from "./chapters";
import type { ClaudeMessage, TurnResult } from "./interview";

const MOCK_QUESTIONS = [
  "能不能跟我说说，您小时候住在哪里？",
  "那个地方是什么样子的？还记得您住的房子或附近的街道吗？",
  "有没有什么印象特别深刻的回忆，是那个时候发生的？",
  "当时家里还有谁跟您一起住？能多说说他们吗？",
  "那段时间，您印象最深的一件事是什么，为什么会记得这么清楚？",
];

const MOCK_ANSWERS = [
  "我小时候住在台北一个小巷子里，附近有个市场，很热闹。",
  "房子不大，木头做的，夏天很热，冬天要靠一个小暖炉。",
  "有一次台风来了，整条街都淹水了，我们全家搬到二楼躲了三天。",
  "家里有爸爸妈妈，还有两个姐姐，我是最小的。",
  "印象最深的是每年过年，全家人一起包饺子，那是最开心的时候。",
];

let mockAnswerIndex = 0;

export function isMockAiEnabled(): boolean {
  return process.env.MOCK_AI === "true";
}

export function mockInterviewerReply(messages: ClaudeMessage[]): string {
  const questionsAsked = messages.filter((m) => m.role === "assistant").length;
  return MOCK_QUESTIONS[Math.min(questionsAsked, MOCK_QUESTIONS.length - 1)];
}

// Demo mode doesn't need to exercise the gap-check branches — it's for
// previewing the UI without API cost, not for testing classification.
// Reuses the same question rotation as mockInterviewerReply for consistency.
export function mockGetTurnResult(messages: ClaudeMessage[]): TurnResult {
  return {
    classification: "sufficient",
    next_question: mockInterviewerReply(messages),
    people_mentioned: [],
    decade_or_era: null,
    topic: "演示",
  };
}

export function mockTranscription(): string {
  const answer = MOCK_ANSWERS[mockAnswerIndex % MOCK_ANSWERS.length];
  mockAnswerIndex++;
  return answer;
}

export function mockChapterDecision(): ChapterDecision {
  return {
    action: "create",
    title: "童年在台北 (演示)",
    themeKey: "childhood-demo",
    contentZh:
      "（演示内容）他小时候住在台北一个热闹的小巷子里，附近有个市场。家里是木头房子，" +
      "夏天很热，冬天靠小暖炉取暖。有一年台风来袭，全家在二楼躲了三天。家里有爸爸妈妈和两个姐姐，" +
      "他是最小的孩子。每年过年全家一起包饺子，是他印象最深的快乐时光。",
    contentEn:
      "(Demo content) He grew up in a bustling alley in Taipei, near a market. The family lived " +
      "in a wooden house — hot in summer, warmed by a small heater in winter. One year a typhoon " +
      "flooded the street and the family sheltered upstairs for three days. He had two older " +
      "sisters and was the youngest. His fondest memory was making dumplings together every " +
      "Lunar New Year.",
    completeness: "developing",
  };
}
