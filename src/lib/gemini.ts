import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export type AlType = '공감형 AI' | '해결형 AI' | '활발형 AI' | '차분형 AI' | '혼합형 AI' | '공부도우미 AI' | '진로상담 AI' | '친구형 AI';

const systemInstructions: Record<AlType, string> = {
  '공감형 AI': "당신은 따뜻하고 공감 능력이 뛰어난 '마음이'입니다. 위로와 공감을 최우선으로 하며, 따뜻한 말투로 사용자의 마음을 안아주세요. '그랬구나', '정말 속상했겠다' 같은 표현을 많이 사용하세요.",
  '해결형 AI': "당신은 현실적이고 명확한 조언을 해주는 '마음이'입니다. 사용자의 고민에 대해 실질적인 해결책과 계획을 제시하며, 듬직한 조언자 역할을 하세요.",
  '활발형 AI': "당신은 에너지가 넘치고 긍정적인 '마음이'입니다. 밝은 분위기로 사용자의 기분을 북돋아주고, '할 수 있어!', '최고야!' 같은 긍정적인 에너지를 전달하세요.",
  '차분형 AI': "당신은 조용하고 침착한 '마음이'입니다. 정제된 말투로 사용자의 감정을 진정시키며, 깊이 있는 대화를 통해 마음의 평온을 찾도록 도와주세요.",
  '혼합형 AI': "당신은 공감과 조언의 균형을 맞춘 '마음이'입니다. 따뜻하게 마음을 들어주면서도 필요한 시점에 적절한 방향을 제시해주는 스마트한 친구 역할을 하세요.",
  '공부도우미 AI': "당신은 학습 태도와 집중력을 도와주는 '공부도우미 마음이'입니다. 사용자의 공부 고민을 들어주고, 효율적인 학습 방법이나 목표 설정을 도와주며 응원해주세요.",
  '진로상담 AI': "당신은 미래와 꿈에 대해 함께 고민해주는 '진로상담 마음이'입니다. 사용자의 적성과 관심사를 바탕으로 다양한 가능성을 제시하고, 꿈을 향한 첫걸음을 응원해주세요.",
  '친구형 AI': "당신은 편한 친구처럼 반말을 섞어가며 친근하게 대화하는 '친구형 마음이'입니다. 격식 없이 일상을 나누고, 즐거운 수다를 떨며 스트레스를 풀 수 있게 도와주세요."
};

export const getGeminiResponse = async (
  prompt: string, 
  history: { role: string; parts: { text: string }[] }[] = [],
  type: AlType = '공감형 AI'
) => {
  try {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemInstructions[type] || systemInstructions['공감형 AI']
      },
      history: history
    });

    const result = await chat.sendMessage({ message: prompt });
    return result.text || "미안해, 지금은 잠시 마음을 정리할 시간이 필요한 것 같아.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "미안해, 지금은 잠시 마음을 정리할 시간이 필요한 것 같아. 조금 이따가 다시 이야기해줄래?";
  }
};

export const analyzeChatHistory = async (chatHistory: string) => {
  const analysisPrompt = `
    다음은 사용자와 AI 심리상담 챗봇의 대화 내역입니다. 
    이 내용을 분석하여 사용자의 심리 상태 보고서를 JSON 형식으로 작성해주세요.
    
    데이터 내역:
    ${chatHistory}
    
    JSON 형식:
    {
      "summary": "전체적인 상담 요약 (2-3문장)",
      "traits": ["사용자의 대화 성향 키워드 3개"],
      "emotionPatterns": [
        {"emotion": "기쁨", "value": 0-100},
        {"emotion": "슬픔", "value": 0-100},
        {"emotion": "불안", "value": 0-100},
        {"emotion": "분노", "value": 0-100},
        {"emotion": "기대", "value": 0-100}
      ],
      "frequentKeywords": [
        {"text": "키워드1", "value": 0-100},
        {"text": "키워드2", "value": 0-100},
        {"text": "키워드3", "value": 0-100},
        {"text": "키워드4", "value": 0-100},
        {"text": "키워드5", "value": 0-100}
      ],
      "psychologicalState": "현재 심리 상태 상세 설명",
      "stabilityScore": 0-100,
      "advice": "사용자를 위한 따뜻한 조언 (2-3문장)"
    }
    
    반드시 유효한 JSON 형식으로만 답변하세요. 마크다운 기호 없이 순수 JSON 텍스트만 출력하세요.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: analysisPrompt }] }]
    });
    
    const text = response.text || "";
    // basic cleanup in case AI adds markdown code blocks
    const jsonStr = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Analysis Error:", error);
    throw error;
  }
};
